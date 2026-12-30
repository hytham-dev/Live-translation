//! The LM Studio client and prompt: wire parsing and error classification as pure
//! functions, and whole requests against a loopback HTTP server. Nothing here
//! reaches a real LM Studio except `live_probe`, which is ignored unless asked for.

use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

use super::client::{
    LmStudioClient, LmStudioConfig, MAX_ANSWER_BYTES, MAX_SSE_LINE_BYTES, SseParser, error_message,
};
use super::prompt;
use crate::errors::id;
use crate::types::{Origin, TargetLanguage};

fn config(base_url: &str) -> LmStudioConfig {
    let mut config = LmStudioConfig::new(TargetLanguage::Es, Origin::Microphone);
    config.base_url = base_url.to_string();
    config
}

#[test]
fn the_prompt_names_the_language_and_the_glossary() {
    let system = prompt::system_prompt(TargetLanguage::Es, &["IWAC".into(), "Austin".into()]);
    assert!(system.contains("into Spanish"), "{system}");
    assert!(system.contains("Output only the translation"), "{system}");
    assert!(system.contains("IWAC, Austin"), "{system}");
    let bare = prompt::system_prompt(TargetLanguage::Es, &[]);
    assert!(!bare.contains("spelled exactly"), "{bare}");
}

#[test]
fn previous_lines_ride_along_oldest_first_and_capped() {
    let previous: Vec<(String, String)> = (0..5)
        .map(|i| (format!("line {i}"), format!("línea {i}")))
        .collect();
    let messages = prompt::messages("system", &previous, "next");
    // System, three context pairs, the line itself.
    assert_eq!(messages.len(), 8);
    assert_eq!(messages[1].content, "line 2");
    assert_eq!(messages[2].content, "línea 2");
    assert_eq!(messages[7].content, "next");
}

#[test]
fn answers_are_cleaned_of_wrapping_quotes_only() {
    assert_eq!(prompt::clean("  Hola a todos. \n"), "Hola a todos.");
    assert_eq!(prompt::clean("\"Hola a todos.\""), "Hola a todos.");
    assert_eq!(prompt::clean("«Hola a todos.»"), "Hola a todos.");
    assert_eq!(
        prompt::clean("Dijo \"hola\" y se fue."),
        "Dijo \"hola\" y se fue."
    );
}

#[test]
fn dialogue_labels_are_scrubbed_and_the_transcript_cut() {
    // The observed TranslateGemma loop: the line repeated under alternating
    // labels. Scrubbing keeps the first sentence and cuts the rest.
    assert_eq!(
        prompt::clean(
            "So I don't stop. Human: So I don't stop. AI: So I don't stop. \
             Human: So I don't stop."
        ),
        "So I don't stop."
    );
    // A leading label still leaves the translation that follows it.
    assert_eq!(
        prompt::clean("AI: Me gusta mucho. Human: I really like that. AI: Me gusta mucho."),
        "Me gusta mucho."
    );
    assert_eq!(prompt::clean("Assistant: Hola a todos."), "Hola a todos.");
    assert_eq!(
        prompt::clean("Hola a todos.\nUser: Hello everyone."),
        "Hola a todos."
    );
    // A label glued inside a word is not a turn marker.
    assert_eq!(
        prompt::clean("El Human:Factor importa."),
        "El Human:Factor importa."
    );
}

#[test]
fn exact_sentence_loops_collapse_to_one_run() {
    assert_eq!(prompt::clean("Hola. Hola. Hola. Hola."), "Hola.");
    assert_eq!(
        prompt::clean("Me gusta. Mucho. Me gusta. Mucho. Me gusta."),
        "Me gusta. Mucho."
    );
    // Two identical sentences can be speech, and varied text is left alone.
    assert_eq!(prompt::clean("Sí. Sí."), "Sí. Sí.");
    assert_eq!(
        prompt::clean("Hola. ¿Qué tal? Muy bien."),
        "Hola. ¿Qué tal? Muy bien."
    );
}

#[test]
fn looped_answers_are_degenerate_and_salvaged_ones_are_not() {
    // Source echoed under labels, or repeated bare: the transcript continuing.
    assert!(prompt::is_degenerate(
        "So I don't stop. Human: So I don't stop. AI: So I don't stop.",
        "So I don't stop."
    ));
    assert!(prompt::is_degenerate(
        "So I don't stop. So I don't stop. So I don't stop.",
        "So I don't stop."
    ));
    // Alternating translation and source is still the loop.
    assert!(prompt::is_degenerate(
        "Me gusta mucho. I really like that. Me gusta mucho. I really like that.",
        "I really like that."
    ));
    assert!(prompt::is_degenerate("", "Hello."));
    assert!(prompt::is_degenerate("Human: AI: Human:", "Hello."));
    // A real translation before the labels is salvaged, not rejected.
    assert!(!prompt::is_degenerate(
        "AI: Me gusta mucho. Human: I really like that. AI: Me gusta mucho.",
        "I really like that."
    ));
    // Ordinary answers, including the source repeated unchanged when it is
    // already in the caption language, are not degenerate.
    assert!(!prompt::is_degenerate("Hola a todos.", "Hello everyone."));
    assert!(!prompt::is_degenerate("Hola a todos.", "Hola a todos."));
    assert!(!prompt::is_degenerate("Hola. Hola. Hola.", "Hello."));
}

#[test]
fn sse_pieces_reassemble_across_chunk_boundaries() {
    let mut parser = SseParser::default();
    let mut deltas = parser.feed("data: {\"choices\":[{\"delta\":{\"content\":\"Ho");
    assert!(deltas.is_empty());
    deltas.extend(
        parser.feed("la\"}}]}\n\ndata: {\"choices\":[{\"delta\":{\"content\":\" a todos\"}}]}\n"),
    );
    deltas.extend(parser.feed("data: [DONE]\n"));
    assert_eq!(deltas, ["Hola", " a todos"]);
    assert!(parser.done);
}

#[test]
fn an_overlong_sse_line_is_dropped_and_the_next_line_parses() {
    let mut parser = SseParser::default();
    // One line past the cap, split across pieces with no newline until late.
    let flood = "x".repeat(MAX_SSE_LINE_BYTES);
    assert!(parser.feed(&flood).is_empty());
    assert!(parser.feed(&flood).is_empty());
    let deltas =
        parser.feed("\ndata: {\"choices\":[{\"delta\":{\"content\":\"Hola\"}}]}\ndata: [DONE]\n");
    assert_eq!(deltas, ["Hola"]);
    assert!(parser.done);
}

#[test]
fn error_messages_are_truncated_whichever_shape_they_arrive_in() {
    let long = "e".repeat(5_000);
    let json = format!(r#"{{"error":{{"message":"{long}"}}}}"#);
    assert_eq!(error_message(&json).chars().count(), 300);
    assert_eq!(error_message(&long).chars().count(), 300);
}

#[test]
fn loopback_is_recognised_and_a_lan_server_is_not() {
    assert!(config("http://127.0.0.1:1234/v1").is_loopback());
    assert!(config("http://localhost:1234/v1").is_loopback());
    assert!(!config("http://192.168.1.50:1234/v1").is_loopback());
}

/// A one-request loopback server answering `response` whole, and the request it saw.
async fn serve_once(response: String) -> (String, tokio::task::JoinHandle<String>) {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let address = listener.local_addr().unwrap();
    let server = tokio::spawn(async move {
        let (mut socket, _) = listener.accept().await.unwrap();
        let mut request = Vec::new();
        let mut buffer = [0u8; 4096];
        // Read headers, then the body the Content-Length names.
        loop {
            let read = socket.read(&mut buffer).await.unwrap();
            if read == 0 {
                break;
            }
            request.extend_from_slice(&buffer[..read]);
            let text = String::from_utf8_lossy(&request);
            if let Some(head_end) = text.find("\r\n\r\n") {
                let length: usize = text[..head_end]
                    .lines()
                    .find_map(|line| {
                        line.to_lowercase()
                            .strip_prefix("content-length:")
                            .and_then(|value| value.trim().parse().ok())
                    })
                    .unwrap_or(0);
                if text.len() >= head_end + 4 + length {
                    break;
                }
            }
        }
        socket.write_all(response.as_bytes()).await.unwrap();
        String::from_utf8_lossy(&request).into_owned()
    });
    (format!("http://{address}/v1"), server)
}

fn http(status: &str, content_type: &str, body: &str) -> String {
    format!(
        "HTTP/1.1 {status}\r\ncontent-type: {content_type}\r\ncontent-length: {}\r\nconnection: close\r\n\r\n{body}",
        body.len()
    )
}

#[tokio::test]
async fn a_line_translates_over_streamed_sse() {
    let body = "data: {\"choices\":[{\"delta\":{\"content\":\"Hola\"}}]}\n\n\
                data: {\"choices\":[{\"delta\":{\"content\":\" a todos.\"}}]}\n\n\
                data: [DONE]\n\n";
    let (base, server) = serve_once(http("200 OK", "text/event-stream", body)).await;
    let client = LmStudioClient::new(config(&base)).unwrap();
    let messages = prompt::messages("system", &[], "Hello everyone.");
    let mut interims = Vec::new();
    let answer = client
        .translate(&messages, |so_far| interims.push(so_far.to_string()))
        .await
        .unwrap();
    assert_eq!(answer, "Hola a todos.");
    assert_eq!(interims, ["Hola", "Hola a todos."]);
    let request = server.await.unwrap();
    assert!(
        request.starts_with("POST /v1/chat/completions"),
        "{request}"
    );
    assert!(request.contains("\"stream\":true"), "{request}");
    // Turn labels stop generation, inline as well as after a newline, and
    // translation is deterministic.
    assert!(
        request.contains(
            "\"stop\":[\"\\nHuman:\",\" Human:\",\"\\nAI:\",\" AI:\",\
             \"\\nUser:\",\" User:\",\"\\nAssistant:\",\" Assistant:\"]"
        ),
        "{request}"
    );
    assert!(request.contains("\"temperature\":0.0"), "{request}");
    assert!(request.contains("Hello everyone."), "{request}");
    // No model was configured, so none is sent: LM Studio uses the loaded one.
    assert!(!request.contains("\"model\""), "{request}");
}

#[tokio::test]
async fn a_missing_model_is_its_own_error() {
    let body =
        r#"{"error":{"message":"Model 'translategemma-4b' not found","code":"model_not_found"}}"#;
    let (base, _server) = serve_once(http("404 Not Found", "application/json", body)).await;
    let mut config = config(&base);
    config.model = "translategemma-4b".into();
    let client = LmStudioClient::new(config).unwrap();
    let error = client
        .translate(&prompt::messages("system", &[], "Hello."), |_| {})
        .await
        .unwrap_err();
    assert_eq!(error.id, id::LMSTUDIO_MODEL);
    assert!(error.detail.unwrap().contains("not found"));
}

#[tokio::test]
async fn a_redirect_is_refused_not_followed_with_the_caption() {
    let response = "HTTP/1.1 307 Temporary Redirect\r\n\
                    location: http://127.0.0.1:1/v1/chat/completions\r\n\
                    content-length: 0\r\nconnection: close\r\n\r\n"
        .to_string();
    let (base, _server) = serve_once(response).await;
    let client = LmStudioClient::new(config(&base)).unwrap();
    let error = client
        .translate(&prompt::messages("system", &[], "Hello."), |_| {})
        .await
        .unwrap_err();
    assert_eq!(error.id, id::LMSTUDIO_REQUEST);
    assert!(error.detail.unwrap().contains("307"));
}

#[tokio::test]
async fn an_endless_answer_is_capped_at_a_caption_line() {
    let content = "a".repeat(MAX_ANSWER_BYTES * 3);
    let body = format!(
        "data: {{\"choices\":[{{\"delta\":{{\"content\":\"{content}\"}}}}]}}\n\ndata: [DONE]\n\n"
    );
    let (base, _server) = serve_once(http("200 OK", "text/event-stream", &body)).await;
    let client = LmStudioClient::new(config(&base)).unwrap();
    let answer = client
        .translate(&prompt::messages("system", &[], "Hello."), |_| {})
        .await
        .unwrap();
    assert_eq!(answer.len(), MAX_ANSWER_BYTES);
}

#[tokio::test]
async fn a_giant_error_body_is_read_capped_and_truncated() {
    let body = format!(r#"{{"error":{{"message":"{}"}}}}"#, "e".repeat(100_000));
    let (base, _server) =
        serve_once(http("500 Internal Server Error", "application/json", &body)).await;
    let client = LmStudioClient::new(config(&base)).unwrap();
    let error = client
        .translate(&prompt::messages("system", &[], "Hello."), |_| {})
        .await
        .unwrap_err();
    assert_eq!(error.id, id::LMSTUDIO_REQUEST);
    // "HTTP 500 …: " plus at most 300 chars of server text.
    assert!(error.detail.unwrap().chars().count() <= 340);
}

#[tokio::test]
async fn models_list_for_the_connection_test() {
    let body = r#"{"data":[{"id":"translategemma-4b"},{"id":"qwen3-4b"}]}"#;
    let (base, _server) = serve_once(http("200 OK", "application/json", body)).await;
    let client = LmStudioClient::new(config(&base)).unwrap();
    assert_eq!(
        client.list_models().await.unwrap(),
        ["translategemma-4b", "qwen3-4b"]
    );
}

#[tokio::test]
async fn nothing_listening_is_unreachable() {
    // Port 1 on loopback: nothing serves it.
    let client = LmStudioClient::new(config("http://127.0.0.1:1/v1")).unwrap();
    let error = client
        .translate(&prompt::messages("system", &[], "Hello."), |_| {})
        .await
        .unwrap_err();
    assert_eq!(error.id, id::LMSTUDIO_UNREACHABLE);
}

/// Against the operator's real LM Studio: `cargo test --lib lmstudio -- --ignored`.
/// Needs the server started in LM Studio with a model loaded.
#[tokio::test]
#[ignore = "needs a running LM Studio server"]
async fn live_probe() {
    let client = LmStudioClient::new(config(super::DEFAULT_BASE_URL)).unwrap();
    let models = client.list_models().await.unwrap();
    assert!(!models.is_empty(), "LM Studio reports no models");
    let system = prompt::system_prompt(TargetLanguage::Es, &[]);
    let answer = client
        .translate(
            &prompt::messages(&system, &[], "Good evening, and welcome."),
            |_| {},
        )
        .await
        .unwrap();
    assert!(!prompt::clean(&answer).is_empty());
}
