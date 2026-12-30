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
pub fn messages(system: &str, previous: &[(String, String)], line: &str) -> Vec<Message> {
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

/// Dialogue labels a model echoes when it slips from translating into continuing
/// the chat transcript — observed live with TranslateGemma, whose template renders
/// turns as `Human:` / `AI:` and which then repeats the line under alternating
/// labels. A caption never legitimately starts a turn, so these are scrubbed.
const LABELS: [&str; 5] = ["Human:", "AI:", "User:", "Assistant:", "System:"];

/// Byte index of the first label standing as a turn marker: at the start, or after
/// whitespace or sentence punctuation. A label glued inside a word is left alone.
fn label_at(text: &str) -> Option<usize> {
    LABELS
        .iter()
        .flat_map(|label| {
            text.match_indices(label)
                .map(move |(index, _)| (index, label.len()))
        })
        .filter(|&(index, len)| {
            let before_ok = text[..index]
                .chars()
                .next_back()
                .is_none_or(|before| before.is_whitespace() || ".!?…".contains(before));
            let after_ok = text[index + len..]
                .chars()
                .next()
                .is_none_or(char::is_whitespace);
            before_ok && after_ok
        })
        .map(|(index, _)| index)
        .min()
}

fn has_label(text: &str) -> bool {
    label_at(text).is_some()
}

/// The answer with dialogue labels removed: leading labels stripped (a model that
/// opens with `AI:` still translated what follows), and everything from the first
/// embedded label cut — that is where translation stopped and transcript began.
fn unquote(text: &str) -> &str {
    text.strip_prefix('"')
        .and_then(|rest| rest.strip_suffix('"'))
        .or_else(|| {
            text.strip_prefix('«')
                .and_then(|rest| rest.strip_suffix('»'))
        })
        .unwrap_or(text)
}

fn scrub(answer: &str) -> String {
    let mut text = unquote(answer.trim()).trim();
    while let Some(label) = LABELS.iter().find(|label| text.starts_with(**label)) {
        text = text[label.len()..].trim_start();
    }
    if let Some(index) = label_at(text) {
        text = text[..index].trim_end();
    }
    unquote(text).trim().to_string()
}

/// Sentence pieces, terminators kept, blanks dropped.
fn sentences(text: &str) -> Vec<&str> {
    text.split_inclusive(['.', '!', '?', '…'])
        .map(str::trim)
        .filter(|piece| !piece.is_empty())
        .collect()
}

/// The period of an exact sentence loop (`A. A. A.`, `A. B. A. B.`), if the text
/// is one: at least three sentences repeating a shorter run. Two identical
/// sentences can be speech; three is a model stuck.
fn loop_period(pieces: &[&str]) -> Option<usize> {
    if pieces.len() < 3 {
        return None;
    }
    (1..pieces.len()).find(|&period| {
        pieces.len() >= period * 2
            && pieces
                .iter()
                .enumerate()
                .all(|(index, piece)| *piece == pieces[index % period])
    })
}

/// Collapse an exact sentence loop to one run of it.
fn collapse(text: &str) -> String {
    let pieces = sentences(text);
    match loop_period(&pieces) {
        Some(period) => pieces[..period].join(" "),
        None => text.to_string(),
    }
}

/// Clean a model's answer into a caption: dialogue labels scrubbed, an exact
/// sentence loop collapsed, surrounding whitespace and one pair of wrapping
/// quotes trimmed — small models add all of these despite the instruction.
/// Anything else is left alone: second-guessing the translation is worse than
/// showing it.
pub fn clean(answer: &str) -> String {
    collapse(&scrub(answer))
}

fn normalised(text: &str) -> String {
    text.trim().trim_end_matches('.').to_lowercase()
}

/// Whether an answer is a dialogue loop rather than a translation, and so must
/// not be captioned as one nor stored as context: nothing survives scrubbing, a
/// label survives it, or what survives is just the source line echoed back under
/// labels or repetition. The context history is what turns one looped line into
/// every following line, so a degenerate answer never enters it; the caller
/// captions the source line instead, as it does for a failed request. A clean
/// first sentence before the labels (`AI: Me gusta mucho. Human: …`) is not
/// degenerate — scrubbing salvages a real translation.
pub fn is_degenerate(answer: &str, source: &str) -> bool {
    let scrubbed = scrub(answer);
    let cleaned = collapse(&scrubbed);
    if cleaned.is_empty() || has_label(&cleaned) {
        return true;
    }
    let pieces = sentences(&scrubbed);
    let looped = has_label(answer) || loop_period(&pieces).is_some();
    if !looped {
        return false;
    }
    // Echoing the source back, whole or as one run of an alternating loop, is
    // the transcript continuing, not a translation of it.
    normalised(&cleaned) == normalised(source)
        || pieces
            .iter()
            .any(|piece| normalised(piece) == normalised(source))
}
