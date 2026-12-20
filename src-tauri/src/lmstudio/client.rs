//! LM Studio's OpenAI-compatible HTTP API: one streaming chat completion per caption
//! line. See `docs/lmstudio.md`.
//!
//! Unlike the cloud engines this is not a realtime audio client: local Whisper has
//! already turned speech into text, and only that text crosses to the server the
//! operator configured — by default LM Studio on this same computer. The answer
//! streams back as server-sent events, so the caption can grow word by word the way
//! a cloud engine's interim captions do.

use std::time::Duration;

use futures_util::StreamExt;
use serde::{Deserialize, Serialize};

use super::prompt::Message;
use crate::errors::{AppError, id};
use crate::types::{Origin, TargetLanguage};

/// Where LM Studio's local server listens until the operator says otherwise.
pub const DEFAULT_BASE_URL: &str = "http://127.0.0.1:1234/v1";
/// Translation wants the same answer twice, not variety.
pub const DEFAULT_TEMPERATURE: f32 = 0.2;
/// A caption line is a sentence fragment; this caps a model that starts explaining.
pub const DEFAULT_MAX_TOKENS: u32 = 80;
/// A caption that has not finished in this long is stale; the next line matters more.
const REQUEST_TIMEOUT: Duration = Duration::from_secs(30);
const CONNECT_TIMEOUT: Duration = Duration::from_secs(5);

/// One LM Studio source: where the server is, which model it should run, and the
/// caption language its answers are written in. No `Debug`: the optional key is a
/// credential, and credentials do not belong in a log.
#[derive(Clone)]
pub struct LmStudioConfig {
    /// `http://127.0.0.1:1234/v1`, or another OpenAI-compatible server's base URL.
    pub base_url: String,
    /// The model id as LM Studio names it; empty asks for whatever model is loaded.
    pub model: String,
    /// Only for a server that asks for one (LM Studio's optional auth, or a LAN
    /// server). Read from the environment in the core; never reaches the renderer.
    pub api_key: Option<String>,
    pub temperature: f32,
    pub max_tokens: u32,
    pub target: TargetLanguage,
    pub origin: Origin,
}

impl LmStudioConfig {
    pub fn new(target: TargetLanguage, origin: Origin) -> Self {
        Self {
            base_url: DEFAULT_BASE_URL.to_string(),
            model: String::new(),
            api_key: None,
            temperature: DEFAULT_TEMPERATURE,
            max_tokens: DEFAULT_MAX_TOKENS,
            target,
            origin,
        }
    }

    fn endpoint(&self, path: &str) -> String {
        format!("{}/{path}", self.base_url.trim_end_matches('/'))
    }

    /// Whether caption text stays on this computer. Anything else is the operator's
    /// explicit choice of server, and the setup sheet says so before Start.
    #[cfg(test)]
    pub fn is_loopback(&self) -> bool {
        reqwest::Url::parse(&self.base_url)
            .ok()
            .and_then(|url| url.host_str().map(str::to_string))
            .is_some_and(|host| {
                host == "localhost"
                    || host
                        .parse::<std::net::IpAddr>()
                        .is_ok_and(|ip| ip.is_loopback())
            })
    }
}

/// The request body. `model` is omitted when empty: LM Studio then answers with the
/// model it has loaded, which is the one the operator picked in its own window.
#[derive(Serialize)]
struct ChatRequest<'a> {
    #[serde(skip_serializing_if = "is_empty_str")]
    model: &'a str,
    messages: &'a [Message],
    temperature: f32,
    max_tokens: u32,
    stream: bool,
}

fn is_empty_str(value: &&str) -> bool {
    value.is_empty()
}

/// One streamed chunk: `choices[0].delta.content` is the next piece of the answer.
/// Everything else LM Studio sends (ids, finish reasons, usage) is ignored.
#[derive(Deserialize)]
struct ChatChunk {
    #[serde(default)]
    choices: Vec<Choice>,
}

#[derive(Deserialize)]
struct Choice {
    #[serde(default)]
    delta: Delta,
}

#[derive(Default, Deserialize)]
struct Delta {
    #[serde(default)]
    content: Option<String>,
}

/// The error body LM Studio and other OpenAI-compatible servers answer with:
/// `{ "error": { "message": …, "code": … } }`, or a bare `{ "message": … }`.
fn error_message(body: &str) -> String {
    let Ok(value) = serde_json::from_str::<serde_json::Value>(body) else {
        return body.trim().chars().take(300).collect();
    };
    value
        .get("error")
        .and_then(|error| error.get("message"))
        .or_else(|| value.get("message"))
        .and_then(serde_json::Value::as_str)
        .map(|message| message.trim().to_string())
        .unwrap_or_default()
}

/// Which failure an HTTP refusal is, in the core's ids. A model the server does not
/// have is the operator's fixable mistake and gets its own sentence; the rest is a
/// request the server would not serve.
fn classify_refusal(status: reqwest::StatusCode, body: &str) -> AppError {
    let message = error_message(body);
    let detail = if message.is_empty() {
        format!("HTTP {status}")
    } else {
        format!("HTTP {status}: {message}")
    };
    let lower = message.to_lowercase();
    if status == reqwest::StatusCode::NOT_FOUND
        || lower.contains("model")
            && (lower.contains("not found")
                || lower.contains("not loaded")
                || lower.contains("no model"))
    {
        AppError::with(id::LMSTUDIO_MODEL, detail)
    } else {
        AppError::with(id::LMSTUDIO_REQUEST, detail)
    }
}

/// A transport failure: nothing answered, or nothing answered in time. Both are
/// "check LM Studio is running with its server started" to the operator, with the
/// technical text underneath saying which.
fn classify_transport(error: &reqwest::Error) -> AppError {
    if error.is_timeout() {
        AppError::with(id::LMSTUDIO_TIMEOUT, error)
    } else {
        AppError::with(id::LMSTUDIO_UNREACHABLE, error)
    }
}

/// Incremental server-sent-events parsing: bytes arrive in arbitrary pieces, lines
/// are `data: {json}` or the closing `data: [DONE]`. Pure, so it is tested without
/// a server.
#[derive(Default)]
pub struct SseParser {
    buffer: String,
    pub done: bool,
}

impl SseParser {
    /// Feed one piece of the body; the answer pieces it completes come back in order.
    pub fn feed(&mut self, piece: &str) -> Vec<String> {
        self.buffer.push_str(piece);
        let mut deltas = Vec::new();
        while let Some(end) = self.buffer.find('\n') {
            let line: String = self.buffer.drain(..=end).collect();
            let line = line.trim();
            let Some(data) = line.strip_prefix("data:") else {
                continue;
            };
            let data = data.trim();
            if data == "[DONE]" {
                self.done = true;
                continue;
            }
            if let Ok(chunk) = serde_json::from_str::<ChatChunk>(data) {
                for choice in chunk.choices {
                    if let Some(content) = choice.delta.content.filter(|c| !c.is_empty()) {
                        deltas.push(content);
                    }
                }
            }
        }
        deltas
    }
}

/// The HTTP client, built once per source and kept for the session: caption lines
/// are frequent and small, and a fresh connection each time would cost more than
/// the translation.
pub struct LmStudioClient {
    config: LmStudioConfig,
    http: reqwest::Client,
}

impl LmStudioClient {
    pub fn new(config: LmStudioConfig) -> Result<Self, AppError> {
        let http = reqwest::Client::builder()
            .connect_timeout(CONNECT_TIMEOUT)
            .timeout(REQUEST_TIMEOUT)
            // The server is the operator's own, usually on this computer: a system
            // proxy must not intercept loopback caption text on its way there.
            .no_proxy()
            .build()
            .map_err(|error| AppError::with(id::LMSTUDIO_UNREACHABLE, error))?;
        Ok(Self { config, http })
    }

    fn request(&self, path: &str) -> reqwest::RequestBuilder {
        let request = self.http.post(self.config.endpoint(path));
        match &self.config.api_key {
            Some(key) if !key.is_empty() => request.bearer_auth(key),
            _ => request,
        }
    }

    /// Translate one caption line, calling `on_delta` with the answer so far as it
    /// streams. The finished answer comes back whole.
    pub async fn translate(
        &self,
        messages: &[Message],
        mut on_delta: impl FnMut(&str),
    ) -> Result<String, AppError> {
        let body = ChatRequest {
            model: &self.config.model,
            messages,
            temperature: self.config.temperature,
            max_tokens: self.config.max_tokens,
            stream: true,
        };
        let response = self
            .request("chat/completions")
            .header(reqwest::header::CONTENT_TYPE, "application/json")
            .body(serde_json::to_string(&body).unwrap_or_default())
            .send()
            .await
            .map_err(|error| classify_transport(&error))?;
        let status = response.status();
        if !status.is_success() {
            let body = response.text().await.unwrap_or_default();
            return Err(classify_refusal(status, &body));
        }
        let mut parser = SseParser::default();
        let mut answer = String::new();
        let mut stream = response.bytes_stream();
        while let Some(piece) = stream.next().await {
            let piece = piece.map_err(|error| classify_transport(&error))?;
            for delta in parser.feed(&String::from_utf8_lossy(&piece)) {
                answer.push_str(&delta);
                on_delta(&answer);
            }
            if parser.done {
                break;
            }
        }
        Ok(answer)
    }

    /// The model ids the server offers, for the setup sheet's connection test.
    #[cfg(test)]
    pub async fn list_models(&self) -> Result<Vec<String>, AppError> {
        let request = self.http.get(self.config.endpoint("models"));
        let request = match &self.config.api_key {
            Some(key) if !key.is_empty() => request.bearer_auth(key),
            _ => request,
        };
        let response = request
            .send()
            .await
            .map_err(|error| classify_transport(&error))?;
        let status = response.status();
        if !status.is_success() {
            let body = response.text().await.unwrap_or_default();
            return Err(classify_refusal(status, &body));
        }
        let body = response
            .text()
            .await
            .map_err(|error| classify_transport(&error))?;
        let value: serde_json::Value = serde_json::from_str(&body)
            .map_err(|error| AppError::with(id::LMSTUDIO_REQUEST, error))?;
        Ok(value
            .get("data")
            .and_then(serde_json::Value::as_array)
            .map(|models| {
                models
                    .iter()
                    .filter_map(|model| model.get("id")?.as_str().map(str::to_string))
                    .collect()
            })
            .unwrap_or_default())
    }
}
