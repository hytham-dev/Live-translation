// What each caption backend can do, its display metadata and its cost model. Provider
// integration notes and their dated verification sources live in docs/*-realtime-api.md,
// gemini-live-api.md and deepl-voice-api.md.

import geminiTranscribeLanguages from './geminiTranscribeLanguages.json';
import whisperLanguages from './whisperLanguages.json';
import type { Messages } from './i18n/en';
import { COHERE_LANGUAGES, isCohereModel, type Provider, type WhisperModelId } from './types';

/** Backends that produce translated captions. The built-in demo is same-language only, and
 *  Whisper translates into English only. */
export function providerCanTranslate(provider: Provider): boolean {
	return (
		provider === 'gemini' ||
		provider === 'openai' ||
		provider === 'deepl' ||
		provider === 'qwen' ||
		provider === 'whisper-translate' ||
		provider === 'lmstudio'
	);
}

/** Whether the engine is local Whisper, for subtitles or for translation into English: one
 *  pipeline, so one model choice, download, processor check, pending-audio backlog and quit
 *  prompt. Mirrors `Provider::is_local_whisper`. */
export function isLocalWhisper(
	provider: Provider
): provider is 'whisper' | 'whisper-translate' | 'lmstudio' {
	return provider === 'whisper' || provider === 'whisper-translate' || provider === 'lmstudio';
}

/** Whether an API key must be saved before a session can start. Local Whisper and the
 *  scripted demo need no credential — see `docs/microsoft-store.md`. */
export function providerRequiresKey(provider: Provider): boolean {
	return provider !== 'ondevice' && !isLocalWhisper(provider);
}

/** Which credential a backend reads. Both Gemini models share one AI Studio key, and both
 *  OpenAI models one OpenAI key, so saving it once covers translation and subtitles. Mirrors
 *  `credential()` in `src-tauri/src/secrets.rs`. */
export function providerKeyName(provider: Provider): string {
	if (provider === 'openai' || provider === 'openai-transcribe') return 'OpenAI';
	if (provider === 'mistral') return 'Mistral';
	if (provider === 'deepl') return 'DeepL';
	if (provider === 'qwen') return 'Qwen';
	if (provider === 'lmstudio') return 'LM Studio';
	return 'Gemini';
}

/** Whether the backend identifies the spoken language itself, so the room reads what is
 *  spoken and there is no caption language to choose. True for the subtitle engines (Whisper
 *  and Gemini Transcribe can be told the spoken language; see `spokenLanguageFor`); the
 *  built-in demo instead picks which bundled script to play. DeepL detects the spoken language
 *  too, but like Gemini Live Translate it writes the caption language the operator picks, so it
 *  is false there. Whisper's translate task detects the spoken language too, but the room
 *  reads English, which the operator chooses, so it is false there. */
export function providerDetectsLanguage(provider: Provider): boolean {
	return (
		provider === 'mistral' ||
		provider === 'gemini-transcribe' ||
		provider === 'openai-transcribe' ||
		provider === 'whisper'
	);
}

/** Whether the setup asks which language is spoken in the room: Whisper, which needs it to
 *  translate and decodes better with it, and Gemini Transcribe and OpenAI's transcription,
 *  which take it as a language hint. All offer automatic detection. Mirrors
 *  `Provider::takes_spoken_language`. */
export function providerTakesSpokenLanguage(provider: Provider): boolean {
	return spokenLanguagesOf(provider) !== null;
}

/** The spoken languages an engine can be told, from Whisper's list (`whisperLanguages.json`),
 *  or null for an engine that takes none. OpenAI's transcription takes the whole list as a
 *  hint; Mistral takes the two-letter ISO 639-1 codes from it (every entry except Hawaiian);
 *  Gemini Transcribe takes the 71 that Google's table names, which
 *  `gemini::transcribe::language_codes` maps onto its locales. */
export function spokenLanguagesOf(
	provider: Provider,
	model?: WhisperModelId | null
): readonly string[] | null {
	// A Cohere model knows fourteen of Whisper's languages (`ModelId::knows`).
	if (isLocalWhisper(provider) && model && isCohereModel(model)) return COHERE_LANGUAGES;
	if (isLocalWhisper(provider) || provider === 'openai-transcribe')
		return whisperLanguages.map((l) => l.code);
	if (provider === 'mistral')
		return whisperLanguages.map((l) => l.code).filter((code) => code.length === 2);
	if (provider === 'gemini-transcribe') return geminiTranscribeLanguages;
	return null;
}

/** The spoken language a run of `provider` uses: the setup's choice where the engine takes it
 *  and knows it, and otherwise null, automatic detection. One choice serves both engines, so a
 *  language Whisper knows and Gemini does not is kept for Whisper and reads as automatic
 *  detection under Gemini, which is what the setup shows and the run sends. The local engine's
 *  languages are its model's: `model`, for a Cohere model, narrows them to fourteen. */
export function spokenLanguageFor(
	provider: Provider,
	spokenLanguage: string | null | undefined,
	model?: WhisperModelId | null
): string | null {
	return spokenLanguage && spokenLanguagesOf(provider, model)?.includes(spokenLanguage)
		? spokenLanguage
		: null;
}

/** The engine's name for the operator: the local engine's is its model's family, Whisper's or
 *  Cohere's, since one setting runs either. */
export function engineName(
	messages: Messages,
	provider: Provider,
	model?: WhisperModelId | null
): string {
	return isLocalWhisper(provider) && model && isCohereModel(model)
		? messages.whisper.cohereEngine
		: messages.engine[provider];
}

/** Whether the engine takes the setup's names and terms: Gemini Live Translate's
 *  `systemInstruction`, Voxtral's `context_bias`, Gemini Transcribe's `customVocabulary`,
 *  OpenAI's `keywords`, Qwen's `translation.corpus.phrases` and Whisper's decoder prompt.
 *  OpenAI translation and DeepL document no vocabulary field.
 *  Mirrors `Provider::takes_glossary`. */
export function providerTakesGlossary(provider: Provider): boolean {
	return (
		provider === 'gemini' ||
		provider === 'mistral' ||
		provider === 'gemini-transcribe' ||
		provider === 'openai-transcribe' ||
		provider === 'qwen' ||
		isLocalWhisper(provider)
	);
}

export interface ProviderMeta {
	id: Provider;
	/** Exact model id, rendered in the mono face. Not translated — it is an identifier.
	 *  The built-in demonstration has no model, so it describes itself from the catalog. */
	modelId: string;
	/** Rate as published, including the range where billing is not flat. Null where there is
	 *  nothing to bill; the word for that belongs to the interface language, not here. */
	hourlyRate: string | null;
	/** Single figure used for the running meter; the midpoint where the rate is a range. */
	hourlyEstimate: number;
	/** True when the rate is billed per open stream, so "Both" sources doubles it. */
	perStream: boolean;
	/** Where to get an API key; null for backends that need none. */
	keyUrl: string | null;
}

export const PROVIDER_META: Record<Provider, ProviderMeta> = {
	whisper: {
		id: 'whisper',
		modelId: '',
		hourlyRate: null,
		hourlyEstimate: 0,
		perStream: false,
		keyUrl: null
	},
	'whisper-translate': {
		id: 'whisper-translate',
		modelId: '',
		hourlyRate: null,
		hourlyEstimate: 0,
		perStream: false,
		keyUrl: null
	},
	gemini: {
		id: 'gemini',
		modelId: 'gemini-4-live-translate',
		hourlyRate: '$1.25–2.21',
		hourlyEstimate: 1.73,
		perStream: true,
		keyUrl: 'https://aistudio.google.com/api-keys'
	},
	'gemini-transcribe': {
		id: 'gemini-transcribe',
		modelId: 'gemini-transcribe-live-1',
		// $2.50 per million audio tokens in (about $0.0038 a minute) and $15.00 per million
		// text tokens out (about $0.0026 a minute): the input alone through silence, both
		// through non-stop speech (Google's pricing page, checked 2026-12-10).
		hourlyRate: '$0.23–0.38',
		hourlyEstimate: 0.31,
		perStream: true,
		keyUrl: 'https://aistudio.google.com/api-keys'
	},
	openai: {
		id: 'openai',
		modelId: 'gpt-realtime-translate',
		// $0.034 a minute for the translation and $0.017 for the `gpt-realtime-whisper` source
		// transcription that feeds the operator's monitor, both billed for as long as the
		// stream stays open (OpenAI's pricing page, checked 2026-11-23).
		hourlyRate: '$3.06',
		hourlyEstimate: 3.06,
		perStream: true,
		keyUrl: 'https://platform.openai.com/api-keys'
	},
	'openai-transcribe': {
		id: 'openai-transcribe',
		modelId: 'gpt-live-transcribe',
		// $0.017 per minute of realtime audio (OpenAI's model and pricing pages, checked
		// 2026-11-23).
		hourlyRate: '$1.02',
		hourlyEstimate: 1.02,
		perStream: true,
		keyUrl: 'https://platform.openai.com/api-keys'
	},
	mistral: {
		id: 'mistral',
		modelId: 'voxtral-mini-transcribe-realtime-3-0',
		hourlyRate: '$0.48',
		hourlyEstimate: 0.48,
		perStream: true,
		keyUrl: 'https://console.mistral.ai/api-keys'
	},
	deepl: {
		id: 'deepl',
		// DeepL publishes no model id for the Voice API: this is the endpoint it is reached at.
		modelId: 'v3/voice/realtime',
		// Not on DeepL's public pricing page, which sells speech hours inside its API plans: this
		// is the overage price per hour of speech to text that third parties report (checked
		// 2026-11-11). Billed per open stream, like the other cloud engines.
		hourlyRate: '≈ $1.85',
		hourlyEstimate: 1.85,
		perStream: true,
		keyUrl: 'https://www.deepl.com/your-account/keys'
	},
	qwen: {
		id: 'qwen',
		modelId: 'qwen3.8-livetranslate-flash-realtime',
		// Alibaba Cloud Model Studio Singapore list prices: $7.50/M audio input tokens and $20/M
		// text output tokens (checked 2026-12-03). Live probe on `rehearsal-fr.wav` (23.23 s)
		// measured 7.23 audio tokens/s ($0.20/hr) and 4.43 output text tokens/s ($0.32/hr) =
		// $0.51/hr for continuous speech; server-side speech detection skips silence.
		hourlyRate: '$0.30–0.51',
		hourlyEstimate: 0.41,
		perStream: true,
		keyUrl: 'https://modelstudio.console.alibabacloud.com/ap-southeast-1/?tab=model#/api-key'
	},
	lmstudio: {
		id: 'lmstudio',
		modelId: '',
		hourlyRate: null,
		hourlyEstimate: 0,
		perStream: false,
		keyUrl: null
	},
	ondevice: {
		id: 'ondevice',
		modelId: '',
		hourlyRate: null,
		hourlyEstimate: 0,
		perStream: false,
		keyUrl: null
	}
};

/** Cost accrued so far, in USD. Per-stream providers bill once per open source, so "Both"
 *  doubles the rate; the built-in demonstration bills nothing. */
/** `streams` counts provider sessions: one per source, per caption language. */
export function estimateSessionCost(
	provider: Provider,
	elapsedMs: number,
	streams: number
): number {
	const meta = PROVIDER_META[provider];
	const hours = elapsedMs / 3_600_000;
	return meta.hourlyEstimate * hours * (meta.perStream ? streams : 1);
}

/** A sum in US dollars, written the way the interface language writes money: `$3.46`,
 *  `3,46 $`. `tag` is the catalog's BCP 47 tag (`localeTag`). The narrow symbol keeps the
 *  English figure as it was and matches the published rates beside it, which print `$` too;
 *  the currency is never in doubt, because every provider bills in dollars. */
export function formatUsd(n: number, tag: string): string {
	return new Intl.NumberFormat(tag, {
		style: 'currency',
		currency: 'USD',
		currencyDisplay: 'narrowSymbol'
	}).format(n);
}

/** The published rate, split so the unit can be dimmed: `['$3.06', '/hr']`, or the word for
 *  free and nothing to dim. */
export function rateParts(meta: ProviderMeta, m: Messages): [string, string] {
	return meta.hourlyRate === null ? [m.cost.free, ''] : [meta.hourlyRate, m.cost.perHour];
}

/** The rate as one string, for the pre-flight row. */
export function rateText(meta: ProviderMeta, m: Messages): string {
	return rateParts(meta, m).join('');
}

/** What to print under the vendor name. Real backends have a model id; local Whisper (whose
 *  model is chosen below it) and the demonstration have a description instead, and that is
 *  prose. */
/**
 * A model id cut where it may break across lines: after each hyphen that ends a word, with a
 * version number kept on its word, so a narrow engine card wraps `…-realtime-3-0` as a whole
 * rather than leaving a lone "0" on the last line (review N1). A label with spaces — local
 * Whisper's, which is words rather than an id — is returned whole, to wrap at its spaces.
 */
export function modelIdParts(label: string): string[] {
	if (/\s/.test(label)) return [label];
	const parts: string[] = [];
	for (const piece of label.split(/(?<=-)/)) {
		if (parts.length && /^\d/.test(piece)) parts[parts.length - 1] += piece;
		else parts.push(piece);
	}
	return parts;
}

export function modelLabel(meta: ProviderMeta, m: Messages): string {
	return isLocalWhisper(meta.id)
		? m.provider.model[meta.id]
		: meta.modelId || m.provider.model.ondevice;
}
