import { get, writable } from 'svelte/store';
import { asStatus, type AppError } from './errors';
import { persisted, readStored } from './persisted';
import { api } from './tauri';
import type { StartOptions, TranscriptLine } from './types';

const CAPTION_LOG_ENABLED_KEY = 'transcript.captionLogEnabled';
/** On unless switched off: the operator asked for the log, and the toggle sits beside the
 *  history one in Transcript history. Anything but a stored 'false' means on. */
export const captionLogEnabled = persisted(
	CAPTION_LOG_ENABLED_KEY,
	() => readStored(CAPTION_LOG_ENABLED_KEY) !== 'false'
);
/** The last append that failed, structured like history's so it words in the showing
 *  language; empty once appending works again. */
export const captionLogError = writable<string | AppError>('');

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** `captions-YYYYMMDD-HHMMSS.txt` in local time — the only shape the core accepts. */
export function captionLogFilename(startedAt: Date): string {
	return (
		`captions-${startedAt.getFullYear()}${pad(startedAt.getMonth() + 1)}${pad(startedAt.getDate())}` +
		`-${pad(startedAt.getHours())}${pad(startedAt.getMinutes())}${pad(startedAt.getSeconds())}.txt`
	);
}

const clock = (ms: number) => {
	const total = Math.max(0, Math.floor(ms / 1000));
	return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
};

/** One finished line as log text: elapsed clock, source then translation when they differ. */
export function formatCaptionLogLine(line: TranscriptLine): string {
	const at = clock(line.startMs ?? 0);
	const source = line.sourceText.trim();
	const text = line.text.trim();
	if (!text) return '';
	return source && source !== text ? `[${at}] ${source}\n[${at}] ${text}\n` : `[${at}] ${text}\n`;
}

function captionLogHeader(options: StartOptions, startedAt: Date): string {
	const target = options.mode === 'translate' ? ` -> ${options.targetLanguage}` : '';
	return `# Live Translation captions log\n# Started ${startedAt.toISOString()} (${options.mode}${target})\n\n`;
}

/**
 * Appends each finished line to the session's plain-text log as it commits, so a crash
 * keeps everything up to the last line. Writes queue in order; a failure is reported once
 * through `onError` and later lines still try.
 */
export function createCaptionLogCoordinator(
	port: Pick<typeof api, 'appendCaptionLog'>,
	enabled: () => boolean,
	onError: (error: unknown) => void = () => {}
) {
	let filename: string | null = null;
	let headerPending = '';
	let queue = Promise.resolve();
	function append(contents: string) {
		if (!filename || !contents) return;
		const name = filename;
		queue = queue.then(() => port.appendCaptionLog(name, contents)).catch(onError);
	}
	return {
		begin(options: StartOptions, now = new Date()) {
			filename = captionLogFilename(now);
			headerPending = captionLogHeader(options, now);
		},
		append(line: TranscriptLine) {
			if (!enabled() || !filename) return;
			const text = formatCaptionLogLine(line);
			if (!text) return;
			append(headerPending + text);
			headerPending = '';
		},
		/** Wait for queued appends (session end / quit). The file stays for the next run to
		 *  replace with its own timestamped name. */
		finish() {
			return queue;
		}
	};
}

export const captionLog = createCaptionLogCoordinator(
	api,
	() => get(captionLogEnabled),
	(error) => captionLogError.set(asStatus(error))
);
