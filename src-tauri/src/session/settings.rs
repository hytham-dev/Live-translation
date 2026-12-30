//! Which provider a session speaks to and how: its endpoint and model, and the client each
//! caption lane gets.

use std::sync::Arc;

use anyhow::{Context, Result};
use tauri::async_runtime::JoinHandle as AsyncJoinHandle;

use super::builder::ClientIo;
use crate::deepl::{DEFAULT_DEEPL_HOST, DeepLConfig};
use crate::gemini::{
    DEFAULT_HOST, DEFAULT_TRANSCRIBE_MODEL, DEFAULT_TRANSLATE_MODEL, GeminiConfig,
    GeminiTranscribeConfig,
};
use crate::mistral::{
    DEFAULT_MISTRAL_HOST, DEFAULT_MISTRAL_MODEL, DEFAULT_TARGET_STREAMING_DELAY_MS, MistralConfig,
};
use crate::ondevice::{self, OnDeviceConfig};
use crate::openai::{
    DEFAULT_OPENAI_HOST, DEFAULT_OPENAI_LIVE_TRANSCRIBE_MODEL, DEFAULT_OPENAI_TRANSCRIBE_MODEL,
    DEFAULT_OPENAI_TRANSLATE_MODEL, OpenAiConfig, OpenAiTranscribeConfig,
};
use crate::qwen::{DEFAULT_QWEN_HOST, DEFAULT_QWEN_MODEL, QwenConfig};
use crate::types::{Provider, TargetLanguage};

/// The selected provider's endpoint and model, with any environment overrides applied.
///
/// Only the selected provider's variables are read, so a malformed override for one backend
/// (say `MISTRAL_TARGET_STREAMING_DELAY_MS`) cannot stop another from starting.
#[derive(Debug, PartialEq)]
pub(super) enum ProviderSettings {
    Gemini {
        host: String,
        model: String,
        /// The session's glossary, sent as `setup.systemInstruction`; see `with_glossary`.
        glossary: Vec<String>,
    },
    GeminiTranscribe {
        host: String,
        model: String,
        /// The chosen spoken language; see `with_spoken_language`.
        language_codes: &'static [&'static str],
        /// The session's glossary; see `with_glossary`.
        custom_vocabulary: Vec<String>,
    },
    OpenAi {
        host: String,
        model: String,
        transcribe_model: String,
    },
    OpenAiTranscribe {
        host: String,
        model: String,
        /// The session's glossary; see `with_glossary`.
        keywords: Vec<String>,
        /// The spoken language chosen; see `with_spoken_language`.
        language: Option<String>,
    },
    Mistral {
        host: String,
        model: String,
        delay_ms: u32,
        /// The session's glossary; see `with_glossary`.
        context_bias: Vec<String>,
        /// Optional ISO 639-1 spoken-language hint; see `with_spoken_language`.
        language: Option<String>,
    },
    DeepL {
        host: String,
    },
    Qwen {
        host: String,
        model: String,
        /// The session's glossary; see `with_glossary`.
        glossary: Vec<String>,
    },
    OnDevice,
    Whisper,
}

impl ProviderSettings {
    pub(super) fn resolve(provider: Provider) -> Result<Self> {
        Self::resolve_with(provider, |name| std::env::var(name).ok())
    }

    fn resolve_with(provider: Provider, var: impl Fn(&str) -> Option<String>) -> Result<Self> {
        let value = |name: &str, default: &str| var(name).unwrap_or_else(|| default.to_string());
        // Pointing a client at another server is a development tool. In a release build a
        // stray variable, or a `.env` in some parent directory, would otherwise be enough to
        // send the operator's API key somewhere else.
        let host = |name: &str, default: &str| {
            if cfg!(debug_assertions) {
                value(name, default)
            } else {
                default.to_string()
            }
        };
        Ok(match provider {
            Provider::Gemini => Self::Gemini {
                host: host("GEMINI_WS_HOST", DEFAULT_HOST),
                model: value("GEMINI_TRANSLATE_MODEL", DEFAULT_TRANSLATE_MODEL),
                glossary: Vec::new(),
            },
            Provider::GeminiTranscribe => Self::GeminiTranscribe {
                host: host("GEMINI_WS_HOST", DEFAULT_HOST),
                model: value("GEMINI_TRANSCRIBE_MODEL", DEFAULT_TRANSCRIBE_MODEL),
                language_codes: &[],
                custom_vocabulary: Vec::new(),
            },
            Provider::OpenAi => Self::OpenAi {
                host: host("OPENAI_WS_HOST", DEFAULT_OPENAI_HOST),
                model: value("OPENAI_TRANSLATE_MODEL", DEFAULT_OPENAI_TRANSLATE_MODEL),
                transcribe_model: value("OPENAI_TRANSCRIBE_MODEL", DEFAULT_OPENAI_TRANSCRIBE_MODEL),
            },
            Provider::OpenAiTranscribe => Self::OpenAiTranscribe {
                host: host("OPENAI_WS_HOST", DEFAULT_OPENAI_HOST),
                model: value(
                    "OPENAI_LIVE_TRANSCRIBE_MODEL",
                    DEFAULT_OPENAI_LIVE_TRANSCRIBE_MODEL,
                ),
                keywords: Vec::new(),
                language: None,
            },
            Provider::Mistral => Self::Mistral {
                host: host("MISTRAL_WS_HOST", DEFAULT_MISTRAL_HOST),
                model: value("MISTRAL_TRANSCRIBE_MODEL", DEFAULT_MISTRAL_MODEL),
                delay_ms: var("MISTRAL_TARGET_STREAMING_DELAY_MS")
                    .map(|v| v.parse::<u32>())
                    .transpose()
                    .context("MISTRAL_TARGET_STREAMING_DELAY_MS must be an integer")?
                    .unwrap_or(DEFAULT_TARGET_STREAMING_DELAY_MS),
                context_bias: Vec::new(),
                language: None,
            },
            // Always the paid host: `api-free.deepl.com` has no Voice API, and a Free key is
            // refused before a session starts (`secrets::check_plan`).
            Provider::DeepL => Self::DeepL {
                host: host("DEEPL_API_HOST", DEFAULT_DEEPL_HOST),
            },
            Provider::Qwen => Self::Qwen {
                host: host("QWEN_WS_HOST", DEFAULT_QWEN_HOST),
                model: value("QWEN_TRANSLATE_MODEL", DEFAULT_QWEN_MODEL),
                glossary: Vec::new(),
            },
            Provider::OnDevice => Self::OnDevice,
            Provider::Whisper | Provider::WhisperTranslate | Provider::LmStudio => Self::Whisper,
        })
    }

    /// Add the session's glossary for the realtime clients that send it: Gemini Live Translate as
    /// `systemInstruction`, Mistral as `context_bias`, Gemini Transcribe as `customVocabulary`,
    /// OpenAI's transcription as `keywords`, Qwen as `translation.corpus.phrases`. Local Whisper
    /// takes it from the start options (`SessionBuilder::add_local_source`); OpenAI translation
    /// and DeepL ignore it. Each is sent the list's first terms, as many as it takes
    /// (`glossary::engine_limit`).
    pub(super) fn with_glossary(mut self, glossary: &[String]) -> Self {
        let first = |provider| crate::glossary::for_engine(provider, glossary);
        match &mut self {
            Self::Gemini {
                glossary: terms, ..
            } => *terms = first(Provider::Gemini),
            Self::Mistral {
                context_bias: terms,
                ..
            } => *terms = first(Provider::Mistral),
            Self::GeminiTranscribe {
                custom_vocabulary: terms,
                ..
            } => *terms = first(Provider::GeminiTranscribe),
            Self::OpenAiTranscribe {
                keywords: terms, ..
            } => *terms = first(Provider::OpenAiTranscribe),
            Self::Qwen {
                glossary: terms, ..
            } => *terms = first(Provider::Qwen),
            Self::OpenAi { .. } | Self::DeepL { .. } | Self::OnDevice | Self::Whisper => {}
        }
        self
    }

    /// Add the spoken language the operator chose, for the realtime clients that take it as a
    /// hint: Gemini Transcribe as `languageCodes`, OpenAI's transcription as `languages`. `None`
    /// keeps automatic detection; `options::validate_start` has already refused a language the
    /// engine cannot name. Local Whisper takes it from the start options; the other engines
    /// detect the language themselves.
    pub(super) fn with_spoken_language(mut self, spoken: Option<&str>) -> Self {
        match &mut self {
            Self::GeminiTranscribe { language_codes, .. } => {
                *language_codes = spoken
                    .and_then(crate::gemini::transcribe::language_codes)
                    .unwrap_or_default();
            }
            Self::OpenAiTranscribe { language, .. } => {
                *language = spoken.map(str::to_string);
            }
            Self::Mistral { language, .. } => {
                *language = spoken
                    .and_then(crate::mistral::language_code)
                    .map(str::to_string);
            }
            _ => {}
        }
        self
    }

    pub(super) fn spawn_client(
        &self,
        io: ClientIo,
        api_key: &str,
        target: TargetLanguage,
        vad: Option<&Arc<crate::whisper::vad::Vad>>,
    ) -> Result<AsyncJoinHandle<()>> {
        let origin = io.origin;
        let api_key = api_key.to_string();
        let target_language_code = target.bcp47().to_string();
        Ok(match self {
            Self::Gemini {
                host,
                model,
                glossary,
            } => io.spawn_realtime(
                GeminiConfig {
                    api_key,
                    model: model.clone(),
                    host: host.clone(),
                    target_language_code,
                    glossary: glossary.clone(),
                    origin,
                }
                .into_client(),
            ),
            Self::GeminiTranscribe {
                host,
                model,
                language_codes,
                custom_vocabulary,
            } => io.spawn_realtime(
                GeminiTranscribeConfig {
                    api_key,
                    model: model.clone(),
                    host: host.clone(),
                    language_codes,
                    custom_vocabulary: custom_vocabulary.clone(),
                    vad: vad.cloned(),
                    origin,
                }
                .into_client(),
            ),
            Self::OpenAi {
                host,
                model,
                transcribe_model,
            } => io.spawn_realtime(OpenAiConfig {
                api_key,
                model: model.clone(),
                transcribe_model: transcribe_model.clone(),
                host: host.clone(),
                target_language_code,
                origin,
            }),
            Self::OpenAiTranscribe {
                host,
                model,
                keywords,
                language,
            } => io.spawn_realtime(
                OpenAiTranscribeConfig {
                    api_key,
                    model: model.clone(),
                    host: host.clone(),
                    keywords: keywords.clone(),
                    language: language.clone(),
                    origin,
                }
                .into_client(),
            ),
            Self::Mistral {
                host,
                model,
                delay_ms,
                context_bias,
                language,
            } => io.spawn_realtime(
                MistralConfig {
                    api_key,
                    model: model.clone(),
                    host: host.clone(),
                    target_streaming_delay_ms: *delay_ms,
                    context_bias: context_bias.clone(),
                    language: language.clone(),
                    origin,
                }
                .into_client(),
            ),
            Self::DeepL { host } => io.spawn_realtime(
                DeepLConfig {
                    api_key,
                    api_base: format!("https://{host}"),
                    target,
                    origin,
                }
                .into_client(),
            ),
            Self::Qwen {
                host,
                model,
                glossary,
            } => io.spawn_realtime(
                QwenConfig {
                    api_key,
                    model: model.clone(),
                    host: host.clone(),
                    target,
                    glossary: glossary.clone(),
                    origin,
                    #[cfg(test)]
                    ws_url_override: None,
                }
                .into_client(),
            ),
            Self::OnDevice => {
                let config = OnDeviceConfig {
                    origin,
                    language: target.try_into()?,
                };
                tauri::async_runtime::spawn(ondevice::run_session(
                    io.app,
                    config,
                    io.audio_rx,
                    io.cancel,
                    io.clock,
                    io.pause,
                ))
            }
            Self::Whisper => anyhow::bail!("Whisper requires the local audio pipeline"),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn another_providers_malformed_override_does_not_block_a_session() {
        let env =
            |name: &str| (name == "MISTRAL_TARGET_STREAMING_DELAY_MS").then(|| "soon".to_string());
        assert!(ProviderSettings::resolve_with(Provider::Gemini, env).is_ok());
        assert!(ProviderSettings::resolve_with(Provider::Mistral, env).is_err());
    }

    #[test]
    fn model_overrides_apply_and_defaults_fill_the_rest() {
        let env = |name: &str| (name == "OPENAI_TRANSLATE_MODEL").then(|| "pinned".to_string());
        let ProviderSettings::OpenAi {
            model,
            transcribe_model,
            ..
        } = ProviderSettings::resolve_with(Provider::OpenAi, env).unwrap()
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(model, "pinned");
        assert_eq!(transcribe_model, DEFAULT_OPENAI_TRANSCRIBE_MODEL);
    }

    #[test]
    fn host_overrides_are_honoured_only_in_debug_builds() {
        let env = |name: &str| (name == "GEMINI_WS_HOST").then(|| "localhost:9000".to_string());
        let ProviderSettings::Gemini { host, .. } =
            ProviderSettings::resolve_with(Provider::Gemini, env).unwrap()
        else {
            panic!("wrong provider settings")
        };
        let expected = if cfg!(debug_assertions) {
            "localhost:9000"
        } else {
            DEFAULT_HOST
        };
        assert_eq!(host, expected);
    }

    #[test]
    fn deepl_uses_the_paid_host_unless_a_debug_build_points_it_elsewhere() {
        let none = |_: &str| None;
        assert_eq!(
            ProviderSettings::resolve_with(Provider::DeepL, none).unwrap(),
            ProviderSettings::DeepL {
                host: "api.deepl.com".into()
            }
        );
        let env = |name: &str| (name == "DEEPL_API_HOST").then(|| "localhost:9000".to_string());
        let ProviderSettings::DeepL { host } =
            ProviderSettings::resolve_with(Provider::DeepL, env).unwrap()
        else {
            panic!("wrong provider settings")
        };
        let expected = if cfg!(debug_assertions) {
            "localhost:9000"
        } else {
            DEFAULT_DEEPL_HOST
        };
        assert_eq!(host, expected);
    }

    #[test]
    fn the_realtime_speech_clients_take_the_glossary() {
        let glossary = ["IWAC".to_string()];
        let none = |_: &str| None;
        let ProviderSettings::Mistral { context_bias, .. } =
            ProviderSettings::resolve_with(Provider::Mistral, none)
                .unwrap()
                .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(context_bias, glossary);
        let ProviderSettings::GeminiTranscribe {
            custom_vocabulary, ..
        } = ProviderSettings::resolve_with(Provider::GeminiTranscribe, none)
            .unwrap()
            .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(custom_vocabulary, glossary);
        let ProviderSettings::OpenAiTranscribe {
            keywords, language, ..
        } = ProviderSettings::resolve_with(Provider::OpenAiTranscribe, none)
            .unwrap()
            .with_glossary(&glossary)
            .with_spoken_language(Some("fr"))
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(keywords, glossary);
        assert_eq!(language.as_deref(), Some("fr"));
        // Mistral takes the spoken language as an ISO 639-1 hint (`jw` maps to `jv`).
        let ProviderSettings::Mistral {
            language: mistral_lang,
            ..
        } = ProviderSettings::resolve_with(Provider::Mistral, none)
            .unwrap()
            .with_spoken_language(Some("jw"))
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(mistral_lang.as_deref(), Some("jv"));
        // Gemini Live Translate takes it in `setup.systemInstruction`.
        let ProviderSettings::Gemini {
            glossary: gemini_terms,
            ..
        } = ProviderSettings::resolve_with(Provider::Gemini, none)
            .unwrap()
            .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(gemini_terms, glossary);
        // Qwen takes it as `translation.corpus.phrases`.
        let ProviderSettings::Qwen {
            glossary: phrases, ..
        } = ProviderSettings::resolve_with(Provider::Qwen, none)
            .unwrap()
            .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(phrases, glossary);
        // The remaining translation models document no vocabulary field.
        for provider in [Provider::OpenAi, Provider::DeepL] {
            assert_eq!(
                ProviderSettings::resolve_with(provider, none)
                    .unwrap()
                    .with_glossary(&glossary),
                ProviderSettings::resolve_with(provider, none).unwrap()
            );
        }
    }

    #[test]
    fn a_long_glossary_goes_whole_to_gemini_and_in_part_to_the_others() {
        let glossary: Vec<String> = (0..crate::glossary::MAX_TERMS)
            .map(|i| format!("term {i}"))
            .collect();
        let none = |_: &str| None;
        let ProviderSettings::GeminiTranscribe {
            custom_vocabulary, ..
        } = ProviderSettings::resolve_with(Provider::GeminiTranscribe, none)
            .unwrap()
            .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(custom_vocabulary, glossary);
        let ProviderSettings::Gemini {
            glossary: gemini_terms,
            ..
        } = ProviderSettings::resolve_with(Provider::Gemini, none)
            .unwrap()
            .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(gemini_terms, glossary[..crate::glossary::SHORT_LIST_TERMS]);
        let ProviderSettings::Mistral { context_bias, .. } =
            ProviderSettings::resolve_with(Provider::Mistral, none)
                .unwrap()
                .with_glossary(&glossary)
        else {
            panic!("wrong provider settings")
        };
        assert_eq!(context_bias, glossary[..crate::glossary::SHORT_LIST_TERMS]);
    }

    #[test]
    fn gemini_transcribe_takes_the_spoken_language_as_its_codes() {
        let none = |_: &str| None;
        let codes = |spoken: Option<&str>| {
            let ProviderSettings::GeminiTranscribe { language_codes, .. } =
                ProviderSettings::resolve_with(Provider::GeminiTranscribe, none)
                    .unwrap()
                    .with_spoken_language(spoken)
            else {
                panic!("wrong provider settings")
            };
            language_codes
        };
        assert_eq!(codes(None), &[] as &[&str]);
        assert_eq!(codes(Some("fr")), ["fr-FR"]);
        assert_eq!(codes(Some("pt")), ["pt-BR", "pt-PT"]);
        // The other realtime clients detect the spoken language themselves.
        for provider in [Provider::OpenAi, Provider::Gemini] {
            assert_eq!(
                ProviderSettings::resolve_with(provider, none)
                    .unwrap()
                    .with_spoken_language(Some("fr")),
                ProviderSettings::resolve_with(provider, none).unwrap()
            );
        }
    }
}
