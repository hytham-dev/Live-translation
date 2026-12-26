import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	AUDIO_SOURCES,
	EVT,
	GLOBAL_SHORTCUTS,
	ORIGINS,
	OUTPUT_MODES,
	PROVIDERS,
	SESSION_STATES,
	TRAY_COMMANDS,
	UPDATE_CHECKS,
	WHISPER_MODELS,
	ZOOM_STATES
} from './types';
import type { SourceSwitch } from './types';
import { DEMO_LANGUAGES } from './languages';
import { GLOBAL_SHORTCUT_KEYS } from './globalShortcuts';
import {
	glossaryEngineLimit,
	MAX_GLOSSARY_TERM_LENGTH,
	MAX_GLOSSARY_TERMS,
	SHORT_LIST_TERMS
} from './glossary';

// The interface and the core agree on command names, event names and the string values of
// shared enums only by convention: nothing at runtime connects them, and a mismatch shows up
// as a rejected IPC call, an event nobody hears, or a value that fails to deserialize. These
// tests read the Rust source, as `errors.test.ts` does for error ids, so a rename on either
// side fails here instead.

const rust = (path: string) =>
	readFileSync(new URL(`../../src-tauri/src/${path}`, import.meta.url), 'utf8');
const TAURI_TS = readFileSync(new URL('./tauri.ts', import.meta.url), 'utf8');

const sorted = (values: Iterable<string>) => [...values].sort();

describe('commands', () => {
	// The `COMMANDS` list alone: the file's tests write command names out too.
	const names = rust('command_names.rs');
	const list = names.slice(names.indexOf('pub const COMMANDS'));
	const core = [...list.slice(0, list.indexOf('];')).matchAll(/^\s+"([a-z_]+)",$/gm)].map(
		(m) => m[1]
	);
	const wrapped = [...TAURI_TS.matchAll(/invoke<[^>]*>\(\s*'([a-z_]+)'/g)].map((m) => m[1]);

	it('finds both lists', () => {
		expect(core.length).toBeGreaterThan(20);
		expect(core).toContain('start_session');
		expect(wrapped).toContain('start_session');
	});

	it('wraps exactly the commands the core registers', () => {
		expect(sorted(new Set(wrapped))).toEqual(sorted(core));
	});
});

describe('events', () => {
	const source = rust('types.rs');
	const block = source.slice(source.indexOf('pub mod events {'));
	const core = [
		...block.slice(0, block.indexOf('\n}')).matchAll(/pub const [A-Z_]+: &str = "([a-z-]+)";/g)
	].map((m) => m[1]);
	/** Sent from the operator window to the overlay; the core never emits or listens for it.
	 *  `overlay-state` used to be the other half, until the overlay lost `emit` (B4): the core
	 *  sends it now, on the overlay's behalf. */
	const WEBVIEW_ONLY = ['overlay-config'];

	it('finds the core event names', () => {
		expect(core).toContain('caption');
		expect(core.length).toBeGreaterThan(5);
	});

	it('listens under the names the core emits, plus the webview-only pair', () => {
		expect(sorted(Object.values(EVT))).toEqual(sorted([...core, ...WEBVIEW_ONLY]));
	});
});

/** The JSON strings a serde enum accepts: an explicit `rename` wins, then `rename_all`. */
function serdeVariants(source: string, name: string): string[] {
	const start = source.indexOf(`pub enum ${name} {`);
	expect(start, `pub enum ${name} not found`).toBeGreaterThan(-1);
	// Everything since the previous item closed; the first item in a file has none.
	const attributes = source.slice(Math.max(0, source.lastIndexOf('\n}', start)), start);
	const renameAll = /#\[serde\(rename_all = "([a-z-]+|camelCase)"\)\]/.exec(attributes)?.[1];
	const body = source.slice(start, source.indexOf('\n}', start)).split('\n').slice(1);

	const variants: string[] = [];
	let rename: string | undefined;
	for (const line of body) {
		const explicit = /#\[serde\(rename = "([^"]+)"\)\]/.exec(line);
		if (explicit) {
			rename = explicit[1];
			continue;
		}
		const variant = /^\s+([A-Z][A-Za-z0-9]*),?\s*$/.exec(line);
		if (!variant) continue;
		variants.push(rename ?? applyRenameAll(variant[1], renameAll));
		rename = undefined;
	}
	return variants;
}

function applyRenameAll(variant: string, rule: string | undefined): string {
	switch (rule) {
		case 'lowercase':
			return variant.toLowerCase();
		case 'kebab-case':
			return variant.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
		case 'camelCase':
			return variant[0].toLowerCase() + variant.slice(1);
		// No `rename_all`: serde keeps the variant's name as written.
		case undefined:
			return variant;
		// A rule this helper has not learnt would otherwise read as no rule at all, and the
		// comparison below would fail on every variant instead of naming the cause.
		default:
			throw new Error(`#[serde(rename_all = "${rule}")] is not handled here`);
	}
}

describe('shared enums', () => {
	const types = rust('types.rs');

	it('reads serde renames the way serde does', () => {
		expect(serdeVariants(types, 'Provider')).toContain('gemini-transcribe');
		expect(serdeVariants(types, 'Provider')).toContain('openai');
		expect(applyRenameAll('StopSession', 'kebab-case')).toBe('stop-session');
	});

	it.each([
		['AudioSource', types, AUDIO_SOURCES],
		['Origin', types, ORIGINS],
		['Provider', types, PROVIDERS],
		['OutputMode', types, OUTPUT_MODES],
		['SessionState', types, SESSION_STATES],
		['DemoLanguage', types, DEMO_LANGUAGES],
		['TrayCommand', rust('tray.rs'), TRAY_COMMANDS],
		['GlobalShortcut', rust('hotkeys.rs'), GLOBAL_SHORTCUTS],
		['UpdateChecks', rust('update.rs'), UPDATE_CHECKS],
		// The model picker's ids, which the model commands and the start options carry.
		['ModelId', rust('whisper/models.rs'), WHISPER_MODELS]
	] as const)('%s has the same values on both sides', (name, source, values) => {
		expect(sorted(values)).toEqual(sorted(serdeVariants(source, name)));
	});

	// Settings prints the system-wide keys; the core registers them. Each accelerator, in the
	// plugin's syntax, is the printed keys in the same order.
	it('the system-wide keys Settings prints are the ones the core registers', () => {
		const source = rust('hotkeys.rs');
		const PLUGIN = {
			control: 'Control',
			alt: 'Alt',
			shift: 'Shift',
			p: 'KeyP',
			o: 'KeyO',
			mediaPlayPause: 'MediaPlayPause'
		};
		for (const shortcut of GLOBAL_SHORTCUTS) {
			const variant = shortcut.replace(/(^|-)([a-z])/g, (_, _dash, c: string) => c.toUpperCase());
			const accelerator = new RegExp(`Self::${variant} => "([^"]+)"`).exec(source)?.[1];
			expect(accelerator).toBe(GLOBAL_SHORTCUT_KEYS[shortcut].map((k) => PLUGIN[k]).join('+'));
		}
	});

	// Read when the test runs rather than in the table above, which is built as the file loads:
	// the module may be a file or a folder, and a missing one should fail this test alone.
	it('ZoomState has the same values on both sides', () => {
		const file = existsSync(new URL('../../src-tauri/src/zoom.rs', import.meta.url))
			? 'zoom.rs'
			: 'zoom/mod.rs';
		expect(sorted(ZOOM_STATES)).toEqual(sorted(serdeVariants(rust(file), 'ZoomState')));
	});
});

// The fallback banner's request (#248): the fields the core reads are the ones the interface
// sends, under the argument name the handler takes.
describe('SourceSwitch', () => {
	const types = rust('types.rs');
	const block = types.slice(types.indexOf('pub struct SourceSwitch {'));
	const fields = [...block.slice(0, block.indexOf('\n}')).matchAll(/^\s+pub ([a-z_]+):/gm)].map(
		(m) => m[1].replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
	);
	// Every field and no other: `Required` fails the type check on a missing one, the object
	// literal on an extra one.
	const sent: Required<SourceSwitch> = {
		origin: 'system',
		from: 'gemini',
		to: 'whisper',
		whisperModel: 'small',
		whisperGpu: true,
		reconnecting: false
	};

	it('has the same fields on both sides', () => {
		expect(fields.length).toBeGreaterThan(3);
		expect(sorted(fields)).toEqual(sorted(Object.keys(sent)));
	});

	it('is passed as the argument the handler names', () => {
		expect(rust('commands.rs')).toMatch(
			/pub async fn switch_source_engine\([^)]*request: SourceSwitch/
		);
		expect(TAURI_TS).toMatch(/invoke<void>\('switch_source_engine', \{ request \}\)/);
	});
});

describe('names and terms', () => {
	const source = rust('glossary.rs');
	const constant = (name: string) => {
		const found = source.match(new RegExp(`pub const ${name}: usize = (\\d+);`));
		if (!found) throw new Error(`${name} not found in glossary.rs`);
		return Number(found[1]);
	};

	it('has the limits the core enforces', () => {
		expect(MAX_GLOSSARY_TERMS).toBe(constant('MAX_TERMS'));
		expect(MAX_GLOSSARY_TERM_LENGTH).toBe(constant('MAX_TERM_CHARS'));
		expect(SHORT_LIST_TERMS).toBe(constant('SHORT_LIST_TERMS'));
	});

	it('sends each engine as many terms as the core does', () => {
		const body = source.slice(source.indexOf('pub fn engine_limit'));
		const arms = body.slice(0, body.indexOf('\n}'));
		const arm = (limit: string) =>
			sorted(
				(
					arms.match(
						new RegExp(
							`((?:Provider::\\w+\\s*\\|\\s*)*Provider::\\w+)\\s*=>\\s*\\{?\\s*Some\\(${limit}\\)`
						)
					)?.[1] ?? ''
				)
					.split(/\s*\|\s*/)
					.map((name) => name.trim().replace('Provider::', ''))
			);
		expect(arm('SHORT_LIST_TERMS')).toEqual([
			'Gemini',
			'LmStudio',
			'Mistral',
			'OpenAiTranscribe',
			'Qwen'
		]);
		expect(arm('MAX_TERMS')).toEqual(['GeminiTranscribe']);
		expect(glossaryEngineLimit('gemini')).toBe(SHORT_LIST_TERMS);
		expect(glossaryEngineLimit('mistral')).toBe(SHORT_LIST_TERMS);
		expect(glossaryEngineLimit('openai-transcribe')).toBe(SHORT_LIST_TERMS);
		expect(glossaryEngineLimit('qwen')).toBe(SHORT_LIST_TERMS);
		expect(glossaryEngineLimit('lmstudio')).toBe(SHORT_LIST_TERMS);
		expect(glossaryEngineLimit('gemini-transcribe')).toBe(MAX_GLOSSARY_TERMS);
	});
});
