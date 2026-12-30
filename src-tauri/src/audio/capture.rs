//! Microphone capture via cpal. Cross-platform; this is the presenter-at-the-laptop path.
//!
//! The cpal stream callback runs on its own thread and is `!Send`, so `run_microphone`
//! is designed to be invoked inside a dedicated `std::thread`: it builds the stream,
//! starts it, then parks until cancelled, keeping the stream alive for its lifetime.

use std::time::{Duration, Instant};

use anyhow::{Context, Result, anyhow};
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{FromSample, I24, Sample, SampleFormat, SizedSample, U24};
use tokio::sync::mpsc::{Sender, error::TrySendError};
use tokio_util::sync::CancellationToken;

use super::devices::{REOPEN_DELAYS, park_while_present, reopen_with_backoff};
use super::resample::{Resampler, downmix_to_mono, f32_to_pcm16_le, f64_to_f32};
use super::{AudioChunk, chunk_samples};
use crate::types::{AudioDevice, AudioLevel, Origin};

/// How often the microphone re-enumerates inputs when Windows has reported no change. A
/// device change triggers the check at once; this only covers a watcher that failed.
const MIC_PRESENCE_FALLBACK: Duration = Duration::from_secs(5);

/// Distinguish a stream that failed while running from a device that could not open.
#[derive(Debug)]
pub struct MicrophoneRuntimeError(pub cpal::Error);

impl std::fmt::Display for MicrophoneRuntimeError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "microphone stream error: {}", self.0)
    }
}

impl std::error::Error for MicrophoneRuntimeError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        Some(&self.0)
    }
}

fn handle_stream_error(
    error: cpal::Error,
    errors: &std::sync::mpsc::SyncSender<anyhow::Error>,
    cancel: &CancellationToken,
) {
    // CPAL continues delivering buffers after an xrun or denied realtime priority.
    // These are quality notifications, not a disconnected or invalid stream.
    if matches!(
        error.kind(),
        cpal::ErrorKind::Xrun | cpal::ErrorKind::RealtimeDenied
    ) {
        return;
    }
    let _ = errors.try_send(anyhow::Error::new(MicrophoneRuntimeError(error)));
    cancel.cancel();
}

/// The lowest [`headset_score`] that counts as a headset for the preference.
pub(crate) const HEADSET_THRESHOLD: u32 = 40;

/// Whether `word` appears in `name` (already lower-cased) as a word of its own, so
/// "poly" matches a Poly headset but not a Polycom speakerphone, and "focus" never
/// matches a Focusrite interface.
fn has_word(name: &str, word: &str) -> bool {
    name.match_indices(word).any(|(at, _)| {
        let before = name[..at].chars().next_back();
        let after = name[at + word.len()..].chars().next();
        before.is_none_or(|c| !c.is_alphanumeric()) && after.is_none_or(|c| !c.is_alphanumeric())
    })
}

/// How strongly a microphone's name reads as a headset, for preferring one over the
/// system default (which is so often the on-board microphone). Name heuristics only:
/// cpal exposes no form factor, and a wrong guess costs one toggle in the setup.
/// 100 says headset outright, 80 a headset brand or model line, 60 a Bluetooth or
/// DECT endpoint (a microphone arriving that way is a headset or earbuds), 40 a
/// conference speakerphone. On-board arrays, webcam and virtual microphones score 0
/// even when a headset brand makes them, as does a plain USB microphone: the
/// preference is for a headset, not for anything external.
pub(crate) fn headset_score(name: &str) -> u32 {
    let name = name.to_lowercase();
    const NOT_HEADSET: &[&str] = &[
        "focusrite",
        "webcam",
        "camera",
        "virtual",
        "voicemeeter",
        "vb-audio",
        "krisp",
        "nvidia broadcast",
        "microphone array",
        "internal microphone",
        "built-in",
        "built in",
        "realtek",
        "conexant",
        "cirrus",
        "intel smart sound",
    ];
    if NOT_HEADSET.iter().any(|marker| name.contains(marker)) {
        return 0;
    }
    const OUTRIGHT: &[&str] = &[
        "headset",
        "hands-free",
        "hands free",
        "headphone",
        "earbud",
        "airpods",
        "galaxy buds",
        "pixel buds",
    ];
    if OUTRIGHT.iter().any(|marker| name.contains(marker)) {
        return 100;
    }
    const BRANDS: &[&str] = &[
        "poly",
        "plantronics",
        "voyager",
        "jabra",
        "evolve",
        "yealink",
        "epos",
        "arctis",
        "steelseries",
        "hyperx",
        "blackshark",
        "kraken",
        "virtuoso",
        "turtle beach",
        "bose",
        "beats",
        "skullcandy",
        "logitech zone",
        "zone wireless",
        "zone vibe",
        "sony wh-",
        "sony wf-",
        "astro a10",
        "astro a20",
        "astro a30",
        "astro a40",
        "astro a50",
        "focus 2",
        "focus 410",
        "focus 415",
        "focus uc",
    ];
    if BRANDS.iter().any(|brand| has_word(&name, brand)) {
        return 80;
    }
    if has_word(&name, "bluetooth") || has_word(&name, "dect") {
        return 60;
    }
    if name.contains("speakerphone") {
        return 40;
    }
    0
}

/// Which microphone System default opens: the best-scoring headset when the
/// preference is on and one is connected, else the system default itself (or the
/// first microphone, where the host names a default it does not list). A tie goes
/// to the system default, then to list order, so the choice is stable.
fn choose_microphone(scores: &[u32], default_index: Option<usize>, prefer_headset: bool) -> usize {
    let fallback = default_index.unwrap_or(0);
    if !prefer_headset {
        return fallback;
    }
    scores
        .iter()
        .enumerate()
        .filter(|(_, score)| **score >= HEADSET_THRESHOLD)
        .max_by_key(|(index, score)| {
            (
                *score,
                Some(*index) == default_index,
                std::cmp::Reverse(*index),
            )
        })
        .map_or(fallback, |(index, _)| index)
}

/// Enumerate available input devices for the operator UI.
pub fn list_input_devices() -> Result<Vec<AudioDevice>> {
    let host = cpal::default_host();
    let default_id = host
        .default_input_device()
        .and_then(|device| device.id().ok());

    let mut out = Vec::new();
    {
        let devices = host
            .input_devices()
            .context("failed to enumerate microphones")?;
        for device in devices {
            let name = device.to_string();
            if let Ok(id) = device.id()
                && !super::hidden_input(&id)
            {
                let is_default = Some(&id) == default_id.as_ref();
                out.push(AudioDevice {
                    headset_score: headset_score(&name),
                    id: id.to_string(),
                    name,
                    is_default,
                });
            }
        }
    }
    Ok(out)
}

/// The microphone to open: the one called `name`, or the system's default. With the default comes
/// its id as the host gave it, to tell later whether it has changed. That can differ from the
/// device opened: a default the host names but does not list (ALSA's virtual `default`) is
/// replaced by the first microphone it does.
fn pick_device(
    name: Option<&str>,
    prefer_headset: bool,
) -> Result<(cpal::Device, Option<cpal::DeviceId>)> {
    let host = cpal::default_host();
    // With no input at all, macOS still names a default input device, one that cannot be
    // opened ('!obj'); its error would send the operator to the privacy settings. Say what is
    // actually wrong instead.
    let mut inputs: Vec<cpal::Device> = host
        .input_devices()
        .context("failed to enumerate input devices")?
        .filter(|device| !device.id().is_ok_and(|id| super::hidden_input(&id)))
        .collect();
    if inputs.is_empty() {
        return Err(super::CaptureLost::NoMicrophone.into());
    }
    match name {
        Some(wanted) => inputs
            .into_iter()
            .find(|device| {
                device.id().is_ok_and(|id| id.to_string() == wanted) || device.to_string() == wanted
            })
            .map(|device| (device, None))
            .ok_or_else(|| anyhow!("microphone '{}' not found", wanted)),
        None => {
            // Resolve the default input to its concrete device from `input_devices()`. On
            // Windows, cpal 0.18's `default_input_device()` returns a virtual default handle
            // backed by `ActivateAudioInterfaceAsync`, which clashes with cpal's STA COM
            // apartment (`RPC_E_CHANGED_MODE` / -2147417850) — especially when Bluetooth
            // headphones connect mid-meeting. A concrete device activates `IMMDevice` directly.
            let default_id = current_default_input_id(&host);
            let default_index = default_id.as_ref().and_then(|id| {
                inputs
                    .iter()
                    .position(|device| device.id().ok().as_ref() == Some(id))
            });
            // The headset preference applies only here, to System default: an
            // explicitly chosen microphone took the branch above and always wins.
            // Reopening after a loss comes back through here too, so a headset that
            // disappears mid-session falls back to the system default on its own.
            let scores: Vec<u32> = inputs
                .iter()
                .map(|device| headset_score(&device.to_string()))
                .collect();
            let index = choose_microphone(&scores, default_index, prefer_headset);
            if Some(index) != default_index {
                tracing::info!(
                    microphone = %inputs[index],
                    "headset preference: opening this instead of the system default"
                );
            }
            Ok((inputs.swap_remove(index), default_id))
        }
    }
}

/// The current non-hidden default input device id, if the host names one.
fn current_default_input_id(host: &cpal::Host) -> Option<cpal::DeviceId> {
    host.default_input_device()
        .and_then(|device| device.id().ok())
        .filter(|id| !super::hidden_input(id))
}

/// How one active microphone stream ended before `run_microphone` decides whether to reopen.
enum StreamEnd {
    /// The caller cancelled the session or preflight test.
    Cancelled,
    /// The operator chose System default and the OS switched to another default microphone.
    DefaultChanged,
    /// The device vanished or its stream failed mid-session (e.g. Bluetooth HFP profile switch).
    Lost(anyhow::Error),
}

struct OpenedMicrophone {
    // Field order matters: `stream` drops before `device` so WASAPI releases the audio client
    // before its device handle.
    stream: cpal::Stream,
    device: cpal::Device,
    /// The system's default as it was when this stream opened; see [`pick_device`].
    default_id: Option<cpal::DeviceId>,
    stream_cancel: CancellationToken,
    error_rx: std::sync::mpsc::Receiver<anyhow::Error>,
}

impl OpenedMicrophone {
    /// Drop the active stream and device handle before reopening, keeping only the error receiver.
    fn close(self) -> std::sync::mpsc::Receiver<anyhow::Error> {
        drop(self.stream);
        self.error_rx
    }
}

fn open_microphone(
    device_name: Option<&str>,
    prefer_headset: bool,
    target_rate: u32,
    level_tx: Sender<AudioLevel>,
    chunk_tx: super::sink::AudioSink,
    cancel: &CancellationToken,
) -> Result<OpenedMicrophone> {
    let (device, default_id) = pick_device(device_name, prefer_headset)?;
    let config = device
        .default_input_config()
        .context("failed to read default input config")?;

    // Per-stream state captured by the callback.
    let state = CaptureState::new(
        Origin::Microphone,
        config.sample_rate(),
        target_rate,
        level_tx,
        chunk_tx,
    );

    // Child token so a mid-stream device error cancels only this stream (allowing recovery
    // below) rather than cancelling the whole session source.
    let stream_cancel = cancel.child_token();
    let callback_cancel = stream_cancel.clone();
    let (error_tx, error_rx) = std::sync::mpsc::sync_channel(1);
    let err_fn = move |e: cpal::Error| {
        // The owner decides whether this is a session or a preflight failure. Never
        // emit UI events from a device callback, and never block the callback on reporting.
        handle_stream_error(e, &error_tx, &callback_cancel);
    };

    let stream = open_stream(&device, config, state, err_fn)?;
    stream.play().context("failed to start microphone stream")?;
    Ok(OpenedMicrophone {
        device,
        default_id,
        stream,
        stream_cancel,
        error_rx,
    })
}

/// Capture from the microphone until `cancel` fires. Blocks the calling thread.
///
/// Startup and runtime failures return to the owner. Once a stream has opened, a mid-session
/// default-device switch (when using the system default) or a transient device reset (such as
/// connecting Bluetooth headphones) rebinds in place without interrupting the session or the
/// other audio source.
#[expect(
    clippy::needless_pass_by_value,
    reason = "capture entry point owns the session senders so dropping them closes the stream"
)]
pub fn run_microphone(
    device_name: Option<&str>,
    prefer_headset: bool,
    target_rate: u32,
    level_tx: Sender<AudioLevel>,
    chunk_tx: super::sink::AudioSink,
    cancel: &CancellationToken,
) -> Result<()> {
    let follow_default = device_name.is_none();
    let mut active = open_microphone(
        device_name,
        prefer_headset,
        target_rate,
        level_tx.clone(),
        chunk_tx.clone(),
        cancel,
    )?;

    loop {
        let followed = follow_default.then_some(active.default_id.as_ref());
        let wait_result = wait_while_present(&active.device, followed, &active.stream_cancel);
        // Drop the old stream and device handle before reopening so the driver releases them cleanly.
        let error_rx = active.close();

        let end = match error_rx.try_recv() {
            Ok(error) => StreamEnd::Lost(error),
            Err(_) if cancel.is_cancelled() => StreamEnd::Cancelled,
            Err(_) => match wait_result {
                Ok(WaitOutcome::Stopped) => StreamEnd::Cancelled,
                Ok(WaitOutcome::DefaultChanged) => StreamEnd::DefaultChanged,
                Err(error) => StreamEnd::Lost(error),
            },
        };

        let first_error = match end {
            StreamEnd::Cancelled => {
                tracing::info!("microphone capture stopped");
                return Ok(());
            }
            StreamEnd::DefaultChanged => {
                tracing::info!("default microphone changed; rebinding capture");
                match open_microphone(
                    device_name,
                    prefer_headset,
                    target_rate,
                    level_tx.clone(),
                    chunk_tx.clone(),
                    cancel,
                ) {
                    Ok(reopened) => {
                        active = reopened;
                        continue;
                    }
                    Err(error) => {
                        tracing::warn!(
                            "immediate rebind to new default microphone failed ({error:#}); retrying"
                        );
                        error
                    }
                }
            }
            StreamEnd::Lost(error) => {
                tracing::warn!("microphone stream interrupted ({error:#}); attempting recovery");
                error
            }
        };

        match reopen_with_backoff(cancel, REOPEN_DELAYS, || {
            open_microphone(
                device_name,
                prefer_headset,
                target_rate,
                level_tx.clone(),
                chunk_tx.clone(),
                cancel,
            )
        }) {
            Ok(Some(reopened)) => {
                tracing::info!("microphone capture recovered");
                active = reopened;
            }
            Ok(None) => {
                tracing::info!("microphone capture stopped during recovery");
                return Ok(());
            }
            Err(reopen_error) => {
                // If every microphone is gone, report that directly; otherwise keep a
                // runtime error type so the UI shows the stream sentence rather than blaming
                // Windows microphone privacy settings.
                if reopen_error.chain().any(|e| e.is::<super::CaptureLost>()) {
                    return Err(reopen_error);
                }
                if first_error
                    .chain()
                    .any(|e| e.is::<MicrophoneRuntimeError>())
                {
                    return Err(first_error);
                }
                return Err(anyhow::Error::new(MicrophoneRuntimeError(
                    cpal::Error::with_message(
                        cpal::ErrorKind::DeviceNotAvailable,
                        format!("{reopen_error:#}"),
                    ),
                )));
            }
        }
    }
}

/// Open `device` in its default format, feeding every buffer it delivers to `state`. Also the
/// Linux system-audio source's, which records an output's monitor as an input.
pub(super) fn open_stream(
    device: &cpal::Device,
    config: cpal::SupportedStreamConfig,
    mut state: CaptureState,
    err_fn: impl FnMut(cpal::Error) + Send + 'static,
) -> Result<cpal::Stream> {
    let sample_format = config.sample_format();
    let channels = usize::from(config.channels());
    tracing::info!(
        rate = config.sample_rate(),
        channels,
        ?sample_format,
        "starting {} capture",
        state.origin_name()
    );
    let config = buffered(device, config.into());

    match sample_format {
        // Already the pipeline's format: no conversion, so no copy through the scratch buffer.
        SampleFormat::F32 => device.build_input_stream(
            config,
            move |data: &[f32], _| state.push_samples(data, channels),
            err_fn,
            None,
        ),
        SampleFormat::I8 => build::<i8>(device, config, state, err_fn),
        SampleFormat::I16 => build::<i16>(device, config, state, err_fn),
        // What cpal reports for a 24-bit WASAPI microphone. cpal shifts each sample down out
        // of its 32-bit container before the callback sees it.
        SampleFormat::I24 => build::<I24>(device, config, state, err_fn),
        SampleFormat::I32 => build::<i32>(device, config, state, err_fn),
        SampleFormat::I64 => build::<i64>(device, config, state, err_fn),
        SampleFormat::U8 => build::<u8>(device, config, state, err_fn),
        SampleFormat::U16 => build::<u16>(device, config, state, err_fn),
        SampleFormat::U24 => build::<U24>(device, config, state, err_fn),
        SampleFormat::U32 => build::<u32>(device, config, state, err_fn),
        SampleFormat::U64 => build::<u64>(device, config, state, err_fn),
        SampleFormat::F64 => build::<f64>(device, config, state, err_fn),
        // DSD is a 1-bit bitstream, not PCM, and the enum is non-exhaustive.
        other => return Err(anyhow!("unsupported sample format: {other:?}")),
    }
    .context("failed to build input stream")
}

/// The configuration to open `device` with: its default, except on Linux's PulseAudio host,
/// which is asked for 20 ms fragments (`pulse_fragment`).
fn buffered(device: &cpal::Device, config: cpal::StreamConfig) -> cpal::StreamConfig {
    #[cfg(target_os = "linux")]
    if device
        .id()
        .is_ok_and(|id| id.host() == cpal::HostId::PulseAudio)
    {
        return cpal::StreamConfig {
            buffer_size: cpal::BufferSize::Fixed(pulse_fragment(config.sample_rate)),
            ..config
        };
    }
    #[cfg(not(target_os = "linux"))]
    let _ = device;
    config
}

/// Linux: the frames PulseAudio is asked to deliver at a time, 20 ms of them. Left to its
/// default, a record stream's fragment is the server's whole buffer, about two seconds, so
/// speech reached the provider seconds late and in bursts.
#[cfg(target_os = "linux")]
fn pulse_fragment(rate: u32) -> u32 {
    (rate / 50).max(1)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum WaitOutcome {
    Stopped,
    DefaultChanged,
}

/// Sentinel error used internally to wake `park_while_present` when the system default input
/// changed and the caller wants to follow it.
#[derive(Debug)]
struct DefaultInputChanged;

impl std::fmt::Display for DefaultInputChanged {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("default microphone changed")
    }
}

impl std::error::Error for DefaultInputChanged {}

/// Whether the system now names another default than the one a stream was opened with. Compared
/// with that, not with the device opened: where the two differ (see [`pick_device`]), the
/// microphone was reopened every few seconds, for ever. No default named is no change.
fn default_changed<Id: PartialEq>(opened_with: Option<&Id>, now: Option<&Id>) -> bool {
    now.is_some() && now != opened_with
}

/// Park while the caller's stream runs, until `cancel` fires, `device` disappears, or (when
/// following the default, from `followed`) the operating system switches to another one.
fn wait_while_present(
    device: &cpal::Device,
    followed: Option<Option<&cpal::DeviceId>>,
    cancel: &CancellationToken,
) -> Result<WaitOutcome> {
    let pinned_id = device
        .id()
        .context("failed to identify active microphone")?;
    let result = park_while_present(cancel, MIC_PRESENCE_FALLBACK, || {
        let host = cpal::default_host();
        if let Some(opened_with) = followed
            && default_changed(opened_with, current_default_input_id(&host).as_ref())
        {
            return Err(anyhow::Error::new(DefaultInputChanged));
        }
        let available = host
            .input_devices()
            .context("failed to check microphone availability")?
            .any(|device| device.id().is_ok_and(|id| id == pinned_id));
        if available {
            Ok(())
        } else {
            Err(microphone_vanished())
        }
    });
    match result {
        Ok(()) => Ok(WaitOutcome::Stopped),
        Err(error) if error.is::<DefaultInputChanged>() => Ok(WaitOutcome::DefaultChanged),
        Err(error) => Err(error),
    }
}

/// What the presence check raises when the microphone it pinned has gone. The stream was
/// already running, so this is a runtime failure, typed like the one cpal's error callback
/// reports for the same unplug: whichever notices first, the operator reads the stream
/// sentence, never the start-failure one that points at the privacy settings.
pub(crate) fn microphone_vanished() -> anyhow::Error {
    anyhow::Error::new(MicrophoneRuntimeError(cpal::Error::with_message(
        cpal::ErrorKind::DeviceNotAvailable,
        "selected microphone disconnected or disabled",
    )))
}

/// Open an input stream whose samples need converting to f32. cpal fixes the sample type of
/// the callback's slice at compile time, so each device format needs its own instantiation;
/// the conversion itself is `dasp_sample`'s, which cpal re-exports.
fn build<T>(
    device: &cpal::Device,
    config: cpal::StreamConfig,
    mut state: CaptureState,
    on_error: impl FnMut(cpal::Error) + Send + 'static,
) -> Result<cpal::Stream, cpal::Error>
where
    T: SizedSample,
    f32: FromSample<T>,
{
    let channels = usize::from(config.channels);
    device.build_input_stream(
        config,
        move |data: &[T], _| state.push_converted(data, channels),
        on_error,
        None,
    )
}

/// Mutable state shared into a cpal callback: resampling, chunk accumulation, level metering.
/// Scratch buffers are retained across callbacks; each completed PCM chunk owns the one
/// small allocation transferred to the async WebSocket pipeline.
pub struct CaptureState {
    origin: Origin,
    level_tx: Sender<AudioLevel>,
    chunk_tx: super::sink::AudioSink,
    resampler: Resampler,
    // Samples in one ~100 ms chunk at the target rate.
    chunk_len: usize,
    conv_buf: Vec<f32>,
    mono_buf: Vec<f32>,
    // Accumulates resampled samples until we have a full ~100 ms chunk. The resampler
    // appends straight into it.
    pending: Vec<f32>,
    pending_start: usize,
    last_level: Instant,
    peak_accum: f32,
    sq_sum: f64,
    sq_count: usize,
}

impl CaptureState {
    pub fn new(
        origin: Origin,
        in_rate: u32,
        target_rate: u32,
        level_tx: Sender<AudioLevel>,
        chunk_tx: super::sink::AudioSink,
    ) -> Self {
        let chunk_len = chunk_samples(target_rate);
        Self {
            origin,
            level_tx,
            chunk_tx,
            resampler: Resampler::new(in_rate, target_rate),
            chunk_len,
            conv_buf: Vec::with_capacity(4096),
            mono_buf: Vec::with_capacity(4096),
            pending: Vec::with_capacity(chunk_len * 2),
            pending_start: 0,
            last_level: Instant::now(),
            peak_accum: 0.0,
            sq_sum: 0.0,
            sq_count: 0,
        }
    }

    /// What the log calls this capture.
    fn origin_name(&self) -> &'static str {
        match self.origin {
            Origin::Microphone => "microphone",
            Origin::System => "system audio",
        }
    }

    /// Feed interleaved samples in a device format other than f32, without allocating: they
    /// are converted into a reused scratch buffer, the format's full scale becoming [-1, 1].
    pub fn push_converted<T>(&mut self, samples: &[T], channels: usize)
    where
        T: Sample,
        f32: FromSample<T>,
    {
        let mut conv = std::mem::take(&mut self.conv_buf);
        conv.clear();
        conv.extend(samples.iter().map(|&s| f32::from_sample(s)));
        self.push_samples(&conv, channels);
        self.conv_buf = conv;
    }

    /// Feed interleaved f32 samples at the device rate.
    pub fn push_samples(&mut self, interleaved: &[f32], channels: usize) {
        self.mono_buf.clear();
        downmix_to_mono(interleaved, channels, &mut self.mono_buf);

        // Accumulate level stats over the mono signal (pre-resample is fine).
        for &s in &self.mono_buf {
            let a = s.abs();
            if a > self.peak_accum {
                self.peak_accum = a;
            }
            self.sq_sum += f64::from(s) * f64::from(s);
            self.sq_count += 1;
        }
        self.maybe_emit_level();

        // Preflight intentionally has no receiver. Also covers a provider that has
        // ended: continue metering until cancellation without retaining audio samples.
        if self.chunk_tx.is_closed() {
            self.pending.clear();
            self.pending_start = 0;
            return;
        }

        self.resampler.process(&self.mono_buf, &mut self.pending);

        while self.pending.len() - self.pending_start >= self.chunk_len {
            let mut pcm = Vec::with_capacity(self.chunk_len * 2);
            let end = self.pending_start + self.chunk_len;
            f32_to_pcm16_le(&self.pending[self.pending_start..end], &mut pcm);
            self.pending_start = end;
            // Never block the real-time callback. Cloud queues favor current speech;
            // the local sink stops visibly if its independent writer queue overflows.
            if let Err(error) = self.chunk_tx.try_send(AudioChunk { pcm_le: pcm })
                && matches!(error, TrySendError::Closed(_))
            {
                self.pending_start = self.pending.len();
                break;
            }
        }

        // Compact occasionally instead of shifting the whole pending buffer every 100 ms.
        if self.pending_start >= self.chunk_len * 8
            || self.pending_start.saturating_mul(2) >= self.pending.len()
        {
            self.pending.copy_within(self.pending_start.., 0);
            self.pending
                .truncate(self.pending.len() - self.pending_start);
            self.pending_start = 0;
        }
    }

    fn maybe_emit_level(&mut self) {
        if self.last_level.elapsed() < Duration::from_millis(50) || self.sq_count == 0 {
            return;
        }
        let rms = f64_to_f32((self.sq_sum / self.sq_count as f64).sqrt());
        // Sent through a channel: the webview IPC hop happens on the emitter task, not here
        // on the real-time audio thread.
        let _ = self.level_tx.try_send(AudioLevel {
            source: self.origin,
            rms,
            peak: self.peak_accum,
            silenced: false,
        });
        self.last_level = Instant::now();
        self.peak_accum = 0.0;
        self.sq_sum = 0.0;
        self.sq_count = 0;
    }
}

impl Drop for CaptureState {
    fn drop(&mut self) {
        if self.chunk_tx.local_spool().is_some() && self.pending_start < self.pending.len() {
            let mut pcm = Vec::new();
            f32_to_pcm16_le(&self.pending[self.pending_start..], &mut pcm);
            let _ = self.chunk_tx.try_send(AudioChunk { pcm_le: pcm });
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// #372: a default the host names but does not list is compared with itself, not with the
    /// microphone opened in its place, so it is not a change on every look.
    #[test]
    fn only_another_default_counts_as_a_change() {
        assert!(!default_changed(Some(&"default"), Some(&"default")));
        assert!(default_changed(Some(&"default"), Some(&"headset")));
        // None when the stream opened, one now: the operator asked for the default.
        assert!(default_changed(None, Some(&"headset")));
        // None now: the device's own presence says whether the stream can go on.
        assert!(!default_changed(Some(&"headset"), None));
        assert!(!default_changed::<&str>(None, None));
    }

    #[test]
    fn quality_notifications_keep_capture_alive_but_device_failures_stop_it() {
        let cancel = CancellationToken::new();
        let (sender, receiver) = std::sync::mpsc::sync_channel(1);
        for kind in [cpal::ErrorKind::Xrun, cpal::ErrorKind::RealtimeDenied] {
            for _ in 0..100 {
                handle_stream_error(cpal::Error::new(kind), &sender, &cancel);
            }
        }
        assert!(!cancel.is_cancelled());
        assert!(receiver.try_recv().is_err());
        handle_stream_error(
            cpal::Error::new(cpal::ErrorKind::DeviceNotAvailable),
            &sender,
            &cancel,
        );
        assert!(cancel.is_cancelled());
        // A second failure must never block the audio callback on the full channel.
        handle_stream_error(
            cpal::Error::new(cpal::ErrorKind::StreamInvalidated),
            &sender,
            &cancel,
        );
        assert_eq!(
            receiver
                .try_recv()
                .unwrap()
                .downcast_ref::<MicrophoneRuntimeError>()
                .unwrap()
                .0
                .kind(),
            cpal::ErrorKind::DeviceNotAvailable
        );
    }
    use tokio::sync::mpsc::channel;

    #[test]
    fn sustained_preflight_meters_without_accumulating_audio() {
        let (levels, mut level_rx) = channel(8);
        let (audio, audio_rx) = channel(5);
        drop(audio_rx);
        let mut state = CaptureState::new(Origin::Microphone, 48_000, 16_000, levels, audio.into());
        let samples = vec![0.25; 480];
        for _ in 0..10_000 {
            state.last_level = Instant::now() - Duration::from_millis(100);
            state.push_samples(&samples, 1);
            assert_eq!(level_rx.try_recv().unwrap().rms, 0.25);
            assert!(state.pending.is_empty());
        }
    }

    #[test]
    fn receiver_closing_mid_stream_discards_partial_audio() {
        let (levels, _) = channel(8);
        let (audio, audio_rx) = channel(5);
        let mut state = CaptureState::new(Origin::Microphone, 16_000, 16_000, levels, audio.into());
        state.push_samples(&[0.5; 160], 1);
        assert!(!state.pending.is_empty());
        drop(audio_rx);
        for _ in 0..100 {
            state.push_samples(&[0.5; 1600], 1);
            assert!(state.pending.is_empty());
            assert_eq!(state.pending_start, 0);
        }
    }

    /// A state whose meter and audio receivers are gone: these tests only read `mono_buf`.
    fn detached_state() -> CaptureState {
        let (levels, _) = channel(1);
        let (audio, _) = channel(1);
        CaptureState::new(Origin::Microphone, 16_000, 16_000, levels, audio.into())
    }

    /// The mono signal the stream callback produces from samples in a converted format.
    fn mono_of<T>(interleaved: &[T], channels: usize) -> Vec<f32>
    where
        T: Sample,
        f32: FromSample<T>,
    {
        let mut state = detached_state();
        state.push_converted(interleaved, channels);
        std::mem::take(&mut state.mono_buf)
    }

    /// Stereo frames at negative full scale, positive full scale and the midpoint, then the
    /// two extremes in opposite channels, which downmix to (almost) silence.
    fn extremes<T: Sample>(min: T, max: T) -> [T; 8] {
        let mid = T::EQUILIBRIUM;
        [min, min, max, max, mid, mid, min, max]
    }

    #[test]
    fn signed_24_bit_samples_convert_and_downmix() {
        let min = I24::new(-(1 << 23)).unwrap();
        let max = I24::new((1 << 23) - 1).unwrap();
        assert_eq!(
            mono_of(&extremes(min, max), 2),
            [-1.0, 1.0 - 2f32.powi(-23), 0.0, -(2f32.powi(-24))]
        );
    }

    #[test]
    fn signed_16_bit_samples_convert_and_downmix() {
        assert_eq!(
            mono_of(&extremes(i16::MIN, i16::MAX), 2),
            [-1.0, 1.0 - 2f32.powi(-15), 0.0, -(2f32.powi(-16))]
        );
    }

    #[test]
    fn unsigned_8_bit_samples_convert_around_their_offset_midpoint_and_downmix() {
        assert_eq!(u8::EQUILIBRIUM, 128);
        assert_eq!(
            mono_of(&extremes(u8::MIN, u8::MAX), 2),
            [-1.0, 1.0 - 2f32.powi(-7), 0.0, -(2f32.powi(-8))]
        );
    }

    #[test]
    fn f32_samples_pass_through_unconverted_and_downmix() {
        let mut state = detached_state();
        state.push_samples(&extremes(-1.0, 1.0), 2);
        assert_eq!(state.mono_buf, [-1.0, 1.0, 0.0, 0.0]);
    }

    #[test]
    fn every_other_accepted_format_spans_full_scale() {
        fn spans<T>(min: T, max: T)
        where
            T: Sample + std::fmt::Debug,
            f32: FromSample<T>,
        {
            let mono = mono_of(&[min, T::EQUILIBRIUM, max], 1);
            assert_eq!(mono[..2], [-1.0, 0.0], "{min:?}");
            // 8-bit is the coarsest format: one step below full scale is 127/128.
            assert!((1.0 - 2f32.powi(-7)..=1.0).contains(&mono[2]), "{max:?}");
        }
        spans(i8::MIN, i8::MAX);
        spans(i32::MIN, i32::MAX);
        spans(i64::MIN, i64::MAX);
        spans(u16::MIN, u16::MAX);
        spans(U24::new(0).unwrap(), U24::new((1 << 24) - 1).unwrap());
        spans(u32::MIN, u32::MAX);
        spans(u64::MIN, u64::MAX);
        spans(-1.0_f64, 1.0_f64);
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn pulseaudio_delivers_20_ms_at_a_time() {
        assert_eq!(pulse_fragment(48_000), 960);
        assert_eq!(pulse_fragment(44_100), 882);
        assert_eq!(pulse_fragment(16_000), 320);
        assert_eq!(pulse_fragment(1), 1);
    }

    #[test]
    fn headset_names_score_and_lookalikes_do_not() {
        for name in [
            "Headset (Poly Voyager Legend 50 Hands-Free AG Audio)",
            "Microphone (Poly Focus 415)",
            "Plantronics BT600",
            "Jabra Evolve2 65",
            "Logitech Zone Wireless",
            "AirPods Pro",
            "Bluetooth Microphone",
            "Poly Sync 20 Speakerphone",
        ] {
            assert!(headset_score(name) >= HEADSET_THRESHOLD, "{name}");
        }
        for name in [
            "Microphone Array (Realtek(R) Audio)",
            "Internal Microphone (Cirrus Logic)",
            "Focusrite USB Audio",
            "Logitech HD Webcam C920",
            "Shure MV7",
            "Polycom Studio",
            "Voicemeeter Output",
            "USB Microphone",
        ] {
            assert_eq!(headset_score(name), 0, "{name}");
        }
        assert!(headset_score("Headset (Poly Voyager)") > headset_score("Bluetooth Microphone"));
    }

    #[test]
    fn system_default_prefers_a_headset_only_when_asked() {
        // On-board default, then a headset: the headset wins only with the preference.
        assert_eq!(choose_microphone(&[0, 80], Some(0), true), 1);
        assert_eq!(choose_microphone(&[0, 80], Some(0), false), 0);
        // No headset connected: the system default, preference or not.
        assert_eq!(choose_microphone(&[0, 0], Some(1), true), 1);
        // The default is already the headset: a second, weaker one does not take over.
        assert_eq!(choose_microphone(&[60, 80], Some(1), true), 1);
        // A stronger headset beats a weaker default headset; ties keep list order.
        assert_eq!(choose_microphone(&[100, 60], Some(1), true), 0);
        assert_eq!(choose_microphone(&[80, 80], Some(0), true), 0);
        assert_eq!(choose_microphone(&[80, 80], None, true), 0);
        // A default the host names but does not list falls back to the first device.
        assert_eq!(choose_microphone(&[0, 0], None, true), 0);
    }

    #[test]
    fn downmix_averages_every_channel_of_a_frame() {
        let quad = [i16::MIN, 0, 0, 0, i16::MAX, i16::MAX, i16::MAX, i16::MAX];
        assert_eq!(mono_of(&quad, 4), [-0.25, 1.0 - 2f32.powi(-15)]);
    }

    /// Regression test for cpal 0.18's `RPC_E_CHANGED_MODE` (-2147417850) on Windows: resolving
    /// the default input to its concrete `IMMDevice` lets `default_input_config()` succeed even
    /// when the thread is already initialized in COM STA.
    #[cfg(windows)]
    #[test]
    fn default_microphone_config_never_fails_with_rpc_e_changed_mode_on_sta_thread() {
        std::thread::spawn(|| {
            let _ = wasapi::initialize_sta();
            match pick_device(None, false) {
                Ok((device, _)) => {
                    if let Err(err) = device.default_input_config() {
                        let msg = err.to_string();
                        assert!(
                            !msg.contains("-2147417850") && !msg.contains("0x80010106"),
                            "concrete default input hit RPC_E_CHANGED_MODE: {msg}"
                        );
                    }
                }
                // Headless CI runners may have no microphone attached.
                Err(err) if err.is::<crate::audio::CaptureLost>() => {}
                Err(err) => panic!("unexpected pick_device error: {err:#}"),
            }
            // SAFETY: balances `initialize_sta` if it succeeded; no COM objects outlive this.
            unsafe { wasapi::deinitialize() };
        })
        .join()
        .unwrap();
    }
}
