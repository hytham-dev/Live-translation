// Shared types between the operator window, the caption overlay, and the Rust core.
// These mirror the serde structs in `src-tauri/src/types.rs` — keep them in sync.

import type { AppError } from './errors';
import { isLocalWhisper } from './providers';
import type { Messages } from './i18n/en';
import type { Locale } from './i18n';
import type { CaptionFaceId } from './captionFont';

// Each union below is declared once, as a runtime list, and the type is derived from it.
// Persisted values are untrusted input and are checked against these lists, and
// `contract.test.ts` checks each list against the serde enum it mirrors.

/** Which audio input(s) to translate or transcribe. */
export const AUDIO_SOURCES = ['microphone', 'system', 'both'] as const;
export type AudioSource = (typeof AUDIO_SOURCES)[number];

/** A single capture source — the `origin` on captions, levels, and status updates. */
export const ORIGINS = ['microphone', 'system'] as const;
export type Origin = (typeof ORIGINS)[number];

/** BCP-47 codes we use for the two caption languages. The spoken language is auto-detected. */
import type { TargetLanguage, DemoLanguage } from './languages';
export type { TargetLanguage } from './languages';

/** Caption backend. The commercial providers each have their own API key; `ondevice`
 *  is the bundled product demonstration and local Whisper runs on this PC, and neither needs
 *  a credential. Mirrors `Provider` in types.rs.
 *
 *  `gemini` and `gemini-transcribe` are two different Google models sharing one endpoint and
 *  one key — Live Translate and Transcribe Live. They are separate ids because they serve
 *  different modes at different rates, and `providerCanTranslate` has to stay a plain
 *  function of the provider. `openai` and `openai-transcribe` are OpenAI's pair, split the
 *  same way: Realtime Translate and `gpt-live-transcribe`, on one key. `whisper` and
 *  `whisper-translate` are one local engine split the same way: subtitles, and translation into
 *  English. */
export const PROVIDERS = [
	'gemini',
	'gemini-transcribe',
	'openai',
	'openai-transcribe',
	'mistral',
	'deepl',
	'qwen',
	'ondevice',
	'whisper',
	'whisper-translate',
	'lmstudio'
] as const;
export type Provider = (typeof PROVIDERS)[number];
/** The local engine's models: Whisper's four, then Cohere Transcribe 2's two, which the Cohere
 *  helper decodes. Mirrors `whisper::models::ModelId`. */
export const WHISPER_MODELS = ['tiny', 'base', 'small', 'turbo', 'cohere-nano', 'cohere'] as const;
export type WhisperModelId = (typeof WHISPER_MODELS)[number];
/** Large v3 Turbo was trained without Whisper's translate task, and Cohere has none: only Tiny,
 *  Base and Small translate. */
export const whisperModelTranslates = (id: WhisperModelId): boolean =>
	id === 'tiny' || id === 'base' || id === 'small';
/** Whether the model is Cohere Transcribe 2's. Mirrors `ModelId::is_cohere`. */
export const isCohereModel = (id: WhisperModelId): boolean =>
	id === 'cohere-nano' || id === 'cohere';
/** The fourteen languages Cohere Transcribe 2 knows, in Whisper's codes. Mirrors
 *  `whisper::models::COHERE_LANGUAGES`. */
export const COHERE_LANGUAGES: readonly string[] = [
	'en',
	'fr',
	'de',
	'it',
	'es',
	'pt',
	'el',
	'nl',
	'pl',
	'zh',
	'ja',
	'ko',
	'vi',
	'ar'
];
/** Whether the model transcribes `language`, automatic detection (null) included: Whisper's
 *  know them all, Cohere's their fourteen. Mirrors `ModelId::knows`. */
export const whisperModelKnows = (id: WhisperModelId, language: string | null | undefined) =>
	!language || !isCohereModel(id) || COHERE_LANGUAGES.includes(language);
export interface WhisperModelInfo {
	id: WhisperModelId;
	bytes: number;
	installed: boolean;
	downloading: boolean;
	downloadedBytes: number;
	inUse: boolean;
}
export interface WhisperProgress {
	origin: Origin;
	pendingMs: number;
	finalizing: boolean;
}
/** Where a local Whisper session decodes (`whisper::Engine`), reported as each source starts
 *  and again if the graphics processor fails mid-session. */
export interface WhisperEngine {
	backend: 'cpu' | 'metal' | 'vulkan';
	/** The graphics processor, as its driver names it: with `vulkan` only. */
	device?: string;
	/** Why the graphics processor the operator left switched on is not in use: technical text
	 *  from the driver or the helper, shown as it is under the interface's own sentence. */
	gpuFailure?: string;
}
/** Whether this processor can run the Whisper engine the app was built with (`whisper/cpu.rs`).
 *  `missing` names the absent instruction-set extensions, e.g. `AVX2`. */
export interface WhisperCpuSupport {
	supported: boolean;
	missing: string[];
}

export interface OnDeviceReadiness {
	ready: boolean;
	engine: 'built-in-demo' | 'none' | string;
	/** What the core found, as a name for the catalog to word — never a finished sentence.
	 *  `check-failed` is raised here rather than in Rust, when the command itself throws. */
	state: 'ready' | 'check-failed' | string;
	canPrepare: boolean;
	/** Untranslated technical detail from a failed check, appended in parentheses the way
	 *  `describeError` appends an `AppError`'s. The core never sends prose here. */
	detail?: string;
}

/** The demo row's sentence: the catalog words whatever state the core named. A state the
 *  catalog has never heard of falls back to the checking line rather than showing an
 *  identifier — the same bargain `describeError` strikes for an unknown failure id. */
export function describeReadiness(readiness: OnDeviceReadiness | null, m: Messages): string {
	const catalog = m.preflight.demoRow;
	if (!readiness) return catalog.checking;
	const sentence =
		readiness.state === 'ready'
			? catalog.ready
			: readiness.state === 'check-failed'
				? catalog.checkFailed
				: catalog.checking;
	return readiness.detail ? `${sentence} (${readiness.detail})` : sentence;
}

/** Translate speech, or show a same-language transcription as live subtitles. */
export const OUTPUT_MODES = ['translate', 'transcribe'] as const;
export type OutputMode = (typeof OUTPUT_MODES)[number];

/** Whether the F2 direction shortcut can act right now.
 *
 *  F2 swaps the first two favourites in pin order (outside that pair, selects the first).
 *  The caller uses nextFavourite: fewer than two pins or either unsupported is a no-op.
 *  Translation is the only mode with a direction to flip, and the target language is handed
 *  to the provider once at session start — so it cannot change while a session is running,
 *  and `locked` is true for the whole of one. Genuine live switching needs provider-aware
 *  reconnection, hysteresis and in-flight-turn handling; that is issue #12, not this. */
export function canFlipDirection(mode: OutputMode, locked: boolean): boolean {
	return mode === 'translate' && !locked;
}

/** The language the audience is actually reading, when the app knows it.
 *
 *  Translation writes captions in the target language, and the built-in demonstration plays a
 *  bundled script in it — both known. The subtitle engines detect the spoken language
 *  themselves and never report what they found, so there the caption language is genuinely
 *  unknown. That is the same condition under which `setTarget` refuses to act: the app can
 *  name the caption language exactly when the operator is allowed to choose it.
 *
 *  `undefined` means unknown and callers must not substitute a guess — marking French
 *  captions up as English is worse for a screen reader than marking them up as nothing. */
export function captionLanguageOf(
	options: Pick<StartOptions, 'mode' | 'provider' | 'targetLanguage'>
): TargetLanguage | undefined {
	if (options.mode === 'translate' || options.provider === 'ondevice')
		return options.targetLanguage;
	return undefined;
}

/** A second language only means something for translation by an engine that can write one,
 *  and only when it differs from the first: this is the one place that decides, so the core,
 *  the overlay, the cost and the labels cannot disagree about whether a run has one. Local
 *  Whisper translates into English only, so a saved second language waits, unused, for the
 *  next cloud engine — as it does through subtitles. */
export function secondCaptionLanguageOf(
	options: Pick<StartOptions, 'mode' | 'provider' | 'targetLanguage' | 'secondTargetLanguage'>
): TargetLanguage | undefined {
	const second = options.secondTargetLanguage;
	return options.mode === 'translate' &&
		!isLocalWhisper(options.provider) &&
		second &&
		second !== options.targetLanguage
		? second
		: undefined;
}

/** How many caption languages a run streams per source: each is its own provider session. */
export function laneCount(
	options: Pick<StartOptions, 'mode' | 'provider' | 'targetLanguage' | 'secondTargetLanguage'>
): 1 | 2 {
	return secondCaptionLanguageOf(options) ? 2 : 1;
}

/**
 * The streams a run is billed for: every source it opens streams once per caption language.
 * Counted from the sources the run actually opens, as the meters are, so a rehearsal is one
 * System stream whatever source is saved. `tags` names the multipliers worth printing beside
 * a per-stream rate: a second source only where it is billed (not the demo's one virtual
 * source, nor local Whisper), a second language wherever it is a second stream. The pre-flight
 * checklist and the running rail both read it, so the two cannot disagree (review D2).
 */
export function streamCount(
	usesMic: boolean,
	usesSystem: boolean,
	options: Pick<StartOptions, 'mode' | 'provider' | 'targetLanguage' | 'secondTargetLanguage'>
): { sources: number; streams: number; tags: ('twoSources' | 'twoLanguages')[] } {
	const sources = (usesMic ? 1 : 0) + (usesSystem ? 1 : 0);
	const languages = laneCount(options);
	const billed = options.provider !== 'ondevice';
	return {
		sources,
		streams: sources * languages,
		tags: [
			...(billed && sources === 2 && !isLocalWhisper(options.provider)
				? (['twoSources'] as const)
				: []),
			...(billed && languages === 2 ? (['twoLanguages'] as const) : [])
		]
	};
}

// ---- Caption lanes and tracks ------------------------------------------------
// A session captions in one language, or two: lane 0 is `targetLanguage`, lane 1
// `secondTargetLanguage`. Each source's lanes are independent turn streams, so everything
// keyed per stream is keyed by track — a source in one language.

export const LANES = [0, 1] as const;
export type Lane = (typeof LANES)[number];

/** Lane 0 keeps the bare origin as its key, so a single-language session is keyed exactly as
 *  it always was. */
export type Track = Origin | `${Origin}:1`;

export function trackOf(origin: Origin, lane: Lane | undefined = 0): Track {
	return lane === 1 ? `${origin}:1` : origin;
}

export function trackOrigin(track: Track): Origin {
	return (track.endsWith(':1') ? track.slice(0, -2) : track) as Origin;
}

export function trackLane(track: Track): Lane {
	return track.endsWith(':1') ? 1 : 0;
}

/** The language a lane's captions are in, when the app knows it. */
export function laneLanguage(
	options: Pick<StartOptions, 'mode' | 'provider' | 'targetLanguage' | 'secondTargetLanguage'>,
	lane: Lane
): TargetLanguage | undefined {
	return lane === 1 ? secondCaptionLanguageOf(options) : captionLanguageOf(options);
}

/** The overlay's order: the remote speaker above the room, and within each source its first
 *  language above its second. */
export const TRACK_ORDER: readonly Track[] = ['system', 'system:1', 'microphone', 'microphone:1'];

interface ProcessIdentity {
	pid: number;
	createdAt: string;
}
export type SystemCapture =
	{ kind: 'output' } | { kind: 'application'; process: ProcessIdentity | null };
export interface CaptureApplication {
	process: ProcessIdentity;
	name: string;
}
export interface ApplicationList {
	supported: boolean;
	applications: CaptureApplication[];
}

export interface StartOptions {
	source: AudioSource;
	mode: OutputMode;
	/** Caption language (translation target). */
	targetLanguage: TargetLanguage;
	/** Realtime translation/transcription backend. */
	provider: Provider;
	whisperModel?: WhisperModelId;
	/** Run Whisper on the graphics processor where there is a usable one. Absent means on. */
	whisperGpu?: boolean;
	/** With Both sources, leave out room-microphone lines that repeat what the system audio was
	 *  captioned with (`echo.rs`). Absent means off. */
	dropMicEcho?: boolean;
	spokenLanguage?: string | null;
	/** With System default as the microphone, prefer a connected headset over the
	 *  on-board microphone. Absent means on; an explicitly chosen device always wins.
	 *  Keep in sync with `StartOptions` in types.rs. */
	preferHeadsetMic?: boolean;
	/** Input device name for the microphone; null = system default. */
	micDeviceName?: string | null;
	micDeviceId?: string | null;
	systemDeviceId?: string | null;
	systemCapture?: SystemCapture;
	/** Rehearse instead of capturing: a cloud backend plays a bundled ~20 s speech fixture spoken in
	 *  this language through the real pipeline — one System-origin stream, looping until Stop —
	 *  so captions, levels, transcript and overlay behave exactly as in a live session. `source`
	 *  and `micDeviceName` are ignored while it is set; absent means a normal live session.
	 *  Cloud engines still stream to the provider and bill normally. The built-in demo already
	 *  has its own deterministic timeline and disables this separate rehearsal control. Per-launch only: it is never written to the options store, so it can never reach
	 *  the persisted record. Keep in sync with `StartOptions` in `src-tauri/src/types.rs`. */
	rehearsal?: DemoLanguage;
	/** Caption in this language as well, from a second translation session per source (lane
	 *  1). Translation only; null or absent for one language. See `secondCaptionLanguageOf`. */
	secondTargetLanguage?: TargetLanguage | null;
	/** Names and terms the speech engine is asked to favour for the whole session. Kept
	 *  whatever the engine, so switching away and back loses nothing; only the engines in
	 *  `providerTakesGlossary` use it.
	 *  Absent or empty means none. Within the limits in `glossary.ts`, which the core checks
	 *  again at Start. */
	glossary?: string[];
	/** LM Studio engine: the OpenAI-compatible base URL. Absent means LM Studio's
	 *  own local server. Keep in sync with `StartOptions` in types.rs. */
	lmstudioBaseUrl?: string;
	/** LM Studio engine: the model id to ask for. Absent or empty means whichever
	 *  model the server has loaded. */
	lmstudioModel?: string;
}

/** Continue one source of the running session with another engine, from the fallback banner
 *  (`switch_source_engine`). `from` is the engine the banner saw end: the core switches only
 *  a source still on it. Keep in sync with `SourceSwitch` in `src-tauri/src/types.rs`. */
export interface SourceSwitch {
	origin: Origin;
	from: Provider;
	to: Provider;
	/** The Whisper model to load when the session holds none; the setup's when absent. */
	whisperModel?: WhisperModelId | null;
	/** Whether Whisper may use the graphics processor; the setup's choice when absent. */
	whisperGpu?: boolean | null;
	/** The source is still reconnecting, as the banner saw it for 30 seconds: stop that first. */
	reconnecting?: boolean;
}

/** A caption update streamed from the active translation or subtitle session. */
export interface Caption {
	/** Monotonic id for the current utterance of this origin; a new turn increments it.
	 *  Only unique per origin — always key captions by (origin, turnId). */
	turnId: number;
	/** Text shown to the audience: translated text or same-language subtitles. */
	text: string;
	/** The recognised source-language text, for the operator monitor only. */
	sourceText: string;
	/** True once the turn is complete; until then it's an interim caption. */
	final: boolean;
	/** Which source produced it, when running both streams. */
	origin: Origin;
	/** Which caption language: 0 for the target, 1 for the second one. Turn ids are per
	 *  track, so key captions by (origin, lane, turnId). Absent means 0. */
	lane?: Lane;
	/** Milliseconds from the start of the session to this turn's first caption — the same
	 *  value on every caption of the turn, so an interim and its final agree on where the
	 *  cue begins. Stamped by the core; see `src-tauri/src/timing.rs`. */
	startMs: number;
	/** Milliseconds from the start of the session to *this* caption. On a final caption,
	 *  the end of the cue. */
	endMs: number;
	/** BCP 47 language code reported by the provider for this turn (for instance `'fr'` or
	 *  `'ar'` from Gemini Transcribe), absent when unknown. */
	detectedLanguage?: string;
}

/** Incremental real billing usage reported by a cloud provider (`usage` event). */
export interface UsageUpdate {
	origin: Origin;
	lane?: Lane;
	costUsd: number;
	inputTokens?: number;
	outputTokens?: number;
	audioSeconds?: number;
}

/** RMS level for the meter, 0.0–1.0, per source. */
export interface AudioLevel {
	source: Origin;
	rms: number;
	peak: number;
	/** Something is playing into what this source captures, yet only digital silence has
	 *  arrived for a few seconds: on a Mac, a refused System Audio Recording permission. Absent
	 *  when false. */
	silenced?: boolean;
}

export const SESSION_STATES = [
	'idle',
	'connecting',
	'running',
	'reconnecting',
	'paused',
	'error'
] as const;
export type SessionState = (typeof SESSION_STATES)[number];

export interface StatusUpdate {
	/** The local engine reporting its first state, including after a source switch. */
	engine?: Provider;
	state: SessionState;
	/** Why the state changed. The core sends a structured error the interface words (see
	 *  `describeError`); plain text is accepted for messages made in the interface. */
	message?: AppError | string;
	/** Which source this update is about; absent means the whole session (e.g. stop). */
	origin?: Origin;
	/** Which caption language of that source; absent means all of them (a capture failure
	 *  ends every language it fed). */
	lane?: Lane;
}

/** Preflight level test. Deliberately not a `StatusUpdate`: a test is not a session and must
 *  never move the session state machine. `message` is present only when a device failed, and
 *  like a status it is the core's error, worded by the catalog where it is shown.
 *  Mirrors `AudioTestUpdate` in types.rs. */
export interface AudioTestUpdate {
	active: boolean;
	message?: AppError;
}

export interface AudioDevice {
	id: string;
	name: string;
	isDefault: boolean;
	/** How strongly the name reads as a headset microphone, scored in the core
	 *  (`headset_score`); 0 for outputs and non-headsets. 40 and up counts. */
	headsetScore: number;
}

/** Live overlay appearance/behaviour, pushed from the operator window to the overlay. */
export interface OverlayConfig {
	holdSeconds?: number;
	pace?: import('./reading').CaptionPace;
	fontSize: number;
	/** How wide a caption line may run, as a typographic measure in `ch`. */
	captionWidth?: number;
	cleanSpeech?: boolean;
	/** The words Hide filler words removes. Not part of the appearance — a profile or a reset
	 *  leaves it alone — but pushed with it, so a reloaded overlay is never left on a stale
	 *  list. Validated again on arrival; see `normalizeFillerWords`. */
	fillerWords?: string[];
	captionLayout?: import('./captionLayout').CaptionLayout;
	/** The caption ink and the scrim behind it. Sent as three plain values rather than as a
	 *  computed stylesheet: the overlay derives its own steps and its own gradient from them,
	 *  so the contrast readout in the operator window and the pixels on the projector are
	 *  always describing the same arithmetic. See `captionColour.ts`. */
	captionColour?: string;
	scrimColour?: string;
	scrimOpacity?: number;
	/** The typeface the captions are set in. An id rather than a CSS stack: the overlay owns
	 *  the mapping, so a stored value from an older build can never push an arbitrary
	 *  `font-family` into the window an audience is looking at. See `captionFont.ts`. */
	captionFace?: CaptionFaceId;
	/** Move mode: click-through is off and the overlay shows a drag region. */
	interactive?: boolean;
	/** The last `OverlayStateMsg.moveExits` the operator window had heard when it sent this. An
	 *  `interactive: true` sent before the overlay's own Lock reached it carries a smaller
	 *  count than the overlay has, and is stale: the overlay ignores it. */
	moveExitsSeen?: number;
	/** Interface language — the overlay's own chrome, which is the move-mode toolbar and the
	 *  origin labels. Pushed rather than read from storage: the two windows are separate
	 *  webviews, and a `storage` event does not reliably cross them. Not the caption
	 *  language: that is `captionLanguage`, and the two are deliberately independent. */
	locale?: Locale;
	/** The language of the caption text itself, so the overlay can mark it up and a screen
	 *  reader on the projected view pronounces it rather than reading French with English
	 *  phonemes. Absent while a subtitle engine is auto-detecting and nobody knows — see
	 *  `captionLanguageOf`, which is where the answer is worked out. */
	captionLanguage?: TargetLanguage;
	/** Overrides for tracks that changed engines. A null language leaves direction to the text. */
	trackLanguages?: Partial<Record<Track, TargetLanguage | null>>;
	/** The language of lane 1's captions, when the session has a second one. Unconditional
	 *  on arrival like `captionLanguage`: absent clears it. */
	secondCaptionLanguage?: TargetLanguage;
	/** Show the original speech as a smaller line under each translated caption. */
	showOriginal?: boolean;
	/** One line the overlay shows in place of the captions, for a break (`overlayNotice.ts`):
	 *  plain text, never markup, at most `NOTICE_MAX_CHARS` long, and checked again on
	 *  arrival. Unconditional like `captionLanguage`: absent or empty clears it. */
	notice?: string;
}

/** A finalized transcript line, kept for the on-screen log and disk export. */
export interface TranscriptLine {
	/** Monotonic id, unique for the app lifetime (stable list key) and the log's ordering. */
	id: number;
	text: string;
	sourceText: string;
	origin: Origin;
	/** Which caption language, when the session had two; absent means the first. */
	lane?: Lane;
	/** The caption language itself, recorded for a session in two languages so a document that
	 *  spans several runs still names each line's language correctly. */
	language?: TargetLanguage;
	/** The caption's interval, in ms since its session started. Optional because a recovery
	 *  file written before timing existed has none, and a line restored from one is still a
	 *  perfectly good caption — it just cannot be exported as a timed cue. Present or absent
	 *  together; never one without the other. */
	startMs?: number;
	endMs?: number;
}

/** A marker the operator put in the transcript: a talk starting, a speaker's name, a section
 *  break. Kept beside the caption lines rather than among them, so nothing that reads captions
 *  (the timed exports, the Zoom share, the overlay) can mistake one for speech. Its id comes from
 *  the same counter as the lines', which is what orders the two in the document. */
export interface TranscriptMarker {
	id: number;
	/** When it was added, in ms on the document's timeline, as a line's `startMs` is. */
	atMs: number;
	/** What the operator typed, cleaned (`cleanMarkerLabel`); empty for a numbered break. */
	label: string;
}

/** A recovery file as the Rust core hands it over: the raw JSON it read, plus where it sits
 *  so the operator can be told exactly which file to delete. Mirrors `StoredRecovery` in
 *  `src-tauri/src/recovery.rs`. Parsing is the front-end's job (`decodeRecovery`) — the core
 *  never interprets caption text. */
export interface StoredRecovery {
	path: string;
	contents: string;
}

/** State the overlay reports back to the operator window, so the two stay in sync when the
 *  operator acts on the overlay itself rather than on the control panel. Mirrors
 *  `OverlayState` in `src-tauri/src/overlay.rs`, which the core sends it on as. */
export interface OverlayStateMsg {
	/** False when the overlay leaves move mode ("Lock into place"). */
	interactive?: boolean;
	/** True once the caption region has been positioned on the presentation display. */
	placed?: boolean;
	/** Font size chosen from the overlay's own toolbar. */
	fontSize?: number;
	/** Whether the overlay is showing, when the core hid it without being asked: Alt+F4 on the
	 *  overlay. From the core only; the overlay cannot send it. */
	visible?: boolean;
	/** The overlay's listeners are in place; the operator answers with a whole configuration,
	 *  so an overlay that loaded after the operator's first push misses nothing. */
	ready?: boolean;
	/** How many times the overlay has left move mode by itself (Lock, Enter, Escape). Handed
	 *  back in every push as `OverlayConfig.moveExitsSeen`. */
	moveExits?: number;
	/** How the caption rows fit the window, sent when it changes while captions are drawn. */
	fit?: OverlayFit;
}

/** How the overlay's caption rows fit its window (`fitRows` in `captionLayout.ts`), so the
 *  operator window can say when they are drawn smaller than the chosen size. Mirrors
 *  `OverlayFit` in `src-tauri/src/overlay.rs`. */
export interface OverlayFit {
	/** The size the rows are drawn at, in px. */
	fontSize: number;
	/** How many rows are on screen; 0 once the session stops. */
	rows: number;
	/** Drawn smaller than the chosen size. */
	squeezed: boolean;
	/** The original speech is switched on but has no room under the translations. */
	originalHidden: boolean;
	/** False when even the smallest size has no room for a line: captions are clipped. */
	room: boolean;
}

/** The operator's answer to *Check for new versions* (issue #217): off until it is given.
 *  Mirrors `UpdateChecks` in `src-tauri/src/update.rs`. */
export const UPDATE_CHECKS = ['unanswered', 'on', 'off'] as const;
type UpdateChecks = (typeof UPDATE_CHECKS)[number];

/** Where the check for a new version stands. Mirrors `UpdateStatus` in
 *  `src-tauri/src/update.rs`. Only a copy installed from GitHub is `eligible`; for any other
 *  the rest is the default and nothing is shown. */
export interface UpdateStatus {
	eligible: boolean;
	checks: UpdateChecks;
	/** Ask whether to check: unanswered, from the second launch on. */
	ask: boolean;
	/** The last check, failed ones included, in milliseconds since the epoch. */
	lastCheckedMs: number | null;
	/** A newer version, `X.Y.Z`, unless Not now was chosen for it. */
	available: string | null;
}

/** A tray menu entry the front-end has to carry out, because it needs session or transcript
 *  state that only the renderer holds. *Open* is absent on purpose: showing a window needs
 *  nothing from here, so the core does it itself and the menu keeps working even if this
 *  window is wedged. Mirrors `TrayCommand` in `src-tauri/src/tray.rs`. */
export const TRAY_COMMANDS = [
	'toggle-overlay',
	'toggle-pause',
	'toggle-session',
	'start-session',
	'stop-session',
	'open-settings',
	'quit'
] as const;
export type TrayCommand = (typeof TRAY_COMMANDS)[number];

/** The opt-in system-wide keys: Pause / resume and Show / hide overlay, never Start or Stop.
 *  A press arrives as the `tray-command` of the same name. Mirrors `GlobalShortcut` in
 *  `src-tauri/src/hotkeys.rs`. */
export const GLOBAL_SHORTCUTS = ['toggle-pause', 'toggle-overlay', 'media-track-next'] as const;
export type GlobalShortcut = (typeof GLOBAL_SHORTCUTS)[number];

/** What `set_global_shortcuts` answers: the keys held now, and the ones the system refused
 *  when last asked for, usually because another application holds them. */
export interface GlobalShortcutStatus {
	registered: GlobalShortcut[];
	failed: GlobalShortcut[];
}

/** Where sharing captions with a Zoom meeting stands. `waiting`: Zoom says the meeting has not
 *  started; `refused`: the link has expired, been revoked or was copied incompletely;
 *  `unreachable`: no connection, a timeout or a Zoom server error, retried with each new
 *  caption. Mirrors `ZoomState` in `src-tauri/src/zoom.rs`. */
export const ZOOM_STATES = ['off', 'sharing', 'waiting', 'refused', 'unreachable'] as const;
export type ZoomState = (typeof ZOOM_STATES)[number];

/** What the core reports on `zoom-captions` after every change of state and every caption it
 *  delivered or gave up on. Never carries the caption link: the renderer is the only side that
 *  shows it, and it already has it. */
export interface ZoomStatus {
	state: ZoomState;
	/** The caption language being shared. */
	lane: Lane;
	/** The sources whose captions are shared. */
	origins: Origin[];
	/** Captions Zoom accepted since this share started. */
	sent: number;
	/** Captions given up on: the queue was full, they waited too long, or Zoom would not take
	 *  them. */
	dropped: number;
	/** The last failure's HTTP status, when Zoom answered with one. */
	httpStatus?: number;
}

/** Event names. Rust→front-end: caption/level/status/closeRequested/trayCommand/zoomCaptions.
 *  Operator→overlay: overlayConfig. Overlay→operator: overlayState, which the core sends on
 *  the overlay's behalf (`report_overlay_state`): the overlay may listen but not emit. */
export const EVT = {
	whisperProgress: 'whisper-progress',
	whisperEngine: 'whisper-engine',
	caption: 'caption',
	usage: 'usage',
	level: 'audio-level',
	status: 'status',
	audioTest: 'audio-test',
	devicesChanged: 'audio-devices-changed',
	closeRequested: 'close-requested',
	trayCommand: 'tray-command',
	overlayConfig: 'overlay-config',
	overlayState: 'overlay-state',
	textScale: 'text-scale',
	displaysChanged: 'displays-changed',
	zoomCaptions: 'zoom-captions'
} as const;
