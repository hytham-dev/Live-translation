import { describe, expect, it, vi } from 'vitest';
import {
	captionLogFilename,
	createCaptionLogCoordinator,
	formatCaptionLogLine
} from './captionLog';
import type { StartOptions, TranscriptLine } from './types';

const line = (over: Partial<TranscriptLine> = {}): TranscriptLine => ({
	id: 1,
	text: 'Hola mundo',
	sourceText: 'Hello world',
	origin: 'microphone',
	startMs: 65_000,
	endMs: 67_000,
	...over
});

describe('caption log formatting', () => {
	it('names the file by local start time', () => {
		expect(captionLogFilename(new Date(2026, 11, 26, 6, 18, 22))).toBe(
			'captions-20261226-061822.txt'
		);
	});

	it('writes source then translation with an elapsed clock', () => {
		expect(formatCaptionLogLine(line())).toBe('[00:01:05] Hello world\n[00:01:05] Hola mundo\n');
	});

	it('writes one line when source and text match, nothing when empty', () => {
		expect(formatCaptionLogLine(line({ sourceText: 'Hola mundo' }))).toBe(
			'[00:01:05] Hola mundo\n'
		);
		expect(formatCaptionLogLine(line({ text: '  ' }))).toBe('');
	});
});

describe('caption log coordinator', () => {
	const options = { mode: 'translate', targetLanguage: 'es' } as StartOptions;

	it('appends header with the first line, then lines as they finish', async () => {
		const appendCaptionLog = vi.fn(async (_filename: string, _contents: string) => {});
		const log = createCaptionLogCoordinator({ appendCaptionLog }, () => true);
		log.begin(options, new Date(2026, 11, 26, 6, 18, 22));
		log.append(line());
		log.append(line({ id: 2, text: 'Adiós', sourceText: 'Goodbye', startMs: 70_000 }));
		await log.finish();
		expect(appendCaptionLog).toHaveBeenCalledTimes(2);
		expect(appendCaptionLog.mock.calls[0][0]).toBe('captions-20261226-061822.txt');
		expect(appendCaptionLog.mock.calls[0][1]).toContain('# Live Translation captions log');
		expect(appendCaptionLog.mock.calls[0][1]).toContain('[00:01:05] Hola mundo');
		expect(appendCaptionLog.mock.calls[1][1]).toBe('[00:01:10] Goodbye\n[00:01:10] Adiós\n');
	});

	it('writes nothing while disabled', async () => {
		const appendCaptionLog = vi.fn(async (_filename: string, _contents: string) => {});
		const log = createCaptionLogCoordinator({ appendCaptionLog }, () => false);
		log.begin(options, new Date());
		log.append(line());
		await log.finish();
		expect(appendCaptionLog).not.toHaveBeenCalled();
	});
});
