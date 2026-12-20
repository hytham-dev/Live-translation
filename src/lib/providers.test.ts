import { describe, expect, it } from 'vitest';
import {
	PROVIDER_META,
	engineName,
	estimateSessionCost,
	formatUsd,
	isLocalWhisper,
	modelIdParts,
	modelLabel,
	providerCanTranslate,
	providerDetectsLanguage,
	providerKeyName,
	providerRequiresKey,
	providerTakesGlossary,
	providerTakesSpokenLanguage,
	rateText,
	spokenLanguageFor,
	spokenLanguagesOf
} from './providers';
import whisperLanguages from './whisperLanguages.json';
import { en } from './i18n/en';
import { PROVIDERS } from './types';

// Gemini appears twice under two different model ids — Live Translate for captions,
// Transcribe Live for subtitles. These predicates are what keep the two apart everywhere:
// the rail that offers a backend, the guard that starts a session, and the credential row.
describe('the two Gemini backends', () => {
	it('routes each to exactly one mode', () => {
		expect(providerCanTranslate('gemini')).toBe(true);
		expect(providerCanTranslate('gemini-transcribe')).toBe(false);
	});

	it('shares one AI Studio credential, so switching mode never re-prompts', () => {
		expect(providerKeyName('gemini-transcribe')).toBe(providerKeyName('gemini'));
		expect(PROVIDER_META['gemini-transcribe'].keyUrl).toBe(PROVIDER_META.gemini.keyUrl);
		expect(providerRequiresKey('gemini-transcribe')).toBe(true);
	});

	it('bills the subtitle model separately from the translation model', () => {
		expect(PROVIDER_META['gemini-transcribe'].modelId).toBe('gemini-transcribe-live-1');
		expect(PROVIDER_META['gemini-transcribe'].hourlyEstimate).toBeLessThan(
			PROVIDER_META.gemini.hourlyEstimate
		);
	});
});

// OpenAI's pair is split the same way: Realtime Translate for captions, gpt-live-transcribe
// for subtitles, on one OpenAI key.
describe('the two OpenAI backends', () => {
	it('routes each to exactly one mode, on one credential', () => {
		expect(providerCanTranslate('openai')).toBe(true);
		expect(providerCanTranslate('openai-transcribe')).toBe(false);
		expect(providerKeyName('openai-transcribe')).toBe('OpenAI');
		expect(providerKeyName('openai-transcribe')).toBe(providerKeyName('openai'));
		expect(PROVIDER_META['openai-transcribe'].keyUrl).toBe(PROVIDER_META.openai.keyUrl);
		expect(providerRequiresKey('openai-transcribe')).toBe(true);
	});

	it('takes the glossary and the spoken language as hints', () => {
		expect(providerTakesGlossary('openai-transcribe')).toBe(true);
		expect(providerTakesSpokenLanguage('openai-transcribe')).toBe(true);
		expect(providerDetectsLanguage('openai-transcribe')).toBe(true);
		for (const provider of ['openai', 'deepl'] as const)
			expect(providerTakesSpokenLanguage(provider), provider).toBe(false);
		expect(providerTakesSpokenLanguage('mistral')).toBe(true);
		expect(providerTakesSpokenLanguage('whisper')).toBe(true);
		expect(providerTakesSpokenLanguage('gemini-transcribe')).toBe(true);
		expect(spokenLanguageFor('openai-transcribe', 'yo')).toBe('yo');
		expect(spokenLanguageFor('gemini-transcribe', 'yo')).toBeNull();
	});

	it('bills $0.017 a minute per open stream', () => {
		expect(PROVIDER_META['openai-transcribe'].modelId).toBe('gpt-live-transcribe');
		expect(rateText(PROVIDER_META['openai-transcribe'], en)).toBe('$1.02/hr');
		expect(estimateSessionCost('openai-transcribe', 3_600_000, 2)).toBeCloseTo(2.04);
		expect(modelIdParts('gpt-live-transcribe')).toEqual(['gpt-', 'live-', 'transcribe']);
	});
});

// DeepL Voice translates and transcribes in one stream, under its own DeepL API key. It
// serves the Translate mode only: the operator picks the caption language, DeepL hears which
// language is spoken, and it takes no names-and-terms list.
describe('DeepL Voice', () => {
	it('serves the Translate mode only, with its own credential', () => {
		expect(providerCanTranslate('deepl')).toBe(true);
		expect(providerRequiresKey('deepl')).toBe(true);
		expect(providerKeyName('deepl')).toBe('DeepL');
		expect(PROVIDER_META.deepl.keyUrl).toBe('https://www.deepl.com/your-account/keys');
	});

	it('asks for the caption language and takes no glossary', () => {
		expect(providerDetectsLanguage('deepl')).toBe(false);
		expect(providerTakesGlossary('deepl')).toBe(false);
	});

	it('bills each open stream at the reported hourly rate', () => {
		expect(rateText(PROVIDER_META.deepl, en)).toBe('≈ $1.85/hr');
		expect(estimateSessionCost('deepl', 3_600_000, 2)).toBeCloseTo(3.7);
		// No model id to show, so the endpoint stands in for it, whole.
		expect(modelLabel(PROVIDER_META.deepl, en)).toBe('v3/voice/realtime');
		expect(modelIdParts('v3/voice/realtime')).toEqual(['v3/voice/realtime']);
	});
});

// Step 03 asks for a language only when the operator has one to give. Both subtitle engines
// identify the spoken language themselves; the built-in demo instead picks which script to play.
describe('providerDetectsLanguage', () => {
	it('is true for the backends that identify the spoken language themselves', () => {
		expect(providerDetectsLanguage('mistral')).toBe(true);
		expect(providerDetectsLanguage('gemini-transcribe')).toBe(true);
	});

	it('is false where the operator still chooses one', () => {
		expect(providerDetectsLanguage('gemini')).toBe(false);
		expect(providerDetectsLanguage('openai')).toBe(false);
		expect(providerDetectsLanguage('deepl')).toBe(false);
		expect(providerDetectsLanguage('ondevice')).toBe(false);
		// Whisper detects what is spoken, but translating, the room reads English, and that is
		// the operator's choice like any other caption language.
		expect(providerDetectsLanguage('whisper-translate')).toBe(false);
	});
});

// The names-and-terms list goes to every engine with a field or a prompt for it.
// Issue #249. The Rust side pins the same 71 codes against Google's table
// (`spoken_languages_map_onto_googles_table`).
describe('the spoken languages an engine can be told', () => {
	it('are all of Whisper’s for Whisper, part of them for Gemini Transcribe, none elsewhere', () => {
		expect(spokenLanguagesOf('whisper')).toHaveLength(99);
		expect(spokenLanguagesOf('whisper-translate')).toHaveLength(99);
		const mistral = spokenLanguagesOf('mistral');
		expect(mistral).toHaveLength(98);
		expect(mistral).not.toContain('haw');
		const gemini = spokenLanguagesOf('gemini-transcribe');
		expect(gemini).toHaveLength(71);
		const whisper = whisperLanguages.map((l) => l.code);
		expect(gemini?.every((code) => whisper.includes(code))).toBe(true);
		for (const provider of ['gemini', 'openai', 'deepl', 'qwen', 'ondevice'] as const)
			expect(spokenLanguagesOf(provider)).toBeNull();
	});

	it('send the setup’s choice only where the engine knows it', () => {
		expect(spokenLanguageFor('whisper', 'yo')).toBe('yo');
		expect(spokenLanguageFor('gemini-transcribe', 'fr')).toBe('fr');
		expect(spokenLanguageFor('gemini-transcribe', 'yo')).toBeNull();
		expect(spokenLanguageFor('gemini-transcribe', null)).toBeNull();
		expect(spokenLanguageFor('mistral', 'fr')).toBe('fr');
		expect(spokenLanguageFor('mistral', 'haw')).toBeNull();
		expect(spokenLanguageFor('whisper', 'fake')).toBeNull();
	});

	it('are a Cohere model’s fourteen when one runs the local engine', () => {
		expect(spokenLanguagesOf('whisper', 'cohere-nano')).toHaveLength(14);
		expect(spokenLanguagesOf('whisper', 'small')).toHaveLength(99);
		// Each of Cohere's codes is one of Whisper's, as the picker lists them.
		const whisper = whisperLanguages.map((l) => l.code);
		for (const code of spokenLanguagesOf('whisper', 'cohere')!) expect(whisper).toContain(code);
		expect(spokenLanguageFor('whisper', 'fr', 'cohere')).toBe('fr');
		// A language Cohere does not know is detected automatically, as the setup then shows.
		expect(spokenLanguageFor('whisper', 'yo', 'cohere-nano')).toBeNull();
		expect(spokenLanguageFor('whisper', 'yo', 'turbo')).toBe('yo');
		// The model is the local engine's: a cloud engine's languages are its own.
		expect(spokenLanguageFor('openai-transcribe', 'yo', 'cohere')).toBe('yo');
	});
});

describe('engineName', () => {
	it('names the local engine after its model’s family, and the others as they are', () => {
		expect(engineName(en, 'whisper', 'small')).toBe('Whisper');
		expect(engineName(en, 'whisper', 'cohere-nano')).toBe('Cohere');
		expect(engineName(en, 'whisper', null)).toBe('Whisper');
		expect(engineName(en, 'mistral', 'cohere')).toBe('Voxtral');
	});
});

describe('providerTakesGlossary', () => {
	it('is true for the engines with a glossary field or prompt, false for OpenAI translate, DeepL and the demo', () => {
		for (const provider of [
			'gemini',
			'mistral',
			'gemini-transcribe',
			'openai-transcribe',
			'qwen',
			'whisper',
			'whisper-translate'
		] as const)
			expect(providerTakesGlossary(provider), provider).toBe(true);
		for (const provider of ['openai', 'deepl', 'ondevice'] as const)
			expect(providerTakesGlossary(provider), provider).toBe(false);
	});
});

// Whisper serves both modes the way Gemini does, as two ids — but one local engine. What the
// id decides is the mode; everything about running the engine follows `isLocalWhisper`.
describe('the two Whisper tasks', () => {
	it('route each to exactly one mode', () => {
		expect(providerCanTranslate('whisper')).toBe(false);
		expect(providerCanTranslate('whisper-translate')).toBe(true);
	});

	it('run the same keyless local engine, and only they do', () => {
		expect(PROVIDERS.filter(isLocalWhisper)).toEqual(['whisper', 'whisper-translate', 'lmstudio']);
		for (const provider of ['whisper', 'whisper-translate', 'lmstudio'] as const) {
			expect(providerRequiresKey(provider)).toBe(false);
			expect(rateText(PROVIDER_META[provider], en)).toBe(en.cost.free);
			// Free whatever runs: two sources and an hour cost nothing.
			expect(estimateSessionCost(provider, 3_600_000, 2)).toBe(0);
		}
	});

	it('describes the translating one by what it writes', () => {
		expect(modelLabel(PROVIDER_META['whisper-translate'], en)).toBe(
			en.provider.model['whisper-translate']
		);
		expect(modelLabel(PROVIDER_META.whisper, en)).toBe(en.provider.model.whisper);
	});
});

// Review U11: the running estimate printed `$0.32` in French and German, beside figures those
// languages write with a decimal comma.
describe('the running estimate', () => {
	it('writes dollars the way the interface language writes money', () => {
		expect(formatUsd(3.456, 'en-GB')).toBe('$3.46');
		expect(formatUsd(0, 'en-GB')).toBe('$0.00');
		// The symbol follows the number, after a space that cannot break off on its own line.
		expect(formatUsd(0.32, 'fr-FR')).toMatch(/^0,32[  ]\$$/);
		expect(formatUsd(0.32, 'de-DE')).toMatch(/^0,32[  ]\$$/);
		expect(formatUsd(1234.5, 'de-DE')).toMatch(/^1\.234,50[  ]\$$/);
	});
});

// Review N1: Voxtral's id wrapped with `overflow-wrap: anywhere` and left a lone "0" behind.
describe('where a model id breaks', () => {
	it('is after a hyphen that ends a word, never inside a version number', () => {
		expect(modelIdParts('voxtral-mini-transcribe-realtime-3-0')).toEqual([
			'voxtral-',
			'mini-',
			'transcribe-',
			'realtime-3-0'
		]);
		expect(modelIdParts('gemini-3.5-transcribe-live')).toEqual([
			'gemini-3.5-',
			'transcribe-',
			'live'
		]);
		expect(modelIdParts('gpt-realtime-translate').join('')).toBe('gpt-realtime-translate');
	});

	it('leaves words to wrap at their spaces', () => {
		expect(modelIdParts('Offline · into English only')).toEqual(['Offline · into English only']);
		expect(modelIdParts('')).toEqual(['']);
	});
});
