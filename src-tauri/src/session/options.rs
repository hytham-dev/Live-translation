//! What a start request may ask for, and which sources and caption languages it runs.

use anyhow::Result;

use crate::types::{AudioSource, Origin, OutputMode, Provider, StartOptions, TargetLanguage};
use crate::{glossary, whisper};

fn validate_provider(mode: OutputMode, provider: Provider) -> Result<()> {
    anyhow::ensure!(
        provider.can_translate() == (mode == OutputMode::Translate),
        "The selected provider does not support this output mode"
    );
    Ok(())
}

pub(super) fn validate_start(options: &StartOptions) -> Result<()> {
    validate_provider(options.mode, options.provider)?;
    // Both Whisper tasks take the spoken language (translating, it is the one Whisper
    // translates from); Gemini Transcribe and OpenAI's transcription take it as a hint.
    if options.provider.takes_spoken_language() {
        whisper::validate_language(options.spoken_language.as_deref())?;
    }
    if options.provider.is_local_whisper() {
        whisper::validate_language_for(options.whisper_model, options.spoken_language.as_deref())?;
    }
    if options.provider == Provider::GeminiTranscribe {
        crate::gemini::transcribe::validate_spoken_language(options.spoken_language.as_deref())?;
    }
    if options.provider == Provider::Mistral {
        crate::mistral::validate_spoken_language(options.spoken_language.as_deref())?;
    }
    anyhow::ensure!(
        options.provider != Provider::WhisperTranslate || options.whisper_model.translates(),
        "The selected model cannot translate; choose Small for translation into English"
    );
    if options.provider.takes_glossary() {
        glossary::validate(&options.glossary)?;
    }
    anyhow::ensure!(
        options.target_language.supported_by(options.provider),
        "{:?} does not support caption language {}",
        options.provider,
        options.target_language.bcp47()
    );
    if options.rehearsal.is_none()
        && options.provider != Provider::OnDevice
        && options.source != AudioSource::Microphone
    {
        crate::audio::applications::validate(&options.system_capture)?;
    }
    if options.provider == Provider::OnDevice && options.source != AudioSource::Microphone {
        anyhow::bail!("The built-in demonstration uses its bundled sample; select Demo audio")
    }
    if options.provider == Provider::OnDevice && options.rehearsal.is_some() {
        anyhow::bail!("The built-in demonstration already uses bundled content")
    }
    if let Some(second) = options.second_target_language {
        anyhow::ensure!(
            options.mode == OutputMode::Translate,
            "A second caption language needs translation mode"
        );
        // The local pipeline runs one transcriber per source, with no lanes to relay to, and
        // Whisper's translate task writes English only.
        anyhow::ensure!(
            !options.provider.is_local_whisper(),
            "The local pipeline writes one caption language; it has no second caption language"
        );
        anyhow::ensure!(
            second != options.target_language,
            "The second caption language is the same as the first"
        );
        anyhow::ensure!(
            second.supported_by(options.provider),
            "{:?} does not support caption language {}",
            options.provider,
            second.bcp47()
        );
    }
    Ok(())
}

/// The languages a session captions in, lane order: the target, then the second one if any.
pub(super) fn caption_languages(options: &StartOptions) -> Vec<TargetLanguage> {
    std::iter::once(options.target_language)
        .chain(options.second_target_language)
        .collect()
}

/// The capture devices a source selection opens, in a stable order.
pub(super) fn live_origins(source: AudioSource) -> Vec<Origin> {
    let mut origins = Vec::new();
    if source.wants_mic() {
        origins.push(Origin::Microphone);
    }
    if source.wants_system() {
        origins.push(Origin::System);
    }
    origins
}

/// Whether the session captions people in the room or on the call: neither a rehearsal, which
/// plays a bundled recording, nor the built-in demonstration, which plays a bundled script.
/// Only a live session's captions may leave the machine for an audience (a Zoom share).
pub(super) fn is_live(options: &StartOptions) -> bool {
    options.rehearsal.is_none() && options.provider != Provider::OnDevice
}

/// The sources a session runs. A rehearsal runs exactly one origin, System, off the bundled
/// fixture: `source` and the microphone selection are deliberately ignored, because the point
/// of the mode is to exercise the pipeline with no audio hardware involved at all.
pub(super) fn session_origins(options: &StartOptions) -> Vec<Origin> {
    if options.rehearsal.is_some() {
        vec![Origin::System]
    } else {
        live_origins(options.source)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::session::tests::options;

    #[test]
    fn every_provider_is_rejected_in_the_wrong_mode() {
        for (provider, translates) in [
            (Provider::Gemini, true),
            (Provider::OpenAi, true),
            (Provider::DeepL, true),
            (Provider::Qwen, true),
            (Provider::GeminiTranscribe, false),
            (Provider::OpenAiTranscribe, false),
            (Provider::Mistral, false),
            (Provider::OnDevice, false),
            (Provider::Whisper, false),
            (Provider::WhisperTranslate, true),
        ] {
            assert_eq!(
                validate_provider(OutputMode::Translate, provider).is_ok(),
                translates
            );
            assert_eq!(
                validate_provider(OutputMode::Transcribe, provider).is_ok(),
                !translates
            );
        }
    }

    fn with_second(provider: &str, mode: &str, second: &str) -> StartOptions {
        serde_json::from_value(serde_json::json!({
            "source": "microphone",
            "targetLanguage": "fr",
            "provider": provider,
            "mode": mode,
            "secondTargetLanguage": second,
        }))
        .unwrap()
    }

    #[test]
    fn a_second_caption_language_is_a_second_lane_after_the_first() {
        assert_eq!(
            caption_languages(&options("microphone", None)),
            [TargetLanguage::Fr]
        );
        let dual = with_second("gemini", "translate", "en");
        assert_eq!(
            caption_languages(&dual),
            [TargetLanguage::Fr, TargetLanguage::En]
        );
        assert!(validate_start(&dual).is_ok());
    }

    #[test]
    fn a_second_caption_language_must_be_a_different_supported_translation() {
        assert!(validate_start(&with_second("gemini", "translate", "fr")).is_err());
        assert!(validate_start(&with_second("mistral", "transcribe", "en")).is_err());
        // Gemini offers Akan; OpenAI's thirteen targets do not include it.
        assert!(validate_start(&with_second("gemini", "translate", "ak")).is_ok());
        assert!(validate_start(&with_second("openai", "translate", "ak")).is_err());
    }

    fn local(provider: &str, mode: &str, target: &str) -> StartOptions {
        serde_json::from_value(serde_json::json!({
            "source": "microphone",
            "targetLanguage": target,
            "provider": provider,
            "mode": mode,
            "spokenLanguage": "fr",
        }))
        .unwrap()
    }

    #[test]
    fn whisper_translates_into_english_only_and_only_in_translation_mode() {
        assert!(validate_start(&local("whisper-translate", "translate", "en")).is_ok());
        for target in ["fr", "de", "ja"] {
            assert!(validate_start(&local("whisper-translate", "translate", target)).is_err());
        }
        assert!(validate_start(&local("whisper-translate", "transcribe", "en")).is_err());
        // The spoken language is still checked: it is what Whisper translates from.
        let mut options = local("whisper-translate", "translate", "en");
        options.spoken_language = Some("fake".into());
        assert!(validate_start(&options).is_err());
    }

    /// OpenAI's transcription takes the spoken language as a hint, from the same list.
    #[test]
    fn openai_transcribe_checks_its_spoken_language_hint() {
        assert!(validate_start(&local("openai-transcribe", "transcribe", "en")).is_ok());
        assert!(validate_start(&local("openai-transcribe", "translate", "en")).is_err());
        let mut options = local("openai-transcribe", "transcribe", "en");
        options.spoken_language = Some("fake".into());
        assert!(validate_start(&options).is_err());
        options.spoken_language = None;
        assert!(validate_start(&options).is_ok());
    }

    #[test]
    fn gemini_transcribe_refuses_a_spoken_language_it_cannot_be_told() {
        let mut options = local("gemini-transcribe", "transcribe", "en");
        assert!(validate_start(&options).is_ok());
        options.spoken_language = None;
        assert!(validate_start(&options).is_ok());
        // Whisper hears Yoruba; Google's table has no row for it.
        options.spoken_language = Some("yo".into());
        let error = validate_start(&options).unwrap_err().to_string();
        assert!(error.contains("yo"), "{error}");
        // Mistral accepts any two-letter ISO 639-1 code (and maps Whisper's `jw` to `jv`),
        // but rejects three-letter Whisper codes such as Hawaiian (`haw`).
        let mut mistral = local("mistral", "transcribe", "en");
        assert!(validate_start(&mistral).is_ok());
        mistral.spoken_language = None;
        assert!(validate_start(&mistral).is_ok());
        mistral.spoken_language = Some("haw".into());
        assert!(validate_start(&mistral).is_err());
    }

    #[test]
    fn turbo_transcribes_but_cannot_translate() {
        use crate::whisper::models::ModelId;
        let mut subtitles = local("whisper", "transcribe", "en");
        subtitles.whisper_model = ModelId::Turbo;
        assert!(validate_start(&subtitles).is_ok());
        let mut translation = local("whisper-translate", "translate", "en");
        translation.whisper_model = ModelId::Turbo;
        let error = validate_start(&translation).unwrap_err().to_string();
        assert!(error.contains("cannot translate"), "{error}");
        translation.whisper_model = ModelId::Small;
        assert!(validate_start(&translation).is_ok());
    }

    #[test]
    fn cohere_transcribes_its_fourteen_languages_and_never_translates() {
        use crate::whisper::models::ModelId;
        for model in [ModelId::CohereNano, ModelId::Cohere] {
            let mut subtitles = local("whisper", "transcribe", "fr");
            subtitles.whisper_model = model;
            assert!(validate_start(&subtitles).is_ok());
            // Detection suits every model.
            subtitles.spoken_language = None;
            assert!(validate_start(&subtitles).is_ok());
            // Swahili is Whisper's, not Cohere's.
            subtitles.spoken_language = Some("sw".into());
            let error = validate_start(&subtitles).unwrap_err().to_string();
            assert!(error.contains("does not transcribe"), "{error}");
            let mut translation = local("whisper-translate", "translate", "en");
            translation.whisper_model = model;
            assert!(validate_start(&translation).is_err());
        }
    }

    #[test]
    fn the_echo_filter_is_off_unless_turned_on() {
        assert!(!local("whisper", "transcribe", "en").drop_mic_echo);
        let on: StartOptions = serde_json::from_value(serde_json::json!({
            "source": "both",
            "targetLanguage": "en",
            "mode": "transcribe",
            "provider": "whisper",
            "dropMicEcho": true,
        }))
        .unwrap();
        assert!(on.drop_mic_echo);
    }

    #[test]
    fn the_graphics_processor_is_on_unless_turned_off() {
        assert!(local("whisper", "transcribe", "en").whisper_gpu);
        let off: StartOptions = serde_json::from_value(serde_json::json!({
            "source": "microphone",
            "targetLanguage": "en",
            "provider": "whisper",
            "mode": "transcribe",
            "whisperGpu": false,
        }))
        .unwrap();
        assert!(!off.whisper_gpu);
    }

    #[test]
    fn local_translation_has_no_second_caption_language() {
        for second in [TargetLanguage::Fr, TargetLanguage::De, TargetLanguage::En] {
            let mut options = local("whisper-translate", "translate", "en");
            options.second_target_language = Some(second);
            let error = validate_start(&options).unwrap_err().to_string();
            assert!(error.contains("no second caption language"), "{error}");
        }
        // LM Studio translation rides the same one-lane local pipeline.
        let mut options = local("lmstudio", "translate", "es");
        options.second_target_language = Some(TargetLanguage::Fr);
        let error = validate_start(&options).unwrap_err().to_string();
        assert!(error.contains("no second caption language"), "{error}");
    }

    #[test]
    fn the_glossary_is_checked_wherever_it_is_sent() {
        let start = |provider: &str, glossary: serde_json::Value| {
            let options: StartOptions = serde_json::from_value(serde_json::json!({
                "source": "microphone",
                "targetLanguage": "en",
                "provider": provider,
                "mode": "transcribe",
                "glossary": glossary,
            }))
            .unwrap();
            validate_start(&options)
        };
        for provider in ["mistral", "gemini-transcribe", "whisper"] {
            assert!(start(provider, serde_json::json!(["Voxtral", "IWAC"])).is_ok());
            assert!(start(provider, serde_json::json!(["Voxtral", " "])).is_err());
        }
        // Qwen is a translation engine that sends it too.
        let translate = |glossary: serde_json::Value| {
            let options: StartOptions = serde_json::from_value(serde_json::json!({
                "source": "microphone",
                "targetLanguage": "en",
                "provider": "qwen",
                "mode": "translate",
                "glossary": glossary,
            }))
            .unwrap();
            validate_start(&options)
        };
        assert!(translate(serde_json::json!(["Voxtral", "IWAC"])).is_ok());
        assert!(translate(serde_json::json!(["Voxtral", " "])).is_err());
        // Kept with the setup for when such an engine is chosen again, not sent anywhere else.
        assert!(start("ondevice", serde_json::json!([" "])).is_ok());
    }

    #[test]
    fn whisper_subtitles_are_unchanged() {
        // Subtitles ignore the caption language, whichever one the saved setup holds.
        for target in ["en", "fr", "ja"] {
            assert!(validate_start(&local("whisper", "transcribe", target)).is_ok());
        }
        assert!(validate_start(&local("whisper", "translate", "en")).is_err());
    }

    #[test]
    fn a_session_opens_the_selected_sources_in_order() {
        assert_eq!(
            session_origins(&options("both", None)),
            [Origin::Microphone, Origin::System]
        );
        assert_eq!(
            session_origins(&options("microphone", None)),
            [Origin::Microphone]
        );
        assert_eq!(session_origins(&options("system", None)), [Origin::System]);
    }

    #[test]
    fn only_a_session_on_real_audio_with_a_real_engine_is_live() {
        assert!(is_live(&options("both", None)));
        assert!(!is_live(&options("both", Some("en"))), "a rehearsal");
        let demo: StartOptions = serde_json::from_value(serde_json::json!({
            "source": "microphone",
            "targetLanguage": "en",
            "provider": "ondevice",
            "mode": "transcribe",
        }))
        .unwrap();
        assert!(!is_live(&demo), "the built-in demonstration");
        assert!(is_live(&local("whisper", "transcribe", "en")));
    }

    #[test]
    fn a_rehearsal_plays_one_system_source_whatever_is_selected() {
        for source in ["microphone", "system", "both"] {
            assert_eq!(
                session_origins(&options(source, Some("en"))),
                [Origin::System]
            );
        }
    }
}
