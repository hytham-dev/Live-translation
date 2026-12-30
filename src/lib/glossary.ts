// The operator's names and terms: speaker names, institutions, acronyms and jargon the speech
// engine is asked to favour for a whole session — Voxtral's `context_bias`, Gemini Transcribe's
// `customVocabulary`, OpenAI's `keywords`, Qwen's phrases and local Whisper's decoder prompt
// (`providerTakesGlossary`; see `docs/mistral-realtime-api.md#glossary`). Part of the session setup, so it is saved with the
// last setup and in meeting profiles, and kept whichever engine is selected. The Rust core
// checks every Start against the same rules and refuses a list that breaks them, so nothing
// here may ever produce one.

import type { Provider } from './types';

/** Bounds on what the list can hold, as the core enforces them (`glossary.rs`; the contract
 *  test holds both sides to the same numbers). A term's length counts code points, as Rust's
 *  `chars()` does, not UTF-16 units. As long as Gemini Transcribe takes. */
export const MAX_GLOSSARY_TERMS = 1000;
export const MAX_GLOSSARY_TERM_LENGTH = 200;
/** How many of the list's first terms Gemini Live Translate, Voxtral, OpenAI's transcription
 *  and Qwen are sent. */
export const SHORT_LIST_TERMS = 100;

/** How many of the list's first terms `provider` is sent, or `null` for all of them: local
 *  Whisper fits as many as its prompt holds. Mirrors `glossary::engine_limit`. */
export function glossaryEngineLimit(provider: Provider): number | null {
	if (provider === 'gemini-transcribe') return MAX_GLOSSARY_TERMS;
	if (
		provider === 'gemini' ||
		provider === 'mistral' ||
		provider === 'openai-transcribe' ||
		provider === 'qwen' ||
		provider === 'lmstudio'
	)
		return SHORT_LIST_TERMS;
	return null;
}

/** Why an entry was not added. A blank entry is not reported: there is nothing to add. */
export type GlossaryProblem = 'blank' | 'length' | 'duplicate' | 'full';

/** Leading and trailing white space, as JavaScript's `trim` sees it and as Rust's does: Rust
 *  also counts U+0085 (next line), which `trim` keeps. */
const EDGE_SPACE = /^[\s\u0085]+|[\s\u0085]+$/gu;

/** Collapse any internal line break (e.g. from a quoted multiline CSV cell) to a single space
 *  so every stored entry stays single-line for `.txt` export round-trips and cloud providers. */
const INTERNAL_BREAK = /[ \t]*[\r\n]+[ \t]*/g;

/** The engine is told each spelling once: `Unesco` and `UNESCO` are one entry. */
const termKey = (term: string) => term.toLowerCase();

const cleanTerm = (input: string) =>
	input.normalize('NFC').replace(EDGE_SPACE, '').replace(INTERNAL_BREAK, ' ');

/** `list` with `input` added at the end, trimmed and composed, or why it was not added. */
export function addGlossaryTerm(
	list: readonly string[],
	input: string
): { list: string[]; term: string } | { problem: GlossaryProblem } {
	const term = cleanTerm(input);
	if (!term) return { problem: 'blank' };
	if ([...term].length > MAX_GLOSSARY_TERM_LENGTH) return { problem: 'length' };
	if (list.some((entry) => termKey(entry) === termKey(term))) return { problem: 'duplicate' };
	if (list.length >= MAX_GLOSSARY_TERMS) return { problem: 'full' };
	return { list: [...list, term], term };
}

export function removeGlossaryTerm(list: readonly string[], term: string): string[] {
	return list.filter((entry) => termKey(entry) !== termKey(term));
}

/** A valid list from anything: a stored setup or a meeting profile written by another build.
 *  Each acceptable term once, in order, within the limits; the rest are dropped, not the list. */
export function normalizeGlossary(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	const list: string[] = [];
	const keys = new Set<string>();
	for (const entry of value) {
		if (typeof entry !== 'string') continue;
		const term = cleanTerm(entry);
		if (!term || [...term].length > MAX_GLOSSARY_TERM_LENGTH) continue;
		const key = termKey(term);
		if (keys.has(key)) continue;
		keys.add(key);
		list.push(term);
		if (list.length >= MAX_GLOSSARY_TERMS) break;
	}
	return list;
}

/** What an import added and what it left out, by reason. */
export interface GlossaryImport {
	list: string[];
	added: number;
	duplicate: number;
	length: number;
	full: number;
}

/** Each entry of a pasted or imported list: one per line. A line copied from a spreadsheet
 *  keeps its first cell; a `.csv` file (`csv`) gives each record's first field, quotes
 *  understood, so `"Ki-Zerbo, Joseph"` stays one term. A byte-order mark is dropped. */
export function glossaryEntries(text: string, csv = false): string[] {
	const body = text.replace(/^\uFEFF/, '');
	if (csv) {
		// Excel honours an opening `sep=<c>` directive line; strip it and use its separator.
		const directive = /^sep=([^\r\n])(?:\r\n|\r|\n|$)/i.exec(body);
		if (directive) return csvFirstFields(body.slice(directive[0].length), directive[1]);
		return csvFirstFields(body, csvSeparator(body));
	}
	return body.split(/\r\n|\r|\n/).map((line) => line.split('\t')[0]);
}

/** A list file's text. UTF-8, with or without a byte-order mark, and UTF-16 with one (Excel's
 *  "Unicode text"); anything else is read as Windows-1252, which is how Excel saves "CSV" and
 *  "Text" on a Windows set to a Western European language. */
export function decodeListFile(bytes: Uint8Array): string {
	if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
	if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
	} catch {
		return new TextDecoder('windows-1252').decode(bytes);
	}
}

/** The separators a CSV file may use, most specific first: Excel writes `;` where the
 *  system's list separator is one (French, German and most of Europe), `,` elsewhere. */
const CSV_SEPARATORS = [';', '\t', ','] as const;

/** The separator of `text`: the one found, outside quotes, in more than half of its non-empty
 *  records (and in the most of them, if several are), or `null` when none is, so a
 *  single-column file whose names hold a comma or two keeps them whole. */
function csvSeparator(text: string): string | null {
	const records = new Map<string, number>(CSV_SEPARATORS.map((s) => [s, 0]));
	let seen = new Set<string>();
	let filled = 0;
	let nonEmpty = false;
	let quoted = false;
	let atFieldStart = true;
	const endRecord = () => {
		if (nonEmpty) {
			filled++;
			for (const s of seen) records.set(s, records.get(s)! + 1);
		}
		seen = new Set();
		nonEmpty = false;
		atFieldStart = true;
	};
	for (let i = 0; i < text.length; i++) {
		const char = text[i];
		if (quoted) {
			nonEmpty = true;
			if (char === '"') {
				if (text[i + 1] === '"') i++;
				else quoted = false;
			}
			continue;
		}
		if (char === '"' && atFieldStart) {
			quoted = true;
			nonEmpty = true;
			atFieldStart = false;
			continue;
		}
		if (char === '\n' || char === '\r') {
			if (char === '\r' && text[i + 1] === '\n') i++;
			endRecord();
		} else {
			nonEmpty = true;
			if (records.has(char)) {
				seen.add(char);
				atFieldStart = true;
			} else {
				atFieldStart = false;
			}
		}
	}
	endRecord();
	let best: string | null = null;
	for (const s of CSV_SEPARATORS) {
		const count = records.get(s)!;
		if (count * 2 > filled && (best === null || count > records.get(best)!)) best = s;
	}
	return best;
}

/** The first field of every CSV record (RFC 4180: a quoted field may hold separators, line
 *  breaks and doubled quotes). With no `separator`, each record is one field. */
function csvFirstFields(text: string, separator: string | null): string[] {
	const firsts: string[] = [];
	let field = '';
	let column = 0;
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const char = text[i];
		if (quoted) {
			if (char !== '"') field += char;
			else if (text[i + 1] === '"') {
				field += '"';
				i++;
			} else quoted = false;
		} else if (char === '"' && field === '') quoted = true;
		else if (char === separator) {
			if (column === 0) firsts.push(field);
			column++;
			field = '';
		} else if (char === '\n' || char === '\r') {
			if (char === '\r' && text[i + 1] === '\n') i++;
			if (column === 0) firsts.push(field);
			column = 0;
			field = '';
		} else field += char;
	}
	if (column === 0 && field !== '') firsts.push(field);
	return firsts;
}

/** `list` with every entry of `entries` added at the end, in order, by the rules of
 *  `addGlossaryTerm`, and a count of what was left out. Blank entries are not counted. */
export function importGlossaryTerms(
	list: readonly string[],
	entries: readonly string[]
): GlossaryImport {
	const next = [...list];
	const keys = new Set(next.map(termKey));
	let added = 0;
	let duplicate = 0;
	let length = 0;
	let full = 0;
	for (const entry of entries) {
		const term = cleanTerm(entry);
		if (!term) continue;
		if ([...term].length > MAX_GLOSSARY_TERM_LENGTH) {
			length++;
			continue;
		}
		const key = termKey(term);
		if (keys.has(key)) {
			duplicate++;
			continue;
		}
		if (next.length >= MAX_GLOSSARY_TERMS) {
			full++;
			continue;
		}
		keys.add(key);
		next.push(term);
		added++;
	}
	return { list: next, added, duplicate, length, full };
}

/** The list as a text file, one term per line: what an import reads back. */
export function glossaryText(list: readonly string[]): string {
	return list.map((term) => `${term}\n`).join('');
}
