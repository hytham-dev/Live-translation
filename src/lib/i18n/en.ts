// The English catalog, and the shape every other catalog has to match.
//
// `Messages` is `typeof en`, so a locale that is missing a key, has an extra one, or types a
// message as a string where English takes parameters fails `npm run check` — the completeness
// check issue #23 asks for is the type system, with `i18n.test.ts` as a second pass for
// anything structural typing cannot see (an empty string, a key left in English).
//
// Conventions:
//
// - Parameterised messages are functions, so word order stays the translator's decision. A
//   language that puts the count last can do so; a `{0}` placeholder could not.
// - Anything with a plural takes the count and decides for itself. English needs two forms,
//   French agrees differently, and neither is the other's business.
// - Proper nouns (Gemini, OpenAI, Voxtral, DeepL, WASAPI, F2) are repeated in every catalog
//   rather than pulled out, because deciding whether a product name is translated is exactly
//   the kind of thing a translator has to be able to decide.

export const en = {
	design: {
		geminiTranscribeSummary: 'Writes speech word for word, fillers included.',
		captions: 'Captions',
		reading: 'Reading',
		app: 'App',
		applies: 'Changes apply immediately.',
		clearFilters: 'Clear filters',
		newProfile: 'Save current setup…',
		updateProfile: 'Update with current setup',
		rename: 'Rename',
		saveName: 'Save name',
		manageProfiles: 'Manage profiles',
		desktopOnly: 'Open the desktop app to load profiles and browse saved sessions.',
		selectSession: 'Choose a session to read or export it.',
		custom: 'Custom…',
		trayOpen: 'Open window',
		trayQuit: 'Quit',
		trayStop: 'Stop session',
		trayShow: 'Show caption overlay',
		trayHide: 'Hide caption overlay',
		/** How long the session has run, after its state on the tray's status line. Whole
		 *  minutes: the tray is updated when this changes. */
		trayElapsed: (minutes: number) =>
			minutes < 60
				? `${minutes} min`
				: `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
	},
	usability: {
		hold: 'Keep finished captions (seconds)',
		holdNever: 'Keep finished captions until replaced',
		holdHint:
			'Fit window and Compact only. Stable reading keeps captions until they scroll out or the session stops.',
		pace: 'Caption updates',
		immediate: 'Immediate',
		steady: 'Steadier',
		paceHint:
			'Steadier groups partial updates every 450 ms. Completed text appears immediately. It reduces changes but cannot prevent provider corrections.',
		bright: 'Bright slide',
		dark: 'Dark slide',
		sample: 'Clear captions help everyone follow the conversation.',
		preset: 'Reading presets',
		standard: 'Standard',
		projector: 'Large room',
		contrast: 'High contrast',
		previewHint: 'Sample at your chosen text size; the actual overlay may have a different width.',
		geminiVerbatim:
			'Gemini subtitles are transcribed word for word, fillers and false starts included. Hide filler words takes them out of the overlay; the transcript keeps them.',
		profiles: 'Meeting profiles',
		profileName: 'Profile name',
		saveProfile: 'Save current setup',
		loadProfile: 'Load profile',
		deleteProfile: 'Delete profile',
		confirmDelete: 'Delete permanently',
		profileHint:
			'Saves setup, appearance and overlay position on this PC, without API keys. Load while stopped; check the selected devices before starting. Applications must be selected again.',
		profileLoaded: 'Profile loaded. Check the devices and overlay position before starting.',
		profileMissing:
			'An audio device is unavailable; the Windows default is selected. Check it before starting.',
		profileSaved: 'Profile saved.',
		chooseProfile: 'Choose a profile',
		title: 'Session title',
		saveTitle: 'Save title',
		search: 'Search titles and transcript text',
		from: 'From date',
		to: 'To date',
		dateFormat: 'YYYY-MM-DD',
		chooseDate: 'Choose a date',
		invalidDate: 'Enter a valid date: YYYY-MM-DD.',
		language: 'Caption language',
		allLanguages: 'All languages',
		unknownLanguage: 'Auto-detected / unknown',
		noMatches: 'No matching sessions.',
		titleSaved: 'Session title saved.',
		shortcuts: 'Keyboard shortcuts',
		shortcutHint: 'While the operator window is focused, outside text fields and dialogs.',
		shortcutStart: 'Start / stop session',
		shortcutOverlay: 'Show / hide overlay',
		shortcutSize: 'Increase / decrease caption size',
		shortcutDirection: 'Swap the first two favourites before starting with F2',
		shortcutPause: 'Pause / resume captions',
		shortcutMarker: 'Add a marker to the transcript while captioning',
		shortcutFind: 'Find in the transcript, on the Transcript tab',
		globalShortcuts: 'Use shortcuts while other apps are in front',
		mediaKey: 'Headset Next Track starts and stops',
		mediaKeyNote:
			'Off by default. While on, this app takes the headset/media Next Track key (media apps will not get it) and a press stops the running session, or starts whichever mode is selected here — translation or captions only — when stopped.',
		globalShortcutsNote:
			'Off by default. While a session is running or paused, these two keys also work when slides or a meeting app are in front. The app learns of these two key combinations only, nothing else you type. Start and stop stay in this window.',
		// `keys` is one combination, or a list already joined with “or”.
		globalRefused: (keys: string, count: number) =>
			`Could not register ${keys}: another app already uses ${count === 1 ? 'it' : 'them'}. The shortcuts in this window still work.`,
		listening: 'Listening — no recent audio signal',
		/** Something is playing into what is captured, yet only digital silence arrives:
		 *  `AudioLevel.silenced`. On a Mac, a refused System Audio Recording permission. */
		silenced:
			'Sound is playing, but only silence arrives — the system may be blocking this app from recording it',
		audio: 'Receiving audio',
		captions: 'Receiving captions',
		stale:
			'Audio is arriving, but no captions have arrived for 15 seconds. Check the provider and connection.',
		connecting: 'Connecting…',
		reconnecting: 'Reconnecting…',
		paused: 'Paused — capture continues, nothing is sent',
		error: 'Source stopped with an error',
		idle: 'Source stopped',
		activity: 'Live input status',
		titleHint: 'Leave blank to use the session date.'
	},
	locale: {
		/** Name of this language, written in this language, for the language selector. */
		name: 'English',
		/** BCP 47 tag used for dates, times and number formatting. */
		tag: 'en-GB',
		label: 'Interface language',
		note: 'Changes the app, not the captions.'
	},
	theme: {
		label: 'Theme',
		system: 'System',
		light: 'Light',
		dark: 'Dark',
		note: 'System follows the light or dark app mode set in Windows. The caption overlay keeps its own colours.'
	},

	// Settings › App: the operator window's own text size, a percentage of the system's.
	textSize: {
		label: 'Text size',
		standard: (percent: string) => `${percent} (default)`,
		note: 'Makes the text in this window larger or smaller, on top of the text size set in Windows (Settings > Accessibility > Text size). The caption overlay keeps its own size.'
	},

	app: {
		name: 'Live Translation & Subtitles'
	},

	// Key names as printed on this language's keyboards, joined with + the way Windows writes
	// a key combination.
	keys: {
		ctrl: 'Ctrl',
		// The system-wide keys' Control and Alt: Control on a Mac too, where `ctrl` is Command.
		control: 'Ctrl',
		alt: 'Alt',
		shift: 'Shift',
		space: 'Space',
		o: 'O',
		m: 'M',
		f: 'F',
		up: '↑',
		down: '↓',
		p: 'P',
		f2: 'F2',
		mediaTrackNext: 'Next Track'
	},

	state: {
		idle: 'Idle',
		connecting: 'Connecting',
		running: 'Live',
		reconnecting: 'Reconnecting',
		paused: 'Paused',
		error: 'Error',
		/** Shown in place of "Live" while the bundled demonstration is playing. */
		demo: 'Demo'
	},

	/** Spoken by the status region on a state change. Never drawn. */
	announce: {
		idle: 'Session idle.',
		connecting: 'Connecting to the caption engine.',
		running: 'Captions are live.',
		reconnecting: 'Connection lost — reconnecting.',
		paused: 'Captions paused. Nothing is being sent to the caption engine.',
		error: 'Session error.'
	},

	mode: {
		translate: 'Translation',
		transcribe: 'Subtitles'
	},

	source: {
		microphone: 'Room mic',
		system: 'System audio',
		both: 'Both',
		/** The microphone tile and meter while the built-in demonstration is selected. */
		demo: 'Demo audio',
		/** The source chip during a rehearsal, which plays a bundled recording. */
		sample: 'Sample'
	},

	whisper: {
		cost: 'On this computer — no API charges',
		title: 'Local transcription',
		language: 'Spoken language',
		auto: 'Detect automatically',
		languageHint:
			'Transcribe in the language being spoken. Choose a language when you know it; automatic detection works across the supported languages.',
		model: 'Model',
		tiny: 'Tiny — fastest',
		base: 'Base — balanced',
		small: 'Small — more accurate',
		turbo: 'Large v3 Turbo — Whisper’s most accurate',
		/** Cohere Transcribe 2's models, which the Cohere helper decodes on the processor. */
		'cohere-nano': 'Cohere Nano — fast and accurate, 14 languages',
		cohere: 'Cohere 2B — most accurate, 14 languages',
		/** The models' names alone, where the descriptions above would not fit. */
		names: {
			tiny: 'Tiny',
			base: 'Base',
			small: 'Small',
			turbo: 'Large v3 Turbo',
			'cohere-nano': 'Cohere Nano',
			cohere: 'Cohere 2B'
		},
		/** Under the model list when Turbo is chosen for subtitles. */
		turboHint:
			'The most accurate model, and the heaviest: it keeps up with speech on a graphics processor or a fast processor. Try it before an event.',
		/** Under the model list when a model that only transcribes (Turbo or Cohere's) is still
		 *  chosen but the engine is translation. */
		cannotTranslate: (model: string) =>
			`${model} transcribes only and cannot translate. Choose Small for translation into English.`,
		/** Under the model list when a Cohere model is chosen. */
		cohereHint:
			'Cohere Transcribe 2 knows 14 languages: English, French, German, Italian, Spanish, Portuguese, Greek, Dutch, Polish, Chinese, Japanese, Korean, Vietnamese and Arabic. It runs on the processor, faster than Whisper for the same accuracy, transcribes only and does not use the names and terms.',
		/** The local engine's name when a Cohere model runs it, where Whisper's would be. */
		cohereEngine: 'Cohere',
		/** The switch for running Whisper on the graphics processor, and the note under it. */
		graphics: 'Use the graphics processor',
		graphicsNote:
			'Faster where the computer has a suitable one; otherwise, or if it fails, Whisper runs on the processor.',
		download: 'Download model',
		/** The model's size, in megabytes. */
		sizeMb: (mb: number) => `${mb}\u00a0MB`,
		/** The pre-flight row's button on a first run: the chosen model and its size. */
		downloadSized: (model: string, mb: number) => `Download ${model} (${mb}\u00a0MB)`,
		remove: 'Remove model',
		cancel: 'Cancel download',
		ready: 'Model ready for offline transcription.',
		missing: 'Download a model before starting.',
		downloading: 'Downloading model…',
		privacy:
			'Audio is processed on this computer. Pending audio uses a temporary file, deleted when processing ends. No API charges.',
		hint: 'Whisper’s models support 99 languages. Accuracy and processing speed vary by language and computer.',
		processing: 'Finishing the transcript…',
		pending: 'Audio waiting to be processed',
		discard: 'Discard remaining audio',
		discardConfirm:
			'Discard the remaining audio? Captions already produced will be kept, but the transcript will be incomplete.',
		/** Announced once a discard is confirmed, while the core stops working through it. */
		discarding: 'Discarding the remaining audio…',
		/** Where the latest local session decodes, under the graphics switch. `device` is the
		 *  graphics processor's name from its driver, absent on a Mac. */
		engineGraphics: (device?: string) =>
			device
				? `Latest session: graphics processor (${device}).`
				: 'Latest session: graphics processor.',
		engineProcessor: 'Latest session: processor.',
		/** The graphics processor was switched on but could not be used; the driver's or the
		 *  helper's own words follow, untranslated. */
		engineFallback:
			'The graphics processor could not be used, so Whisper decodes on the processor. What it reported:',
		/** The engine row's reason on a processor the build cannot run on; `missing` lists the
		 *  absent instruction sets, e.g. "AVX, AVX2". */
		cpuUnsupported: (missing: string) =>
			`Not available on this processor (it lacks ${missing}). The other engines still work.`,
		/** The same engine running its translate task: English captions from any of its
		 *  languages. */
		translateTitle: 'Local translation into English',
		translateLanguageHint:
			'The language Whisper translates from. Choose it when you know it; automatic detection works across the supported languages.',
		translateHint:
			'Translates speech in any of the 99 supported languages into English only. Choose Small: Tiny and Base translate poorly.'
	},
	engine: {
		whisper: 'Whisper',
		'whisper-translate': 'Whisper',
		lmstudio: 'LM Studio',
		gemini: 'Gemini',
		'gemini-transcribe': 'Gemini',
		openai: 'OpenAI',
		'openai-transcribe': 'OpenAI',
		mistral: 'Voxtral',
		deepl: 'DeepL',
		qwen: 'Qwen',
		ondevice: 'Built-in demo'
	},

	language: {
		searchHint: 'Type a name or code. Use ↑/↓ to browse; Tab to pin the active language.',
		favourites: 'Favourites',
		all: 'All languages',
		noMatches: 'No matching languages.',
		second: 'Second caption language',
		secondNone: 'None',
		secondHint:
			'Captions in both languages at once. Each source runs a second translation session, so this doubles the cost.',
		pin: (language: string) => `Pin ${language}`,
		unpin: (language: string) => `Unpin ${language}`,
		unsupported: (engine: string, language: string) =>
			`${engine} does not support ${language} — choose another language.`,
		/** In place of the second-language picker, for the engine that writes English only. */
		englishOnly: 'Whisper translates into English only, so there is no second caption language.',
		/** Target-language chip when the engine detects the spoken language itself. */
		auto: 'Auto',
		/** Target-language chip once an auto-detecting engine has reported the spoken language. */
		detected: (name: string) => `Auto · ${name}`
	},

	provider: {
		vendor: {
			whisper: 'On this computer',
			'whisper-translate': 'On this computer',
			lmstudio: 'LM Studio',
			gemini: 'Google Gemini',
			'gemini-transcribe': 'Google Gemini',
			openai: 'OpenAI',
			'openai-transcribe': 'OpenAI',
			mistral: 'Mistral Voxtral',
			deepl: 'DeepL',
			qwen: 'Qwen LiveTranslate',
			ondevice: 'Built-in demo'
		},
		/** Shown in the mono face under the vendor. Model ids are not translated; the
		 *  demonstration has no model, so it describes itself instead. */
		model: {
			whisper: 'Whisper or Cohere Transcribe',
			'whisper-translate': 'Whisper · into English only',
			lmstudio: 'Whisper + local model',
			ondevice: 'Bundled sample · deterministic'
		},
		/** One line under DeepL in the engine picker: why an operator might choose it. */
		deeplNote:
			'Experimental, not yet tried in a live session. Known for its translation quality; provider based in the EU. Needs a paid DeepL API plan (Growth or higher).',
		lmstudioNote:
			'Transcribes on this computer with Whisper, then translates the text with a model in LM Studio. Start the LM Studio local server and load a translation model first; caption text goes only to the server address below.',
		lmstudioBaseUrl: 'LM Studio server address',
		lmstudioModel: 'Model',
		lmstudioModelHint: 'Loaded model',
		/** Under the spoken-language choice, for OpenAI's subtitles. */
		openaiLanguageHint:
			'Sent to OpenAI as a hint to the language spoken. Choose it when you know it; with automatic detection, OpenAI recognises the language itself.',
		/** Under the spoken-language choice, for Mistral's subtitles. */
		mistralLanguageHint:
			'Sent to Mistral as a hint to the language spoken. Choose it when you know it; with automatic detection, Voxtral recognises the language itself.',
		costNote: {
			whisper:
				'Audio is processed on this computer. Pending audio uses a temporary file, deleted when processing ends. No API charges.',
			'whisper-translate':
				'Audio is processed on this computer. Pending audio uses a temporary file, deleted when processing ends. No API charges.',
			lmstudio:
				'Audio is transcribed on this computer. Caption text goes to the LM Studio server you configured — on this computer by default. No API charges.',
			gemini:
				'Gemini: input billed on wall clock, output only while it translates — pauses and slide changes lower this.',
			'gemini-transcribe':
				'Gemini: audio in is billed on wall clock, transcript text only while someone is speaking.',
			openai:
				'OpenAI: audio in and text out are billed per minute for as long as the stream stays open.',
			'openai-transcribe':
				'OpenAI: audio in is billed per minute for as long as the stream stays open, pauses included.',
			mistral:
				'Voxtral: billed per minute of audio streamed, for as long as the session stays open.',
			deepl:
				'DeepL: speech hours included in your paid API plan are used first; the rate is the reported price per extra hour of audio streamed.',
			qwen: 'Qwen: Singapore Model Studio pricing per audio input and text output token; server-side speech detection skips silence.',
			ondevice:
				'Bundled demonstration: no live audio is captured, no service is contacted, and nothing is billed.'
		}
	},

	cost: {
		/** Appended to a published rate: "$3.06" + "/hr". */
		perHour: '/hr',
		free: 'Free',
		twoLanguages: '×2 languages',
		estimate: 'Est. cost',
		twoSources: '×2 sources'
	},

	/** The spending guard for cloud engines (`spendingGuard.ts`): its choices in Settings › App
	 *  and the notices it puts above the stage. */
	guard: {
		heading: 'Cloud spending',
		idlePause: 'Pause when nothing has been captioned for',
		costWarning: 'Tell me when the estimated cost passes',
		durationWarning: 'Tell me when a session has run for',
		never: 'Never',
		minutes: (n: number) => `${n} minutes`,
		hours: (n: number) => (n === 1 ? '1 hour' : `${n} hours`),
		note: 'Cloud engines only: local transcription and the built-in demo cost nothing. The pause is the ordinary Pause, so the session, its clock and the transcript stay as they are. The warnings never stop anything.',
		idlePaused: (minutes: number) =>
			`Paused: nothing was captioned for ${minutes} minutes. Nothing is sent or billed until you resume.`,
		costPassed: (amount: string) =>
			`The estimated cost of this session has passed ${amount}. It is still running.`,
		durationPassed: (hours: number) =>
			hours === 1
				? 'This session has been running for an hour. It is still running.'
				: `This session has been running for ${hours} hours. It is still running.`,
		resume: 'Resume',
		dismiss: 'Dismiss',
		/** Puts the paused suggestion on the overlay, from the idle-pause notice. */
		showNotice: (text: string) => `Show “${text}” on the overlay`
	},

	applications: {
		recovery:
			'Capture of the selected application stopped. Select it again after it closes or restarts. Other system audio is never selected automatically.',
		mode: 'System capture',
		output: 'All audio on the selected output',
		application: 'One application',
		choose: 'Select an application',
		unsupported:
			'Application capture requires Windows build 20348 or later. Choose all output audio explicitly to use that mode.',
		hint: 'Captures the selected application and its child processes, including its notifications. A browser selection may include multiple tabs.',
		missing: 'Application unavailable — select it again',
		empty: 'No accessible application windows found. Open the application and refresh.',
		reselect: 'Stop and select an application'
	},
	devices: {
		refresh: 'Refresh devices',
		refreshing: 'Refreshing devices…',
		output: 'System audio output',
		missing: 'Selected device unavailable',
		retry: 'Stop and retry session',
		fallback: 'Stop and retry with default device',
		recovery:
			'A capture device failed. Retrying ends the current session, including any source still running, and starts a new session. Your transcript is kept.',
		idleFallback:
			'A saved audio device is unavailable. The next session will use the Windows default.'
	},
	/** The banner that continues a cloud source with offline Whisper after it ended mid-session
	 *  (`SourceFallbackBanner.svelte`, #248). */
	fallback: {
		region: 'Continue the session',
		ended: (source: string, engine: string) => `${source}: ${engine} stopped captioning.`,
		reconnecting: (source: string, engine: string) =>
			`${source}: ${engine} has been reconnecting for 30 seconds. It keeps trying until you choose.`,
		whisper: (engine: string) => `Continue with offline ${engine}`,
		spoken: 'Continue in the spoken language',
		keepsEnglish: 'Offline Whisper will keep translating into English.',
		cannotTranslate: (engine: string, language: string) =>
			`Offline ${engine} cannot translate into ${language}: captions will continue in the spoken language.`,
		modelCannotTranslate: (model: string) =>
			`${model} cannot translate: captions will continue in the spoken language.`,
		bothSources: 'Both sources continue with it.',
		switching: 'Switching engine…',
		continued: (source: string, engine: string) => `${source} continues with ${engine}.`,
		/** The marker put in the transcript at the switch, in the interface language of the
		 *  moment. */
		marker: (source: string, engine: string) => `${source}: ${engine} from here`,
		/** The engine's name inside the sentences above. */
		offline: (engine: string) => `offline ${engine}`,
		notNow: 'Not now'
	},
	rail: {
		locked: 'Session locked',
		lockedNote: 'Stop the session to change any of these.',
		demoNote: 'A bundled demonstration is playing — no microphone or system audio is captured.',
		rehearsalNote: 'A sample recording is playing — nothing in the room is being captured.',
		chip: {
			mode: 'Mode',
			source: 'Source',
			roomReads: 'Room reads',
			engine: 'Engine'
		},
		arriving: 'Audio arriving',
		stop: 'Stop captions',
		stopping: 'Stopping…',
		pause: 'Pause',
		resume: 'Resume',
		pauseNote:
			'Paused: the caption engine is disconnected and nothing is billed. The meters keep showing the room.',

		step: {
			whatToShow: 'What to show',
			whereFrom: 'Where the audio comes from',
			engine: 'Engine',
			/** Step 04's heading, which asks a different question per mode. */
			roomReads: 'The room reads',
			demoLanguage: 'Demo language',
			spokenLanguage: 'Spoken language'
		},

		translate: {
			title: 'Live translation',
			desc: 'Speech is detected and translated into the language the room reads.'
		},
		transcribe: {
			title: 'Subtitles',
			desc: 'Transcribe speech locally with Whisper or Cohere, or in the cloud with Voxtral, Gemini or OpenAI. Export as text, Markdown, SRT or VTT.'
		},

		sourceHint:
			'System audio captures apps playing through the selected output — Zoom, Teams, a browser tab, a media player.',
		/** With Both sources: a switch to leave out the room microphone's copy of a call played
		 *  through the room's loudspeakers, and the note under it. */
		dropMicEcho: 'Leave out the call heard by the room mic',
		dropMicEchoNote:
			'For a call on the room’s loudspeakers: a mic line repeating what the system audio just said is left out, so it is not captioned twice. Finished mic lines reach the transcript a few seconds later while the call is sounding. Not needed with headphones.',
		demoSourceHint:
			'Uses a bundled deterministic sample. Choose Whisper, Voxtral or Gemini for live microphone or system-audio subtitles.',
		micDevice: 'Microphone device',
		systemDefault: 'System default',
		/** In place of `systemDefault` when the system lists no microphone at all. */
		noMicrophone: 'No microphone found',
		/** Appended to the name of the device Windows would pick on its own. */
		isDefault: (name: string) => `${name} (default)`,
		preferHeadset: 'Prefer a headset microphone',
		preferHeadsetNote:
			'On by default. With System default chosen above, a connected headset (Poly, Jabra, Bluetooth hands-free…) is used instead of the on-board microphone. A microphone you pick yourself always wins, and if the headset disconnects the session falls back to the system default.',
		/** Names the headset System default will open, under the microphone picker. */
		preferHeadsetChosen: (name: string) => `Headset preferred: ${name} will be used.`,

		/** Step 04 with Gemini Transcribe, under its spoken-language picker. */
		geminiLanguageHint:
			'Gemini writes subtitles in the language being spoken. Choose it when you know it, to steady short sentences. Automatic detection follows a speaker who changes language.',
		flipHint: 'Swap the first two favourites before starting with',
		demoLanguageHint:
			'Choose the bundled demonstration language. This mode demonstrates the overlay and export; it does not listen to the room.',

		/** Step 04: the names and terms the engine is asked to favour for the session. */
		glossary: {
			heading: 'Names and terms',
			summary: (n: number) => (n === 0 ? 'None' : n === 1 ? '1 entry' : `${n} entries`),
			hint: (engine: string) =>
				`${engine} favours these spellings: speaker names, institutions, acronyms, jargon. One name or term per entry. Applies from the next Start.`,
			whisperLimit:
				'Whisper reads the list as a short prompt: from a few dozen entries on, only the first ones count, so put the most important at the top.',
			/** In place of the two notes above when a Cohere model runs the local engine. */
			engineLimit: (engine: string, limit: number) =>
				`${engine} is sent the first ${limit} entries: put the most important at the top.`,
			importHint:
				'To add many at once, paste several lines into the field or import a .txt or .csv file: one name or term per line, the first column of a spreadsheet.',
			cohereIgnores:
				'Cohere does not read names and terms: the list stays saved for the other engines and Whisper’s models.',
			count: (n: number, max: number) => `${n} of ${max} entries.`,
			empty: 'No names or terms yet.',
			add: 'Add a name or term',
			addButton: 'Add',
			remove: (term: string) => `Remove “${term}”`,
			added: (term: string) => `“${term}” added.`,
			removed: (term: string) => `“${term}” removed.`,
			search: 'Find in the list',
			noMatch: 'No entry matches.',
			importFile: 'Import from file…',
			exportFile: 'Export…',
			exportName: 'names-and-terms.txt',
			clear: 'Clear all',
			clearConfirm: (n: number) => (n === 1 ? 'Remove the entry' : `Remove all ${n} entries`),
			cancel: 'Cancel',
			cleared: 'The list is empty.',
			imported: (added: number, duplicate: number, length: number, full: number) =>
				[
					added === 1 ? '1 entry added.' : `${added} entries added.`,
					duplicate ? `${duplicate} already in the list.` : '',
					length ? `${length} longer than the limit, left out.` : '',
					full ? `${full} did not fit: the list is full.` : ''
				]
					.filter(Boolean)
					.join(' '),
			importFailed: 'The file could not be read. Choose a text or CSV file.',
			exported: (path: string) => `List saved to ${path}.`,
			exportFailed: 'The list could not be saved.',
			problem: {
				length: (max: number) => `An entry can be at most ${max} characters long.`,
				duplicate: (term: string) => `“${term}” is already in the list.`,
				full: (max: number) => `The list holds up to ${max} names and terms. Remove one first.`
			}
		}
	},

	settings: {
		heading: 'Settings',
		openLabel: 'Open settings',
		closeLabel: 'Close settings',
		appearance: 'Caption appearance',
		/** Says where to look while choosing. The stand-in caption the overlay shows in
		 *  placement mode is set in whatever is chosen here, so placement is the preview. */
		appearanceNote:
			'Place the overlay to judge these on the projector — the stand-in caption is set in what you choose here.'
	},

	history: {
		stored: 'Transcript history is saved locally until you delete it.',
		heading: 'Transcript history',
		enable: 'Automatically save sessions locally',
		captionLog: 'Auto-save a plain-text captions log',
		captionLogNote:
			'On by default. Each session appends finished lines (source and translation) to a timestamped .txt file in your export folder, or Documents/LiveTranslation. No audio is saved.',
		captionLogFailed: 'The captions log could not be written.',
		privacy:
			'Off by default. Saves finalized lines from now on. Turning this off keeps existing sessions; delete them here. No audio is saved.',
		retry: 'Retry saving',
		refresh: 'Refresh',
		empty: 'No saved sessions yet.',
		failed: 'Transcript history could not be updated.',
		/** In front of a failed copy, export, rename or delete; `failed` is for the listing. */
		actionFailed: 'The last action on this session did not complete.',
		auto: 'Auto-detected speech',
		sameLanguage: 'Same-language captions',
		unfinished: 'In progress or interrupted · duration through last save',
		unreadable: 'Unreadable session',
		delete: 'Delete',
		confirmDelete: 'Delete permanently',
		cancel: 'Cancel',
		copy: 'Copy transcript',
		copied: 'Transcript copied.',
		fullTranscript: 'Saved transcript',
		selectAll: 'Select all shown',
		select: (name: string) => `Select ${name}`,
		selected: (n: number) =>
			n === 0 ? 'None selected' : n === 1 ? '1 session selected' : `${n} sessions selected`,
		clearSelection: 'Clear selection',
		deleteSelected: 'Delete selected',
		confirmDeleteSelected: (n: number) =>
			n === 1 ? 'Delete 1 session permanently' : `Delete ${n} sessions permanently`,
		selectionFormat: 'Export format for the selection',
		saveSelected: 'Save selected to a folder…',
		deletedMany: (n: number) => (n === 1 ? '1 session deleted.' : `${n} sessions deleted.`),
		savedMany: (n: number, folder: string) =>
			n === 1 ? `1 transcript saved to ${folder}` : `${n} transcripts saved to ${folder}`,
		skipped: (n: number) =>
			n === 1
				? '1 session skipped: unreadable, or without the timing subtitles need.'
				: `${n} sessions skipped: unreadable, or without the timing subtitles need.`,
		/** In front of the first failure of a batch, in place of `actionFailed`. */
		batchFailed: (failed: number, total: number) =>
			`${failed} of ${total} selected sessions did not complete.`
	},
	overlayControls: {
		stable: 'Stable reading',
		cleanSpeech: 'Hide filler words',
		cleanSpeechHint: 'Overlay only. The transcript keeps the original text.',
		showOriginal: 'Show the original speech under translations',
		showOriginalHint:
			'A smaller line under each translated caption, for people following the speaker’s own language. Translation only; not in Stable reading.',
		fillerWords: {
			heading: 'Words to hide',
			hint: 'A listed word is hidden wherever it stands on its own, whatever it means there. Words such as “like”, “well” or “so” often carry meaning, so adding them can remove real content.',
			empty: 'The list is empty, so nothing is hidden.',
			add: 'Add a word',
			addButton: 'Add',
			remove: (word: string) => `Remove “${word}”`,
			reset: 'Reset to defaults',
			added: (word: string) => `“${word}” added.`,
			removed: (word: string) => `“${word}” removed.`,
			restored: 'Default words restored.',
			problem: {
				phrase: 'Add one word at a time. Phrases are not supported.',
				characters:
					'Use letters and numbers. Hyphens and apostrophes can only join parts of a word.',
				length: (max: number) => `A word can be at most ${max} characters long.`,
				duplicate: (word: string) => `“${word}” is already in the list.`,
				full: (max: number) => `The list holds up to ${max} words. Remove one first.`
			}
		},

		heading: 'Overlay',
		captionStyle: 'Caption style',
		captionSize: 'Caption size',
		smaller: 'Smaller captions',
		larger: 'Larger captions',
		captionLayout: 'Caption layout',
		fitWindow: 'Fit window',
		compact: 'Compact',
		captionWidth: 'Line width',
		narrower: 'Shorter caption lines',
		wider: 'Longer caption lines',
		captionFace: 'Caption typeface',
		faceDefault: (label: string) => `${label} (default)`,
		captionColour: 'Caption colour',
		scrimColour: 'Backing colour',
		// The quick-pick colours, named for a screen reader.
		swatch: {
			white: 'White',
			paleYellow: 'Pale yellow',
			mint: 'Mint',
			paleBlue: 'Pale blue',
			charcoal: 'Charcoal',
			black: 'Black',
			green: 'Dark green',
			navy: 'Navy'
		},
		scrimOpacity: 'Backing strength',
		weakerScrim: 'Weaker backing behind the captions',
		strongerScrim: 'Stronger backing behind the captions',
		contrast: (ratio: string) => `Contrast ${ratio}:1`,
		contrastOk: 'Readable over a bright slide and a dark one.',
		contrastLow: (step: string, target: string) =>
			`${step} falls below ${target}:1 over a bright or a dark slide.`,
		contrastStep: {
			live: 'The live caption',
			final: 'A finished line',
			label: 'The speaker label',
			lead: 'The previous line trailing in'
		},
		reset: 'Reset',
		resetLabel: 'Reset the overlay to how it looks by default',
		move: 'Move overlay',
		done: 'Done',
		moveLabel: 'Move overlay',
		moveDoneLabel: 'Finish moving the overlay',
		show: 'Show overlay',
		hide: 'Hide overlay',
		showLabel: 'Show the overlay',
		hideLabel: 'Hide the overlay',
		// The overlay's report that its rows are drawn smaller than the size above, or not at
		// all. The visible notice gives the size; the announcement does not, since a resize
		// changes it without anything worth interrupting for.
		fit: {
			smaller: (size: number, rows: number) =>
				rows === 1
					? `Drawn at ${size} px: the overlay is too shallow for this size.`
					: `Drawn at ${size} px: the overlay is too shallow for ${rows} rows at this size.`,
			smallerAnnounce: (rows: number) =>
				rows === 1
					? 'Captions are drawn smaller than chosen: the overlay is too shallow.'
					: `Captions are drawn smaller than chosen: the overlay is too shallow for ${rows} rows.`,
			noRoom: (rows: number) =>
				rows === 1
					? 'No room for captions: the overlay is too shallow.'
					: `No room for captions: the overlay is too shallow for ${rows} rows.`,
			originalHidden: 'The original speech is hidden to leave room for the translations.',
			action: (move: string, snap: string) => `${move}, then ${snap}, gives them room.`
		}
	},

	/** A notice on the overlay in place of the captions, for a break (`overlayNotice.ts`). */
	overlayNotice: {
		openLabel: 'Show a notice on the overlay…',
		heading: 'Notice on the overlay',
		field: 'Notice text',
		suggestions: 'Suggestions',
		/** What a preset says on the overlay. */
		presets: {
			paused: 'Captions paused',
			backSoon: 'Back soon',
			shortBreak: 'Short break'
		},
		show: 'Show notice',
		clear: 'Clear notice',
		untilCaptions: 'Remove it when captions resume after a pause',
		hint: 'Replaces the captions on the overlay with this one line. It is not written to the transcript or sent to Zoom, and it goes when the session stops.',
		/** Under the overlay controls, and said by the status region, while one is showing. */
		showing: (text: string) => `The overlay shows “${text}” instead of captions.`,
		cleared: 'The overlay shows captions again.'
	},

	/** Named overlay placement presets (`overlayPresets.ts`) for one-click switching between
	 *  displays or room layouts. */
	overlayPresets: {
		heading: 'Saved positions',
		saveCurrent: 'Save position…',
		nameLabel: 'Position name',
		namePlaceholder: 'e.g. Projector bottom',
		save: 'Save',
		cancel: 'Cancel',
		remove: (name: string) => `Remove “${name}”`,
		applied: (name: string) => `Overlay moved to “${name}”.`,
		saved: (name: string) => `Position “${name}” saved.`,
		removed: (name: string) => `Position “${name}” removed.`,
		limit: (max: number) => `Up to ${max} saved positions. Remove one first.`
	},

	window: {
		heading: 'Window',
		minimizeToTray: 'Minimize to tray',
		keepRunning: 'Keep running in the tray when I close this window',
		keepRunningNote:
			'Off by default, so the close button quits as usual. With it on, closing leaves the session captioning and the tray icon is how you get back.',
		needsDesktop: 'Needs the desktop app — a browser preview has no tray.'
	},

	support: {
		heading: 'Support development',
		/** Issue #180's copy. Says plainly that paying changes nothing in the app. */
		note: 'If this app is useful to you, you can help fund its development. Supporting is entirely optional and does not unlock additional features.',
		link: 'Buy me a coffee',
		opensInBrowser: ' (opens in your browser)',
		/** The idle stage's credit line, in front of the support link. */
		madeBy: (name: string) => `Made by ${name}`
	},

	/** The new-version notice for copies installed from GitHub (issue #217): one line on the
	 *  start screen and a section of Settings › App. Never a dialog, a badge or a reminder. */
	updates: {
		heading: 'Updates',
		/** The notice, with the version as `X.Y.Z`. */
		available: (version: string) => `Version ${version} is available`,
		/** Opens the release page in the browser; `support.opensInBrowser` follows for a screen
		 *  reader. */
		releaseNotes: 'Release notes',
		/** Hides the notice until a newer version is released. */
		notNow: 'Not now',
		/** The one-line question, from the second launch on, until it is answered. */
		ask: 'Check for new versions? This asks GitHub once a day.',
		turnOn: 'Turn on',
		noThanks: 'No thanks',
		/** The switch in Settings › App. */
		toggle: 'Check for new versions',
		toggleNote:
			'Asks GitHub once a day whether a newer release exists, and says so here and on the start screen. Nothing is downloaded or installed, and the request carries only the app’s name and version.',
		lastChecked: (when: string) => `Last checked: ${when}`,
		notChecked: 'Not checked yet'
	},

	/** Captions in Zoom: the toolbar's Zoom button and the dialog it opens. Zoom's own menu
	 *  names (Show Captions, Set up manual captioner) are as the operator's Zoom client prints
	 *  them in this language. */
	zoom: {
		/** The toolbar button's visible label. */
		button: 'Zoom captions',
		title: 'Captions in Zoom',
		/** The toolbar button's accessible name while sharing is on; `state` is one of `state`. */
		buttonLabel: (state: string) => `Zoom captions: ${state}`,
		/** Beside the button's status dot, and in its accessible name. */
		state: {
			sharing: 'sharing',
			waiting: 'waiting',
			refused: 'refused',
			unreachable: 'unreachable'
		},
		close: 'Close',
		intro:
			'Shows these captions in Zoom’s own caption bar; attendees turn them on in Zoom. Only caption text is sent — audio capture is unchanged.',
		steps: {
			settings:
				'In Zoom’s web settings, turn on Manual captioning and allow the caption API token for third-party services.',
			meeting:
				'In the meeting, the host or a co-host chooses Show Captions › Set up manual captioner › Copy the API token.',
			paste: 'Paste it here and start sharing.'
		},
		/** Opens the setup guide, which is in English, in the browser. */
		guide: 'Step-by-step setup guide',
		link: 'Caption link (API token)',
		showLink: 'Show link',
		hideLink: 'Hide link',
		linkHint:
			'Treated like a password: kept only until the app closes, never saved in setups or profiles.',
		language: 'Caption language',
		sources: 'Share captions from',
		origin: {
			microphone: 'Room (microphone)',
			system: 'Remote (system audio)'
		},
		privacy: 'Sharing sends caption text to Zoom, even when captions are made on this PC.',
		/** The status line's live part: it changes with the state, never with a count. */
		status: {
			off: 'Not sharing.',
			sharing: 'Sharing with Zoom.',
			waiting: 'Zoom says the meeting has not started yet. Captions will appear once it has.',
			refused: 'Zoom refused this link. It may have expired: copy a new API token.',
			unreachable: 'Cannot reach Zoom. Trying again with each new caption.'
		},
		sent: (n: number) => (n === 1 ? '1 caption sent.' : `${n} captions sent.`),
		dropped: (n: number) =>
			n === 1
				? '1 caption was skipped because it could not be delivered in time.'
				: `${n} captions were skipped because they could not be delivered in time.`,
		start: 'Start sharing',
		stop: 'Stop sharing',
		test: 'Send test caption',
		/** What the test sends to everyone in the meeting. */
		testCaption: 'Test caption from Live Translation.',
		/** The overlay's own show/hide, offered here for captioning Zoom only. */
		showOnScreen: 'Show captions on this screen too',
		showOnScreenNote:
			'Turn off to caption Zoom only: the overlay stays hidden until you show it again.'
	},

	stage: {
		browserBanner: {
			before: 'Running in a browser without the Tauri runtime — controls are disabled. Launch with',
			command: 'npm run tauri dev',
			after: 'for audio capture, translation, and subtitles.'
		},
		view: {
			label: 'Stage view',
			live: 'Live',
			transcript: 'Transcript'
		},
		onScreen: 'On screen now',
		newestLast: 'Newest at the bottom',
		twoSpeakers: 'Two speakers · newest at the bottom',
		origin: {
			microphone: 'Room',
			system: 'Remote',
			demo: 'Demo'
		},
		originSub: {
			microphone: 'mic',
			system: 'system',
			demo: 'sample'
		},
		waitingTranslation: 'Translated captions will appear here and on the overlay.',
		waitingSubtitles: 'Live subtitles will appear here and on the overlay.',
		waitingDemo: 'Demonstration subtitles will appear here and on the overlay.'
	},

	preflight: {
		kicker: 'Pre-flight',
		heading: 'Ready when you are',
		headingBlocked: 'Before you start',
		intro:
			'The checks below, then Start at the top of the window. Everything on the left locks while captions are running, so nothing can be changed by accident mid-session.',

		demoRow: {
			title: 'Built-in demo · no key needed',
			checking: 'Checking the bundled demonstration…',
			/** The core names the readiness state; these word it. Kept here rather than in
			 *  `ondevice/mod.rs` so the French interface does not read them in English. */
			ready:
				'Ready — bundled sample captions can demonstrate the overlay without a microphone, account, key, language pack, or network.',
			checkFailed: 'The bundled demonstration could not be checked.'
		},

		audio: {
			/** Row title: names whatever is being checked. */
			title: {
				microphone: 'Room mic',
				system: 'System audio',
				both: 'Audio',
				demo: 'Demo audio'
			},
			/** What was heard, in the past tense, once a test has confirmed it. */
			heard: {
				microphone: 'The room mic was picking up sound',
				system: 'System audio was receiving sound',
				both: 'Both the room mic and system audio were receiving sound',
				demo: 'Bundled sample is ready — no microphone is opened'
			},
			/** The same fact in the present tense, while the test is still running. English
			 *  used to reach this by replacing "was" with "is"; that does not survive
			 *  translation, so both tenses are written out. */
			hearing: {
				microphone: 'The room mic is picking up sound — stop the test when you are satisfied',
				system: 'System audio is receiving sound — stop the test when you are satisfied',
				both: 'Both the room mic and system audio are receiving sound — stop the test when you are satisfied',
				demo: 'Bundled sample is ready — no microphone is opened'
			},
			listening: 'Listening — say something into the mic or play some audio',
			silenced:
				'Sound is playing, but only silence arrives — the system may be blocking this app from recording it',
			unchecked: 'Not checked yet — audio is only monitored during a test or a running session',
			/** Replaces `unchecked` while system capture is set to one application and none is
			 *  usable: Start and Test audio wait for it, and a disabled button says nothing. */
			chooseApplication: 'Choose an application under Where the audio comes from — Start needs one',
			test: 'Test audio',
			retest: 'Re-test',
			stopTest: 'Stop test'
		},

		echo: {
			/** With Both sources: a reminder that a call on loudspeakers reaches the room mic
			 *  too, and the switch that leaves out its copy (the source step's `dropMicEcho`). */
			title: 'Loudspeakers?',
			off: 'If the call plays through loudspeakers, the room mic hears it too and each line is captioned twice. Leave out the call heard by the room mic — not needed with headphones.',
			on: 'The call heard by the room mic will be left out. Finished mic lines reach the transcript a few seconds later while the call is sounding.',
			action: 'Leave out the call'
		},

		overlay: {
			title: 'Overlay placement',
			placed: 'Placed — captions will appear where you locked them',
			unplaced: 'Not placed yet — captions will sit bottom-centre on this display',
			place: 'Move overlay',
			adjust: 'Move overlay',
			done: 'Done',
			placeLabel: 'Move overlay',
			adjustLabel: 'Move overlay',
			doneLabel: 'Finish placing the overlay'
		},

		cost: {
			title: 'Running cost',
			billed: 'Billed per minute of streamed audio, for as long as the session is open',
			free: 'Built into the app — nothing is billed'
		},

		start: {
			translate: 'Start translating',
			subtitles: 'Start subtitles',
			demo: 'Start demo subtitles',
			starting: 'Starting…'
		},
		rehearse: {
			action: 'Rehearse',
			hint: 'Plays a bundled sample recording through the live pipeline — no microphone needed.',
			demoHint: 'Start demo subtitles already runs the bundled demonstration.'
		},
		privacy: {
			memoryOnly: 'Transcript is held in memory until you save it.',
			spoolFailing:
				'Transcript is held in memory until you save it. Its local recovery copy is failing.',
			spooled: 'Transcript is held in memory and spooled locally until you save it.',
			demo: 'The bundled demo stays entirely inside the app.',
			cloud: (vendor: string) => `Nothing leaves the machine except audio to ${vendor}.`
		}
	},

	key: {
		title: (name: string) => `${name} key`,
		saved: 'Saved in Windows Credential Manager · read only by the Rust core',
		desc: {
			before: 'Stored in Windows Credential Manager, used only from the Rust core. Needs access to',
			after: '.'
		},
		/** Under the DeepL key field: Voice is not on DeepL's free API. */
		deeplPlan:
			'DeepL Voice needs a paid DeepL API plan (Growth or higher): free API keys, which end in :fx, are refused.',
		getKey: 'Get a key',
		opensInBrowser: ' (opens in your browser)',
		placeholder: (name: string) => `Paste your ${name} API key`,
		save: 'Save',
		saving: 'Saving…',
		replace: 'Replace',
		remove: 'Remove',
		cancel: 'Cancel',
		/** Asked before Remove deletes a stored key. */
		removePrompt: {
			title: (name: string) => `Remove the ${name} key?`,
			body: (name: string) =>
				`The ${name} key will be deleted from Windows Credential Manager. To use this engine again, you will have to paste the key again.`,
			confirm: 'Remove key',
			cancel: 'Keep key'
		}
	},

	transcript: {
		heading: 'Transcript',
		jumpToLatest: 'Jump to latest',
		copy: 'Copy',
		copyRange: 'What to copy',
		/** A copy window in minutes; 0 is the whole transcript. */
		copyWindow: (minutes: number) => (minutes ? `Last ${minutes} minutes` : 'Whole transcript'),
		copied: (minutes: number) =>
			minutes ? `Copied the last ${minutes} minutes.` : 'Copied the whole transcript.',
		inProgress: 'Still being spoken',
		lines: (n: number) => (n === 1 ? '1 line' : `${n} lines`),
		unsaved: 'Unsaved',
		saved: 'Saved',
		/** Beside the save badge for as long as background saving keeps failing. */
		recoveryFailing: 'Recovery copy failing',
		historyFailing: 'History not saving',
		saveAs: 'Save as…',
		format: 'Export format',
		plainText: 'Plain text',
		includeOriginal: 'Include original speech',
		markersNeedFormat: 'Choose text, Markdown or WebVTT to save markers.',
		noTiming: 'This recovered transcript has no timing. Save it as text or Markdown.',
		clear: 'Clear',
		confirmClear: 'Discard unsaved lines?',
		savedTo: 'Saved to',
		savedAnnouncement: (path: string) => `Transcript saved to ${path}`,
		staleBefore: 'Lines added since the save to',
		staleAfter: 'are not on disk yet.',
		longSession: (threshold: number) =>
			`This is a long session and none of it has been saved since it grew past ${threshold} lines. Nothing is being dropped, but save it now so a crash cannot take it.`,
		/** Find in the transcript reader. */
		find: {
			open: 'Find',
			field: 'Find in the transcript',
			/** The match count beside the field, and what the status region says. */
			count: (current: number, total: number) =>
				total === 0 ? 'No matches' : `${current} of ${total}`,
			previous: 'Previous match',
			next: 'Next match',
			close: 'Close find'
		},
		emptyTranslate: 'Finalized translations collect here, ready to export in your chosen format.',
		emptySubtitles: 'Finalized subtitles collect here, ready to export in your chosen format.',
		side: {
			microphone: 'Room',
			system: 'Remote'
		},
		recovery: {
			title: 'Keep a local recovery copy while captioning',
			note: 'Writes the finalized lines to this PC every few seconds so a crash or a power cut cannot take the session. Never leaves the machine, holds no audio and no API key, and is deleted as soon as you save, clear, or switch this off.',
			needsDesktop: 'Needs the desktop app — a browser preview has nowhere to write it.'
		}
	},

	/** The operator's markers in the transcript: a talk starting, a speaker's name. */
	marker: {
		add: 'Add marker',
		addLabel: 'Add a marker to the transcript',
		field: 'Marker text (optional)',
		placeholder: 'Talk 2 starts',
		hint: 'Leave it blank for a numbered section break. Markers are saved and exported with the transcript, but never shown on the overlay.',
		confirm: 'Add',
		cancel: 'Cancel',
		/** A marker left blank, by its number in the document; also what the saved file says. */
		section: (n: number) => `Section ${n}`,
		/** Said by the status region once a marker is in. */
		added: (title: string, time: string) => `Marker added at ${time}: ${title}`
	},

	// What the saved file says. Issue #23 puts the transcript's headings in the interface
	// language: an operator working in French is writing a French document, and the file is
	// the part of this app that leaves the machine.
	export: {
		title: 'Live captions transcript',
		original: 'Original',
		origin: {
			microphone: 'Room',
			system: 'Remote'
		}
	},

	prompt: {
		unsaved: {
			title: 'Save this transcript before closing?',
			sessionEnded: 'The session has been stopped and the last captions collected.',
			markersOnly: 'Closing without saving will discard your transcript markers.',
			body: (lines: number) =>
				lines === 1
					? '1 line has not been saved. Closing without saving discards it.'
					: `${lines} lines have not been saved. Closing without saving discards them.`,
			failed: (error: string) => `Could not save: ${error}`,
			save: 'Save and close',
			saving: 'Saving…',
			discard: 'Discard and close',
			cancel: 'Cancel',
			note: 'Choose where to save the transcript. Cancel keeps the app open.'
		},
		recovery: {
			title: 'Recover the transcript from your last session?',
			markersOnly: (savedAt: string) => `Your transcript markers were saved locally at ${savedAt}.`,
			body: (lines: number, savedAt: string) =>
				lines === 1
					? `The app closed with 1 unsaved line still in the log. It was spooled locally at ${savedAt} and has not left this PC.`
					: `The app closed with ${lines} unsaved lines still in the log. They were spooled locally at ${savedAt} and have not left this PC.`,
			restore: 'Restore the transcript',
			delete: 'Delete it',
			noteBefore: 'Either answer removes the spool file at',
			noteAfter:
				'. Restoring loads the lines back into the log, still unsaved, so you can save them where you want them.'
		},
		activeSession: {
			title: 'A caption session is running',
			body: (elapsed: string) =>
				`Captions have been live for ${elapsed}. Closing stops the session, waits for the last captions to arrive, and then quits.`,
			noteBefore:
				'To put the window away without stopping anything, use Minimize to tray — or turn on',
			noteEmphasis: 'Keep running in the tray when I close this window',
			noteAfter: '.',
			keep: 'Keep captioning',
			stop: 'Stop and close',
			whisperPending: (seconds: number) =>
				`Local transcription still has ${seconds} s of audio to process. Closing gives it a few seconds, then discards the rest, so the transcript will be incomplete.`
		},
		trayHide: {
			title: 'Live Translation will keep running',
			bodyBefore:
				'You asked for closing this window to leave the app running in the tray, so it will disappear from the taskbar',
			bodyRunning: 'and keep captioning.',
			bodyIdle: 'but stay ready.',
			bodyAfter:
				'Its icon stays in the notification area, next to the clock — open it, show or hide the overlay, stop the session, or quit from there.',
			noteBefore: 'Said once. Turn it off again with',
			noteEmphasis: 'Keep running in the tray when I close this window',
			noteAfter: '.',
			hide: 'Got it — hide to the tray',
			quit: 'Quit instead'
		},
		/** Asked once for each cloud provider before audio is first sent to it (App Review
		 *  Guideline 5.1.2(i); `aiConsent.ts`). */
		aiConsent: {
			title: (vendor: string) => `Send audio to ${vendor}?`,
			body: (vendor: string) =>
				`With this engine, the audio you capture goes from this computer to ${vendor} to be captioned, with whatever is said in it, including names and other personal information. It goes under your own account and API key and ${vendor}’s terms, which may charge you for it. The developer of this app receives nothing.`,
			note: 'Asked once for each provider. Local transcription and the built-in demo send nothing. The privacy policy:',
			send: (vendor: string) => `Send to ${vendor}`,
			cancel: 'Cancel'
		}
	},

	overlay: {
		placeholder: (size: number) => `Captions will sit here, two lines at ${size} px.`,
		dragToPlace: 'Drag to place',
		moveMode: 'Move mode',
		paused: 'Captions are paused on the overlay',
		keysLocks: 'locks',
		keysCancels: 'cancels',
		keysNudge: 'nudge',
		keyEnter: 'Enter',
		keyEscape: 'Esc',
		keyArrows: 'Arrows',
		size: 'Size',
		smaller: 'Smaller captions',
		larger: 'Larger captions',
		snapToBottom: 'Snap to bottom',
		lock: 'Lock into place',
		origin: {
			microphone: 'Room',
			system: 'Remote'
		}
	},

	// One sentence per failure the core can name (`src-tauri/src/errors.rs`). The technical
	// detail is appended in parentheses by `describeError`, so none of these end in a full
	// stop. Keep the ids and the keys in step: `errors.test.ts` reads the Rust file and fails
	// if a failure the core can report has no sentence here.
	error: {
		whisperModel: 'The transcription model could not be prepared',
		whisperNoSpace: 'There is not enough free disk space to download this model',
		whisperSession: 'Local transcription could not finish; the transcript may be incomplete',
		whisperCpu:
			'Local transcription cannot run on this processor; choose another engine, such as the built-in demo',
		deviceEnumeration: 'Windows could not list the audio devices',
		keychain: 'Windows Credential Manager refused the request',
		apiKeyFormat:
			'The API key was not saved. Copy it again from the provider’s page: this one contains a space or a character no API key has',
		demoUnavailable: 'The built-in demonstration could not be prepared',
		sessionStart: 'The session could not be started',
		sessionPause: 'The session could not be paused or resumed',
		sessionFallback: 'The source could not be continued with another engine',
		audioTestStart: 'The audio test could not open that source',
		overlayWindow: 'The overlay window did not respond',
		operatorWindow: 'The operator window did not respond',
		transcriptWrite: 'The transcript could not be written',
		recoveryWrite: 'The recovery copy could not be written',
		recoveryRead: 'The recovery copy from your last session could not be read',
		recoveryDelete: 'The recovery copy could not be deleted',
		historyStorage: 'The history folder could not be read or changed',
		captionLogStorage: 'The captions log file could not be written',
		/** The window's own, not the core's: a session renamed just after it was deleted. */
		historySessionDeleted: 'This session was deleted, so it can no longer be renamed',
		openLink: 'Windows could not open the page in your browser',
		taskFailed: 'A background task stopped unexpectedly',
		micStream:
			'The microphone stopped sending audio. Check the connection in Windows Settings > System > Sound (ms-settings:sound), then retry',
		micCapture:
			'Microphone capture failed. If access is blocked, enable it under Windows Settings > Privacy & security > Microphone (ms-settings:privacy-microphone), then start again',
		micNone: 'No microphone is connected to this PC. Connect one, or choose System audio',
		systemCapture:
			'System audio capture failed. Check the selected output in Windows Settings > System > Sound (ms-settings:sound), then retry',
		applicationClosed:
			'The application being captioned has closed. Open it, select it again, then start again',
		outputDisconnected:
			'The output being captioned was disconnected or turned off. Choose another output, then start again',
		providerRejected: 'The provider rejected the connection — check the API key and model access',
		deeplPaidPlan:
			'DeepL Voice needs a paid DeepL API plan; free API keys, which end in :fx, cannot open a voice session',
		providerStopped: 'The provider ended the session',
		providerReconnecting: 'The connection dropped; reconnecting',
		lmstudioUnreachable:
			'LM Studio did not answer — check it is running with its local server started',
		lmstudioModel:
			'LM Studio does not have that model loaded — load it in LM Studio, or clear the model name to use the loaded one',
		lmstudioTimeout: 'LM Studio took too long over a caption line',
		lmstudioRequest: 'LM Studio refused the translation request',
		zoomLink:
			'This is not a Zoom caption link. In the meeting, choose Set up manual captioner and copy the API token again',
		zoomRefused:
			'Zoom refused the caption link: it may have expired, been revoked or been copied incompletely. Copy a new API token',
		zoomNotSharing: 'Captions are not being shared with Zoom'
	}
};

export type Messages = typeof en;
