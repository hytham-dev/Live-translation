//! Local Whisper transcription with translation by a model in LM Studio (or any
//! OpenAI-compatible server the operator points at): speech becomes text on this
//! computer, and only the text crosses to the configured server. The engine that
//! lifts Whisper's English-only translation limit without a cloud account.
//! See `docs/lmstudio.md`.

mod client;
mod prompt;
mod session;
#[cfg(test)]
mod tests;

#[cfg(test)]
pub use client::DEFAULT_BASE_URL;
pub use client::LmStudioConfig;
pub use session::{Segment, Translator, spawn};

use crate::types::{Origin, StartOptions};

/// The session's LM Studio settings: the setup sheet's base URL and model where the
/// operator set them, the environment where a developer did, and LM Studio's own
/// defaults otherwise. The optional key comes from the environment only in this
/// version — a key field in the setup sheet, stored like the other providers', is
/// the follow-up if LAN servers turn out to matter.
pub fn config_from(options: &StartOptions, origin: Origin) -> LmStudioConfig {
    let mut config = LmStudioConfig::new(options.target_language, origin);
    if let Some(base_url) = options
        .lmstudio_base_url
        .as_deref()
        .map(str::trim)
        .filter(|url| !url.is_empty())
        .map(str::to_string)
        .or_else(|| std::env::var("LMSTUDIO_BASE_URL").ok())
    {
        config.base_url = base_url;
    }
    if let Some(model) = options
        .lmstudio_model
        .as_deref()
        .map(str::trim)
        .filter(|model| !model.is_empty())
        .map(str::to_string)
        .or_else(|| std::env::var("LMSTUDIO_MODEL").ok())
    {
        config.model = model;
    }
    config.api_key = std::env::var("LMSTUDIO_API_KEY")
        .ok()
        .filter(|key| !key.trim().is_empty());
    config
}
