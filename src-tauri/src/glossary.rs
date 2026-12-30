//! The operator's names and terms: speaker names, institutions, acronyms and jargon the speech
//! engine is asked to favour for a whole session. One list in the setup, sent the way each
//! engine takes it: Gemini Live Translate's `systemInstruction`, Voxtral's `context_bias`,
//! Gemini Transcribe's `customVocabulary`, OpenAI's `keywords`, Qwen's
//! `translation.corpus.phrases` and local Whisper's decoder prompt (`whisper::prompt`). OpenAI
//! translation and DeepL take none.

use anyhow::Result;

use crate::types::Provider;

/// The list's limits, the same in the setup sheet (`src/lib/glossary.ts`, which
/// `src/lib/contract.test.ts` holds to these numbers). The list is as long as the engine that
/// takes the most: Gemini Transcribe Live 1 documents up to 1,000 terms.
pub const MAX_TERMS: usize = 1000;
pub const MAX_TERM_CHARS: usize = 200;

/// How many of the list's first terms Gemini Live Translate, Voxtral, OpenAI's transcription
/// and Qwen are sent: the list's length through 2.0.0, before Gemini Transcribe's 1,000.
/// Voxtral shares a 65,536-token window and Gemini Live Translate a 16,384-token window between
/// the list and the audio; OpenAI and Qwen publish no limit.
pub const SHORT_LIST_TERMS: usize = 100;

/// How many of the list's first terms `provider` is sent; `None` for every one of them. Local
/// Whisper takes as many as fit its decoder prompt (`whisper::prompt`), so it is given all.
pub fn engine_limit(provider: Provider) -> Option<usize> {
    match provider {
        Provider::GeminiTranscribe => Some(MAX_TERMS),
        Provider::Gemini
        | Provider::Mistral
        | Provider::OpenAiTranscribe
        | Provider::Qwen
        | Provider::LmStudio => Some(SHORT_LIST_TERMS),
        _ => None,
    }
}

/// The terms `provider` is sent: the list's first ones, in the operator's order.
pub fn for_engine(provider: Provider, terms: &[String]) -> Vec<String> {
    let count = engine_limit(provider).map_or(terms.len(), |limit| limit.min(terms.len()));
    if count < terms.len() {
        tracing::info!(
            provider = ?provider,
            sent = count,
            listed = terms.len(),
            "names and terms: only the first ones go to this engine"
        );
    }
    terms[..count].to_vec()
}

/// Reject a list the setup sheet would not have produced.
pub fn validate(terms: &[String]) -> Result<()> {
    anyhow::ensure!(
        terms.len() <= MAX_TERMS,
        "The glossary holds at most {MAX_TERMS} names and terms"
    );
    for term in terms {
        anyhow::ensure!(!term.trim().is_empty(), "A glossary entry is empty");
        anyhow::ensure!(
            term.chars().count() <= MAX_TERM_CHARS,
            "A glossary entry is longer than {MAX_TERM_CHARS} characters"
        );
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_glossary_the_setup_sheet_would_not_make_is_refused() {
        let term = |chars: usize| "é".repeat(chars);
        assert!(validate(&[]).is_ok());
        assert!(validate(&[term(MAX_TERM_CHARS)]).is_ok());
        assert!(validate(&[term(MAX_TERM_CHARS + 1)]).is_err());
        assert!(validate(&["  ".into()]).is_err());
        assert!(validate(&vec!["IWAC".to_string(); MAX_TERMS]).is_ok());
        assert!(validate(&vec!["IWAC".to_string(); MAX_TERMS + 1]).is_err());
    }

    #[test]
    fn each_engine_is_sent_the_first_terms_it_takes() {
        let list: Vec<String> = (0..MAX_TERMS).map(|i| format!("term {i}")).collect();
        assert_eq!(
            for_engine(Provider::GeminiTranscribe, &list).len(),
            MAX_TERMS
        );
        for provider in [
            Provider::Gemini,
            Provider::Mistral,
            Provider::OpenAiTranscribe,
            Provider::Qwen,
        ] {
            let sent = for_engine(provider, &list);
            assert_eq!(sent, list[..SHORT_LIST_TERMS], "{provider:?}");
        }
        // Whisper fits its prompt itself.
        assert_eq!(for_engine(Provider::Whisper, &list).len(), MAX_TERMS);
        // A short list goes whole everywhere.
        let short = vec!["IWAC".to_string(), "Ki-Zerbo".to_string()];
        assert_eq!(for_engine(Provider::Mistral, &short), short);
    }

    #[test]
    fn every_engine_that_takes_the_list_has_a_limit_within_it() {
        for provider in [
            Provider::Gemini,
            Provider::GeminiTranscribe,
            Provider::OpenAi,
            Provider::OpenAiTranscribe,
            Provider::Mistral,
            Provider::DeepL,
            Provider::Qwen,
            Provider::OnDevice,
            Provider::Whisper,
            Provider::WhisperTranslate,
        ] {
            if let Some(limit) = engine_limit(provider) {
                assert!(provider.takes_glossary(), "{provider:?}");
                assert!(limit <= MAX_TERMS, "{provider:?}");
            }
        }
    }
}
