//! The translation prompt: a translate-only system instruction, the previous caption
//! lines as context, and the session's names and terms.
//!
//! Caption lines arrive as sentence fragments from the reconciler, so the model is told
//! to translate the fragment as it stands rather than complete it, and the previous
//! lines ride along so pronouns, tense and names stay consistent across the cuts.

use serde::Serialize;

use crate::types::TargetLanguage;

/// One chat message on the wire.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct Message {
    pub role: &'static str,
    pub content: String,
}

/// How many previous caption lines ride along as context. Three lines is roughly one
/// spoken sentence either side of the cut; more mostly costs prompt-eval time on a
/// small local model, which is caption latency.
pub const CONTEXT_LINES: usize = 3;

/// The English name of a caption language, for the prompt. The catalog's English names
/// live in `src/lib/languages.json`, which the core does not read; this covers the
/// languages a local translation model is realistically asked for, and anything else
/// falls back to its BCP 47 code, which instruction models also understand.
pub fn language_name(language: TargetLanguage) -> &'static str {
    match language.bcp47() {
        "en" => "English",
        "es" => "Spanish",
        "fr" => "French",
        "de" => "German",
        "it" => "Italian",
        "pt" | "pt-BR" | "pt-PT" => "Portuguese",
        "nl" => "Dutch",
        "pl" => "Polish",
        "ru" => "Russian",
        "uk" => "Ukrainian",
        "ar" => "Arabic",
        "he" => "Hebrew",
        "hi" => "Hindi",
        "zh" | "zh-Hans" | "zh-Hant" => "Chinese",
        "ja" => "Japanese",
        "ko" => "Korean",
        "vi" => "Vietnamese",
        "id" => "Indonesian",
        "tr" => "Turkish",
        "sv" => "Swedish",
        "da" => "Danish",
        "no" => "Norwegian",
        "fi" => "Finnish",
        "cs" => "Czech",
        "ro" => "Romanian",
        "el" => "Greek",
        "hu" => "Hungarian",
        "ca" => "Catalan",
        "gl" => "Galician",
        "eu" => "Basque",
        other => other,
    }
}

/// The system instruction for one session: target language and glossary are fixed for
/// its life, so this is built once and reused for every line.
pub fn system_prompt(target: TargetLanguage, glossary: &[String]) -> String {
    let language = language_name(target);
    let mut prompt = format!(
        "You are a live caption translator. Translate each user message into {language}. \
         The messages are fragments of live speech, cut at pauses: translate each fragment \
         exactly as it stands, without completing unfinished sentences. Output only the \
         translation — no explanations, no quotes, no labels. Keep names, numbers and \
         acronyms as written. If a fragment is already in {language}, repeat it unchanged."
    );
    if !glossary.is_empty() {
        prompt.push_str(
            " These names and terms must be spelled exactly as written, in the source and \
             in the translation: ",
        );
        prompt.push_str(&glossary.join(", "));
        prompt.push('.');
    }
    prompt
}

/// The messages for one caption line: the system instruction, the previous lines as
/// user/assistant pairs (oldest first), then the line itself.
pub fn messages(
    system: &str,
    previous: &[(String, String)],
    line: &str,
) -> Vec<Message> {
    let mut messages = Vec::with_capacity(2 + previous.len() * 2);
    messages.push(Message {
        role: "system",
        content: system.to_string(),
    });
    for (source, translation) in previous.iter().rev().take(CONTEXT_LINES).rev() {
        messages.push(Message {
            role: "user",
            content: source.clone(),
        });
        messages.push(Message {
            role: "assistant",
            content: translation.clone(),
        });
    }
    messages.push(Message {
        role: "user",
        content: line.to_string(),
    });
    messages
}

/// Clean a model's answer into a caption: trim surrounding whitespace and one pair of
/// wrapping quotes, which small models add despite the instruction. Anything else is
/// left alone — second-guessing the translation is worse than showing it.
pub fn clean(answer: &str) -> String {
    let trimmed = answer.trim();
    let unquoted = trimmed
        .strip_prefix('"')
        .and_then(|rest| rest.strip_suffix('"'))
        .or_else(|| {
            trimmed
                .strip_prefix('«')
                .and_then(|rest| rest.strip_suffix('»'))
        })
        .unwrap_or(trimmed);
    unquoted.trim().to_string()
}
