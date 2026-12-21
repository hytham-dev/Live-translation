//! The translation task behind one source: caption lines in from the local Whisper
//! pipeline, translated captions out through the same `Events` path every engine
//! uses.
//!
//! Inference never waits on translation. Lines cross a bounded queue; when the model
//! falls behind fast speech the oldest queued line is dropped, because a stale
//! caption is worse than a missing one. A line whose translation fails is captioned
//! in the source language rather than not at all, and the failure is reported once
//! per outage as a status the operator can act on.

use std::collections::VecDeque;
use std::sync::{Arc, Mutex};

use tauri::async_runtime::JoinHandle;
use tokio::sync::Notify;
use tokio_util::sync::CancellationToken;

use super::client::{LmStudioClient, LmStudioConfig};
use super::prompt;
use crate::errors::AppError;
use crate::realtime::Events;
use crate::sync::lock;
use crate::types::{Caption, SessionState, StatusUpdate};

/// Lines waiting for the model. At a line every few seconds of speech, four is
/// roughly fifteen seconds of backlog — past that the captions are history.
const QUEUE_CAPACITY: usize = 4;

/// One reconciled caption line from the Whisper pipeline, with the turn and timing
/// the translated caption keeps.
#[derive(Debug, Clone)]
pub struct Segment {
    pub text: String,
    pub start_ms: u64,
    pub end_ms: u64,
    pub turn: u64,
}

#[derive(Default)]
struct Queue {
    lines: Mutex<VecDeque<Segment>>,
    ready: Notify,
}

/// The pipeline's end of the translation task: cheap to clone, never blocks.
#[derive(Clone)]
pub struct Translator {
    queue: Arc<Queue>,
}

impl Translator {
    /// Queue one line. When the model is behind, the oldest queued line goes.
    pub fn submit(&self, segment: Segment) {
        let mut lines = lock(&self.queue.lines);
        if lines.len() >= QUEUE_CAPACITY {
            let dropped = lines.pop_front();
            tracing::warn!(
                dropped_turn = dropped.map(|line| line.turn),
                "LM Studio translation is behind; dropping the oldest queued caption"
            );
        }
        lines.push_back(segment);
        drop(lines);
        self.queue.ready.notify_one();
    }
}

/// Start the translation task for one source. It ends when `cancel` fires and the
/// queue has drained, so Stop still captions the last lines Whisper produced.
pub fn spawn<E: Events + Clone + 'static>(
    events: E,
    config: LmStudioConfig,
    glossary: Vec<String>,
    cancel: CancellationToken,
) -> (Translator, JoinHandle<()>) {
    let queue = Arc::new(Queue::default());
    let translator = Translator {
        queue: queue.clone(),
    };
    let handle = tauri::async_runtime::spawn(run(events, config, glossary, queue, cancel));
    (translator, handle)
}

async fn run<E: Events>(
    events: E,
    config: LmStudioConfig,
    glossary: Vec<String>,
    queue: Arc<Queue>,
    cancel: CancellationToken,
) {
    let origin = config.origin;
    let system = prompt::system_prompt(config.target, &glossary);
    let client = match LmStudioClient::new(config) {
        Ok(client) => client,
        Err(error) => {
            events.status(StatusUpdate::source(
                origin,
                SessionState::Error,
                Some(error),
            ));
            return;
        }
    };
    let mut previous: Vec<(String, String)> = Vec::new();
    let mut outage: Option<AppError> = None;
    loop {
        let segment = {
            let mut lines = lock(&queue.lines);
            lines.pop_front()
        };
        let Some(segment) = segment else {
            if cancel.is_cancelled() {
                return;
            }
            tokio::select! {
                () = cancel.cancelled() => continue,
                () = queue.ready.notified() => continue,
            }
        };
        let messages = prompt::messages(&system, &previous, &segment.text);
        let interim_events = &events;
        let interim_segment = &segment;
        let answer = client
            .translate(&messages, |so_far| {
                let text = prompt::clean(so_far);
                if !text.is_empty() {
                    interim_events.caption(Caption {
                        turn_id: interim_segment.turn,
                        text: &text,
                        source_text: &interim_segment.text,
                        final_: false,
                        origin,
                        lane: 0,
                        start_ms: interim_segment.start_ms,
                        end_ms: interim_segment.end_ms,
                        detected_language: None,
                    });
                }
            })
            .await;
        match answer {
            Ok(answer) => {
                let cleaned = prompt::clean(&answer);
                // An empty answer, or a dialogue loop echoing the source under
                // turn labels, is a model failure wearing a success: caption the
                // source line rather than a blank or the loop. Neither enters
                // the context history — replaying a looped line as an assistant
                // turn is what makes every following line loop too. Clean lines
                // still ride along; the context earns its place in pronouns and
                // names staying consistent across the cuts.
                let degenerate = prompt::is_degenerate(&answer, &segment.text);
                if degenerate {
                    tracing::warn!(
                        ?origin,
                        "LM Studio answer was a dialogue loop; captioning the source line"
                    );
                }
                let text = if cleaned.is_empty() || degenerate {
                    segment.text.clone()
                } else {
                    cleaned
                };
                if outage.take().is_some() {
                    events.status(StatusUpdate::source(origin, SessionState::Running, None));
                }
                if !degenerate {
                    previous.push((segment.text.clone(), text.clone()));
                    if previous.len() > prompt::CONTEXT_LINES {
                        previous.remove(0);
                    }
                }
                events.caption(Caption {
                    turn_id: segment.turn,
                    text: &text,
                    source_text: &segment.text,
                    final_: true,
                    origin,
                    lane: 0,
                    start_ms: segment.start_ms,
                    end_ms: segment.end_ms,
                    detected_language: None,
                });
            }
            Err(error) => {
                tracing::warn!(?origin, error = %error, "LM Studio translation failed");
                if outage.as_ref().map(|known| known.id) != Some(error.id) {
                    events.status(StatusUpdate::source(
                        origin,
                        SessionState::Reconnecting,
                        Some(error.clone()),
                    ));
                    outage = Some(error);
                }
                events.caption(Caption {
                    turn_id: segment.turn,
                    text: &segment.text,
                    source_text: &segment.text,
                    final_: true,
                    origin,
                    lane: 0,
                    start_ms: segment.start_ms,
                    end_ms: segment.end_ms,
                    detected_language: None,
                });
            }
        }
    }
}
