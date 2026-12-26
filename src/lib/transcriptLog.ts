// The caption-to-transcript pipeline: the turn on screen for each track, the finalized log
// those turns are committed to, its history record, and whether the log has reached disk.

import { derived, get, writable } from 'svelte/store';
import { cleanMarkerLabel, isDirty, newestDocumentId, NOTHING_SAVED } from './document';
import { captionLog } from './captionLog';
import { sessionHistory } from './history';
import { options } from './preferences';
import { noteActivity } from './sourceActivity';
import { providerDetectsLanguage } from './providers';
import { laneCount, laneLanguage, trackLane, trackOf } from './types';
import type {
	Caption,
	Provider,
	StartOptions,
	TargetLanguage,
	Track,
	TranscriptLine,
	TranscriptMarker
} from './types';

// ---- Captions & transcript --------------------------------------------------

// The turn currently on screen for each track, so the operator can show both speakers — and
// both languages — at once. Key insertion order is kept in least-recently-updated order,
// which is the order the stage renders the blocks in — newest at the bottom.
export const currentCaptions = writable<Partial<Record<Track, Caption>>>({});

/** The engine a track was continued with after its own ended (#248), for the tracks that
 *  were; the others run the setup's engine. Cleared when a run begins. */
export const trackEngines = writable<Partial<Record<Track, Provider>>>({});

/** Latest spoken language reported by the provider per track (e.g. Gemini Transcribe's
 *  `languageCode`), cleared when a new run begins or the transcript is cleared. */
export const detectedLanguages = writable<Partial<Record<Track, string>>>({});

/** The caption language of `track`, when the app knows it: the setup's for the lane, unless
 *  the track was continued by an engine that detects the spoken language, whose lines are in
 *  whatever language was spoken. */
export function trackLanguage(
	setup: Pick<StartOptions, 'mode' | 'provider' | 'targetLanguage' | 'secondTargetLanguage'>,
	track: Track,
	engines: Partial<Record<Track, Provider>> = get(trackEngines)
): TargetLanguage | undefined {
	const engine = engines[track];
	if (engine && providerDetectsLanguage(engine)) return undefined;
	return laneLanguage(setup, trackLane(track));
}

// The transcript log, most recent finalized line first.
//
// Deliberately unbounded. It used to be capped at 1,000 lines, which silently dropped the
// beginning of any long event — exactly the sessions worth keeping (issue #25). A finalized
// line is a sentence or two of text, so even a day-long session is a few megabytes; the
// operator is warned to save well before then (`TRANSCRIPT_WARN_LINES`) rather than losing
// anything behind their back.
export const transcript = writable<TranscriptLine[]>([]);

/** The operator's markers in the log (a talk starting, a speaker's name), newest first. Apart
 *  from the lines, so nothing that reads captions can take one for speech; their ids come from
 *  the lines' counter, which puts each where it was added. */
export const markers = writable<TranscriptMarker[]>([]);

// ---- Saved / unsaved document state -----------------------------------------

/** Highest line id written to disk, so a second save with nothing new stays saved. */
const savedLineId = writable<number>(NOTHING_SAVED);

/** Path of the last successful save, shown next to the saved badge. */
export const savedPath = writable<string>('');

/** True while the log holds finalized text that has not reached disk. */
export const transcriptDirty = derived(
	[transcript, markers, savedLineId],
	([lines, marks, saved]) => isDirty(lines, saved, marks)
);

/** Record a successful write: everything logged up to now — the lines, and the markers that
 *  were written with them — is on disk at `path`. */
export function markTranscriptSaved(
	lines: TranscriptLine[],
	path: string,
	marks: readonly TranscriptMarker[] = get(markers)
) {
	savedLineId.set(newestDocumentId(lines, marks));
	savedPath.set(path);
}

// Track the in-flight turn *per track* so a transcript line is logged even when a stream
// never emits an explicit turn-complete, and so mic and system turns — and a source's two
// languages — whose ids are independent counters never clobber each other.
const pending: Partial<Record<Track, Caption>> = {};

let nextLineId = 1;
let transcriptTimeOffset = 0;

/** A caption as the log line it becomes, on the document's timeline. `setup` is the current
 *  options, read once by the caller rather than once per field. */
function toLine(c: Caption, id: number, setup: StartOptions): TranscriptLine {
	return {
		id,
		text: c.text.trim(),
		sourceText: c.sourceText.trim(),
		origin: c.origin,
		...(c.lane ? { lane: c.lane } : {}),
		// With two caption languages, each line says which it is in; see `TranscriptLine`.
		...(laneCount(setup) === 2 ? { language: laneLanguage(setup, c.lane ?? 0) } : {}),
		// The committed caption's own interval: the turn's start, and the moment this text
		// was the last thing the provider had to say about it.
		startMs: c.startMs === undefined ? undefined : c.startMs + transcriptTimeOffset,
		endMs: c.endMs === undefined ? undefined : c.endMs + transcriptTimeOffset
	};
}

/**
 * The caption language each line was written in, for the operator window's `lang` and `dir`
 * (review U12). `TranscriptLine.language` is recorded only for a run in two languages, where
 * documents name it; a run in one language is noted here instead, so its documents stay as
 * they were. Nothing is noted while a subtitle engine detects the spoken language, nor for a
 * line restored from a recovery file: those are in a language this window does not know.
 */
const lineLanguages = new Map<number, string>();

/** The caption language of a logged line or paragraph (by the id of its first line), or
 *  undefined when it is not known. */
export function loggedLanguage(line: { id: number; language?: TargetLanguage }) {
	return line.language ?? lineLanguages.get(line.id);
}

function commit(c: Caption) {
	if (!c.text.trim()) return;
	const setup = get(options);
	const line = toLine(c, nextLineId++, setup);
	const language = trackLanguage(setup, trackOf(c.origin, c.lane)) ?? c.detectedLanguage;
	if (language) lineLanguages.set(line.id, language);
	transcript.update((list) => [line, ...list]);
	sessionHistory.append({ ...line, startMs: c.startMs, endMs: c.endMs });
	captionLog.append({ ...line, startMs: c.startMs, endMs: c.endMs });
}

function inFlight(captions: Partial<Record<Track, Caption>>): Caption[] {
	return Object.values(captions).filter((c): c is Caption => !!c && !c.final && !!c.text.trim());
}

/**
 * The turns still being spoken, as the lines they will become, oldest first — so the
 * transcript reader and its Copy can include them. In continuous speech a turn can stream
 * for minutes before it is final, and all of that would otherwise be missing from the log.
 * The ids follow the log's, so ordering by id puts them after every finalized line; it reads
 * the log too, so a commit that takes the next id also moves these past it.
 *
 * Rebuilt with every caption delta while something is subscribed, so only the reader, which
 * draws these lines, subscribes; Copy reads it once with `get()` when pressed (review E4).
 */
export const inFlightLines = derived([currentCaptions, transcript, markers], ([captions]) => {
	const setup = get(options);
	return inFlight(captions).map((c, i) => toLine(c, nextLineId + i, setup));
});

/** Whether any turn is still being spoken: a boolean, so it notifies only when that changes,
 *  not with every delta. Copy's enabled state needs no more than this. */
export const hasInFlightLines = derived(
	currentCaptions,
	(captions) => inFlight(captions).length > 0
);

/** A final caption with no text ends its turn with nothing to keep: the core withdraws a
 *  room-microphone line this way when it repeats the system audio (`echo.rs`). */
function isWithdrawal(c: Caption): boolean {
	return c.final && !c.text.trim();
}

export function pushCaption(c: Caption) {
	const track = trackOf(c.origin, c.lane);
	const withdrawn = isWithdrawal(c);
	if (!withdrawn) noteActivity(c.origin, 'caption');
	if (!withdrawn && c.detectedLanguage) {
		const detected = c.detectedLanguage;
		detectedLanguages.update((m) => (m[track] === detected ? m : { ...m, [track]: detected }));
	}
	// Re-insert this track last so the object's key order tracks recency; a withdrawn turn
	// leaves the stage.
	currentCaptions.update((m) => {
		const next: Partial<Record<Track, Caption>> = {};
		for (const t of Object.keys(m) as Track[]) if (t !== track) next[t] = m[t];
		if (!withdrawn) next[track] = c;
		else if (m[track] && m[track].turnId !== c.turnId) next[track] = m[track];
		return next;
	});
	const prev = pending[track];
	// A new turn id means this track's previous turn is done, even without an explicit
	// turn-complete.
	if (prev && prev.turnId !== c.turnId) {
		commit(prev);
		delete pending[track];
	}
	if (c.final) {
		commit(c);
		delete pending[track];
	} else {
		pending[track] = c;
	}
}

/** Put a marker in the log now, `elapsedMs` into the current run: on the document's timeline,
 *  as a caption's interval is, and on the run's own in its history record. The label is
 *  cleaned (`cleanMarkerLabel`); an empty one is a numbered section break. */
export function addMarker(label: string, elapsedMs: number): TranscriptMarker {
	const at = Math.max(0, Math.round(elapsedMs));
	const marker = {
		id: nextLineId++,
		atMs: at + transcriptTimeOffset,
		label: cleanMarkerLabel(label)
	};
	markers.update((list) => [marker, ...list]);
	sessionHistory.mark({ ...marker, atMs: at });
	return marker;
}

/** Commit all in-flight lines (call when the session ends) so they aren't lost. */
export function flushTranscript() {
	for (const track of Object.keys(pending) as Track[]) {
		const c = pending[track];
		if (c) commit(c);
		delete pending[track];
	}
}

/** End the run's document: commit in-flight lines, then close its history record, at `at`
 *  when the run really ended earlier (a held run the operator declined). Safe to call more
 *  than once — a finished record keeps its first end time. */
export function endTranscriptSession(at?: Date): Promise<void> {
	flushTranscript();
	return Promise.all([sessionHistory.finish(at), captionLog.finish()]).then(() => {});
}

/** The transcript's part of `beginSession`: close the previous run's record and open this
 *  one's, without discarding already finalized lines. */
export function beginTranscriptRun(sessionOptions: StartOptions) {
	void endTranscriptSession();
	trackEngines.set({});
	detectedLanguages.set({});
	sessionHistory.begin(sessionOptions);
	captionLog.begin(sessionOptions);
	// Retried/new sessions append to one document without resetting its cue timeline.
	transcriptTimeOffset = Math.max(
		get(transcript).reduce((end, line) => Math.max(end, line.endMs ?? 0), 0),
		get(markers).reduce((end, marker) => Math.max(end, marker.atMs), 0)
	);
}

/** Clear both finalized and in-flight transcript state, and the saved marker with them —
 *  an empty document is neither saved nor unsaved, and the next run's line ids continue
 *  upward, so a stale marker could otherwise make fresh text look already written. */
export function clearTranscript() {
	transcriptTimeOffset = 0;
	lineLanguages.clear();
	detectedLanguages.set({});
	transcript.set([]);
	markers.set([]);
	currentCaptions.set({});
	savedLineId.set(NOTHING_SAVED);
	savedPath.set('');
	for (const track of Object.keys(pending) as Track[]) delete pending[track];
}

/** Replace the log with a recovered snapshot. The restored lines are unsaved by definition —
 *  the file they came from is a crash spool, not the operator's transcript — and ids continue
 *  above the snapshot so a later run cannot collide with them. */
export function restoreTranscript(lines: TranscriptLine[], restored: TranscriptMarker[] = []) {
	lineLanguages.clear();
	transcript.set(lines);
	markers.set(restored);
	savedLineId.set(NOTHING_SAVED);
	savedPath.set('');
	nextLineId = Math.max(nextLineId, newestDocumentId(lines, restored) + 1);
}
