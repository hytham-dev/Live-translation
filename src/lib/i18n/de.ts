// The German catalog.
//
// Terminology is kept consistent with the German Windows shell, because the operator has to
// find these things on their own screen: **Infobereich** for the tray (not "Tray"),
// **Windows-Anmeldeinformationsverwaltung** for Credential Manager, and the settings paths
// under **Windows-Einstellungen**. The `ms-settings:` URIs are not translated — they are
// identifiers the operator types or clicks.
//
// **Overlay** and **Engine** are kept as they are: both are current in German software and
// both are what the Store listing will say. **Untertitel** covers captions and subtitles
// alike, **Transkript** the transcript, **Vorabprüfung** the pre-flight, **Probelauf** the
// rehearsal.
//
// The interface addresses the operator formally (Sie), which is what a tool used in front of
// a room should do.
//
// Product names are not translated (Gemini, OpenAI, Voxtral, DeepL, WASAPI, Zoom, Teams,
// Markdown), and neither is the app's own name — the Store lists it in English, and inventing a
// German one would give the same app a third name.

import type { Messages } from './en';

export const de: Messages = {
	design: {
		geminiTranscribeSummary: 'Schreibt Gesprochenes Wort für Wort mit, Füllwörter inklusive.',
		captions: 'Untertitel',
		reading: 'Lesen',
		app: 'App',
		applies: 'Änderungen werden sofort angewendet.',
		clearFilters: 'Filter zurücksetzen',
		newProfile: 'Aktuelle Einrichtung speichern…',
		updateProfile: 'Mit aktueller Einrichtung aktualisieren',
		rename: 'Umbenennen',
		saveName: 'Namen speichern',
		manageProfiles: 'Profile verwalten',
		desktopOnly:
			'Öffnen Sie die Desktop-App, um Profile zu laden und gespeicherte Sitzungen anzuzeigen.',
		selectSession: 'Wählen Sie eine Sitzung zum Lesen oder Exportieren.',
		custom: 'Benutzerdefiniert…',
		trayOpen: 'Fenster öffnen',
		trayQuit: 'Beenden',
		trayStop: 'Sitzung beenden',
		trayShow: 'Untertitel einblenden',
		trayHide: 'Untertitel ausblenden',
		trayElapsed: (minutes: number) =>
			minutes < 60
				? `${minutes} Min.`
				: `${Math.floor(minutes / 60)} Std. ${String(minutes % 60).padStart(2, '0')} Min.`
	},
	usability: {
		hold: 'Anzeigedauer fertiger Untertitel (Sekunden)',
		holdNever: 'Fertige Untertitel bis zur Ablösung behalten',
		holdHint:
			'Nur für Fensterbreite und Kompakt. Stabiles Lesen behält Untertitel, bis sie herausrollen oder die Sitzung endet.',
		pace: 'Aktualisierung der Untertitel',
		immediate: 'Sofort',
		steady: 'Ruhiger',
		paceHint:
			'Ruhiger bündelt vorläufige Ergebnisse alle 450 ms. Fertiger Text erscheint sofort. Korrekturen des Anbieters bleiben möglich.',
		bright: 'Helle Folie',
		dark: 'Dunkle Folie',
		sample: 'Gut lesbare Untertitel helfen allen, dem Gespräch zu folgen.',
		preset: 'Lesevoreinstellungen',
		standard: 'Standard',
		projector: 'Großer Raum',
		contrast: 'Hoher Kontrast',
		previewHint:
			'Beispiel in der gewählten Schriftgröße; das Overlay kann eine andere Breite haben.',
		geminiVerbatim:
			'Gemini-Untertitel werden Wort für Wort transkribiert, mit Füllwörtern und Fehlstarts. Füllwörter ausblenden entfernt sie aus dem Overlay, das Transkript behält sie.',
		profiles: 'Besprechungsprofile',
		profileName: 'Profilname',
		saveProfile: 'Aktuelle Einstellungen speichern',
		loadProfile: 'Profil laden',
		deleteProfile: 'Profil löschen',
		confirmDelete: 'Endgültig löschen',
		profileHint:
			'Speichert Einstellungen, Aussehen und Overlay-Position lokal, ohne API-Schlüssel. Nur bei gestoppter Sitzung laden und Geräte prüfen. Anwendungen müssen erneut ausgewählt werden.',
		profileLoaded: 'Profil geladen. Geräte und Overlay-Position vor dem Start prüfen.',
		profileMissing:
			'Ein Audiogerät fehlt; der Windows-Standard ist ausgewählt. Vor dem Start prüfen.',
		profileSaved: 'Profil gespeichert.',
		chooseProfile: 'Profil auswählen',
		title: 'Sitzungstitel',
		saveTitle: 'Titel speichern',
		search: 'Titel und Transkripte durchsuchen',
		from: 'Ab Datum',
		to: 'Bis Datum',
		dateFormat: 'JJJJ-MM-TT',
		chooseDate: 'Datum auswählen',
		invalidDate: 'Geben Sie ein gültiges Datum ein: JJJJ-MM-TT.',
		language: 'Untertitelsprache',
		allLanguages: 'Alle Sprachen',
		unknownLanguage: 'Automatisch erkannt / unbekannt',
		noMatches: 'Keine passenden Sitzungen.',
		titleSaved: 'Sitzungstitel gespeichert.',
		shortcuts: 'Tastenkombinationen',
		shortcutHint:
			'Wenn das Hauptfenster fokussiert ist, außerhalb von Eingabefeldern und Dialogen.',
		shortcutStart: 'Sitzung starten / stoppen',
		shortcutOverlay: 'Overlay ein- / ausblenden',
		shortcutSize: 'Untertitel vergrößern / verkleinern',
		shortcutDirection: 'Vor dem Start die ersten beiden Favoriten tauschen mit F2',
		shortcutPause: 'Untertitel pausieren / fortsetzen',
		shortcutMarker: 'Während der Untertitelung eine Marke ins Transkript setzen',
		shortcutFind: 'Im Transkript suchen, auf dem Reiter Transkript',
		globalShortcuts: 'Tastenkombinationen auch nutzen, wenn andere Apps im Vordergrund sind',
		mediaKey: 'Headset-Taste „Nächster Titel“ startet und stoppt',
		mediaKeyNote:
			'Standardmäßig aus. Wenn aktiv, übernimmt diese App die Taste „Nächster Titel“ des Headsets (Medien-Apps erhalten sie nicht): Ein Druck stoppt die laufende Sitzung oder startet den hier ausgewählten Modus — Übersetzung oder nur Untertitel — wenn nichts läuft.',
		globalShortcutsNote:
			'Standardmäßig aus. Während einer laufenden oder pausierten Sitzung funktionieren diese beiden Tastenkombinationen auch, wenn Folien oder eine Meeting-App im Vordergrund sind. Die App erfährt nur von diesen beiden Kombinationen, von nichts anderem, das Sie tippen. Starten und Stoppen bleiben in diesem Fenster.',
		globalRefused: (keys: string, count: number) =>
			`${keys} ${count === 1 ? 'konnte' : 'konnten'} nicht registriert werden: Eine andere App verwendet ${count === 1 ? 'diese Kombination' : 'diese Kombinationen'} bereits. Die Tastenkombinationen in diesem Fenster funktionieren weiterhin.`,
		listening: 'Bereit — kein aktuelles Audiosignal',
		silenced:
			'Es wird Ton abgespielt, aber es kommt nur Stille an – das System hindert diese App möglicherweise an der Aufnahme',
		audio: 'Audio wird empfangen',
		captions: 'Untertitel werden empfangen',
		stale:
			'Audio trifft ein, aber seit 15 Sekunden keine Untertitel. Anbieter und Verbindung prüfen.',
		connecting: 'Verbindung wird hergestellt…',
		reconnecting: 'Verbindung wird wiederhergestellt…',
		paused: 'Pausiert – die Aufnahme läuft weiter, nichts wird gesendet',
		error: 'Quelle mit Fehler gestoppt',
		idle: 'Quelle gestoppt',
		activity: 'Status der Live-Eingänge',
		titleHint: 'Leer lassen, um das Sitzungsdatum zu verwenden.'
	},
	locale: {
		/** Name of this language, written in this language, for the language selector. */
		name: 'Deutsch',
		/** BCP 47 tag used for dates, times and number formatting. */
		tag: 'de-DE',
		label: 'Sprache der Oberfläche',
		note: 'Ändert die App, nicht die Untertitel.'
	},
	theme: {
		label: 'Farbmodus',
		system: 'System',
		light: 'Hell',
		dark: 'Dunkel',
		note: 'System folgt dem hellen oder dunklen App-Modus von Windows. Das Untertitel-Overlay behält seine eigenen Farben.'
	},

	textSize: {
		label: 'Textgröße',
		standard: (percent: string) => `${percent} (Standard)`,
		note: 'Vergrößert oder verkleinert den Text dieses Fensters, zusätzlich zur in Windows eingestellten Textgröße (Einstellungen > Barrierefreiheit > Textgröße). Das Untertitel-Overlay behält seine eigene Größe.'
	},

	app: {
		name: 'Live Translation & Subtitles'
	},

	keys: {
		ctrl: 'Strg',
		control: 'Strg',
		alt: 'Alt',
		shift: 'Umschalt',
		space: 'Leertaste',
		o: 'O',
		m: 'M',
		f: 'F',
		up: '↑',
		down: '↓',
		p: 'P',
		f2: 'F2',
		mediaTrackNext: 'Nächster Titel'
	},

	state: {
		idle: 'Inaktiv',
		connecting: 'Verbindet',
		running: 'Live',
		reconnecting: 'Neuverbindung',
		paused: 'Pausiert',
		error: 'Fehler',
		/** Shown in place of "Live" while the bundled demonstration is playing. */
		demo: 'Demo'
	},

	/** Spoken by the status region on a state change. Never drawn. */
	announce: {
		idle: 'Sitzung inaktiv.',
		connecting: 'Verbindung zur Untertitel-Engine wird hergestellt.',
		running: 'Untertitel sind live.',
		reconnecting: 'Verbindung verloren – Neuverbindung läuft.',
		paused: 'Untertitel pausiert. Es wird nichts an die Untertitel-Engine gesendet.',
		error: 'Sitzungsfehler.'
	},

	mode: {
		translate: 'Übersetzung',
		transcribe: 'Untertitel'
	},

	source: {
		microphone: 'Raummikrofon',
		system: 'Systemaudio',
		both: 'Beides',
		/** The microphone tile and meter while the built-in demonstration is selected. */
		demo: 'Demo-Audio',
		/** The source chip during a rehearsal, which plays a bundled recording. */
		sample: 'Beispiel'
	},

	whisper: {
		cost: 'Auf diesem Computer — keine API-Kosten',
		title: 'Lokale Transkription',
		language: 'Gesprochene Sprache',
		auto: 'Automatisch erkennen',
		languageHint:
			'In der gesprochenen Sprache transkribieren. Wählen Sie die Sprache, wenn sie bekannt ist; die automatische Erkennung umfasst die unterstützten Sprachen.',
		model: 'Modell',
		tiny: 'Tiny — am schnellsten',
		base: 'Base — ausgewogen',
		small: 'Small — genauer',
		turbo: 'Large v3 Turbo — das genaueste Whisper-Modell',
		'cohere-nano': 'Cohere Nano — schnell und genau, 14 Sprachen',
		cohere: 'Cohere 2B — am genauesten, 14 Sprachen',
		names: {
			tiny: 'Tiny',
			base: 'Base',
			small: 'Small',
			turbo: 'Large v3 Turbo',
			'cohere-nano': 'Cohere Nano',
			cohere: 'Cohere 2B'
		},
		turboHint:
			'Das genaueste und anspruchsvollste Modell: Es hält mit der Sprache Schritt, wenn ein Grafikprozessor oder ein schneller Prozessor vorhanden ist. Testen Sie es vor einer Veranstaltung.',
		cannotTranslate: (model: string) =>
			`${model} transkribiert nur und kann nicht übersetzen. Wählen Sie Small für die Übersetzung ins Englische.`,
		cohereHint:
			'Cohere Transcribe 2 kennt 14 Sprachen: Englisch, Französisch, Deutsch, Italienisch, Spanisch, Portugiesisch, Griechisch, Niederländisch, Polnisch, Chinesisch, Japanisch, Koreanisch, Vietnamesisch und Arabisch. Es läuft auf dem Prozessor, schneller als Whisper bei gleicher Genauigkeit, transkribiert nur und nutzt die Namen und Begriffe nicht.',
		cohereEngine: 'Cohere',
		graphics: 'Grafikprozessor verwenden',
		graphicsNote:
			'Schneller, wenn der Computer einen geeigneten hat; sonst, oder wenn er versagt, läuft Whisper auf dem Prozessor.',
		download: 'Modell herunterladen',
		sizeMb: (mb: number) => `${mb}\u00a0MB`,
		downloadSized: (model: string, mb: number) => `${model} herunterladen (${mb}\u00a0MB)`,
		remove: 'Modell entfernen',
		cancel: 'Download abbrechen',
		ready: 'Modell für die Offline-Transkription bereit.',
		missing: 'Laden Sie vor dem Start ein Modell herunter.',
		downloading: 'Modell wird heruntergeladen…',
		privacy:
			'Audio wird auf diesem Computer verarbeitet. Ausstehendes Audio wird vorübergehend in einer Datei gespeichert, die nach der Verarbeitung gelöscht wird. Keine API-Kosten.',
		hint: 'Die Whisper-Modelle unterstützen 99 Sprachen. Genauigkeit und Geschwindigkeit hängen von Sprache und Computer ab.',
		processing: 'Transkript wird fertiggestellt…',
		pending: 'Noch zu verarbeitendes Audio',
		discard: 'Restliches Audio verwerfen',
		discardConfirm:
			'Restliches Audio verwerfen? Bereits erstellte Untertitel bleiben erhalten, das Transkript wird jedoch unvollständig.',
		discarding: 'Restliches Audio wird verworfen…',
		engineGraphics: (device?: string) =>
			device ? `Letzte Sitzung: Grafikprozessor (${device}).` : 'Letzte Sitzung: Grafikprozessor.',
		engineProcessor: 'Letzte Sitzung: Prozessor.',
		engineFallback:
			'Der Grafikprozessor konnte nicht verwendet werden, daher dekodiert Whisper auf dem Prozessor. Seine Meldung:',
		cpuUnsupported: (missing: string) =>
			`Auf diesem Prozessor nicht verfügbar (es fehlt ${missing}). Die anderen Engines funktionieren.`,
		translateTitle: 'Lokale Übersetzung ins Englische',
		translateLanguageHint:
			'Die Sprache, aus der Whisper übersetzt. Wählen Sie sie, wenn sie bekannt ist; die automatische Erkennung umfasst die unterstützten Sprachen.',
		translateHint:
			'Übersetzt Sprache in jeder der 99 unterstützten Sprachen ausschließlich ins Englische. Wählen Sie Small: Tiny und Base übersetzen schlecht.'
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
		ondevice: 'Integrierte Demo'
	},

	language: {
		searchHint: 'Name oder Code eingeben. Mit ↑/↓ navigieren; mit Tab die aktive Sprache anheften.',
		favourites: 'Favoriten',
		all: 'Alle Sprachen',
		noMatches: 'Keine passenden Sprachen.',
		second: 'Zweite Untertitelsprache',
		secondNone: 'Keine',
		secondHint:
			'Untertitelt gleichzeitig in beiden Sprachen. Jede Quelle öffnet eine zweite Übersetzungssitzung – das verdoppelt die Kosten.',
		pin: (language: string) => `Anheften: ${language}`,
		unpin: (language: string) => `Lösen: ${language}`,
		unsupported: (engine: string, language: string) =>
			`${engine} unterstützt ${language} nicht — wählen Sie eine andere Sprache.`,
		englishOnly:
			'Whisper übersetzt nur ins Englische, daher gibt es keine zweite Untertitelsprache.',
		/** Target-language chip when the engine detects the spoken language itself. */
		auto: 'Auto',
		/** Target-language chip once an auto-detecting engine has reported the spoken language. */
		detected: (name: string) => `Auto · ${name}`
	},

	provider: {
		vendor: {
			whisper: 'Auf diesem Computer',
			'whisper-translate': 'Auf diesem Computer',
			lmstudio: 'LM Studio',
			gemini: 'Google Gemini',
			'gemini-transcribe': 'Google Gemini',
			openai: 'OpenAI',
			'openai-transcribe': 'OpenAI',
			mistral: 'Mistral Voxtral',
			deepl: 'DeepL',
			qwen: 'Qwen LiveTranslate',
			ondevice: 'Integrierte Demo'
		},
		/** Shown in the mono face under the vendor. Model ids are not translated; the
		 *  demonstration has no model, so it describes itself instead. */
		model: {
			whisper: 'Whisper oder Cohere Transcribe',
			'whisper-translate': 'Whisper · nur ins Englische',
			lmstudio: 'Whisper + lokales Modell',
			ondevice: 'Mitgeliefertes Beispiel · deterministisch'
		},
		/** One line under DeepL in the engine picker: why an operator might choose it. */
		deeplNote:
			'Experimentell, noch nicht in einer echten Sitzung erprobt. Bekannt für seine Übersetzungsqualität; Anbieter mit Sitz in der EU. Erfordert einen kostenpflichtigen DeepL-API-Tarif (Growth oder höher).',
		lmstudioNote:
			'Transkribiert auf diesem Computer mit Whisper und übersetzt den Text dann mit einem Modell in LM Studio. Starten Sie zuerst den lokalen Server von LM Studio und laden Sie ein Übersetzungsmodell; Untertiteltext geht nur an die unten angegebene Serveradresse.',
		lmstudioBaseUrl: 'Adresse des LM-Studio-Servers',
		lmstudioModel: 'Modell',
		lmstudioModelHint: 'Geladenes Modell',
		/** Under the spoken-language choice, for OpenAI's subtitles. */
		openaiLanguageHint:
			'Wird OpenAI als Hinweis auf die gesprochene Sprache übermittelt. Wählen Sie die Sprache, wenn sie bekannt ist; bei automatischer Erkennung bestimmt OpenAI die Sprache selbst.',
		/** Under the spoken-language choice, for Mistral's subtitles. */
		mistralLanguageHint:
			'Wird Mistral als Hinweis auf die gesprochene Sprache übermittelt. Wählen Sie die Sprache, wenn sie bekannt ist; bei automatischer Erkennung bestimmt Voxtral die Sprache selbst.',
		costNote: {
			whisper:
				'Audio wird auf diesem Computer verarbeitet. Ausstehendes Audio wird vorübergehend in einer Datei gespeichert, die nach der Verarbeitung gelöscht wird. Keine API-Kosten.',
			'whisper-translate':
				'Audio wird auf diesem Computer verarbeitet. Ausstehendes Audio wird vorübergehend in einer Datei gespeichert, die nach der Verarbeitung gelöscht wird. Keine API-Kosten.',
			lmstudio:
				'Audio wird auf diesem Computer transkribiert. Untertiteltext geht an den von Ihnen konfigurierten LM-Studio-Server – standardmäßig auf diesem Computer. Keine API-Kosten.',
			gemini:
				'Gemini: Die Eingabe wird nach Echtzeit abgerechnet, die Ausgabe nur während der Übersetzung – Pausen und Folienwechsel senken die Kosten.',
			'gemini-transcribe':
				'Gemini: Eingehendes Audio wird nach Echtzeit abgerechnet, Transkripttext nur, während jemand spricht.',
			openai:
				'OpenAI: Eingehendes Audio und ausgehender Text werden pro Minute abgerechnet, solange der Stream offen bleibt.',
			'openai-transcribe':
				'OpenAI: Eingehendes Audio wird pro Minute abgerechnet, solange der Stream offen bleibt – Pausen eingeschlossen.',
			mistral:
				'Voxtral: Abrechnung pro Minute übertragenem Audio, solange die Sitzung offen bleibt.',
			deepl:
				'DeepL: Die in Ihrem kostenpflichtigen API-Tarif enthaltenen Sprachstunden werden zuerst verbraucht; der Preis ist der gemeldete Betrag pro zusätzlicher Stunde übertragenem Audio.',
			qwen: 'Qwen: Abrechnung über Alibaba Cloud Model Studio (Singapur) pro Audio-Eingabe- und Text-Ausgabe-Token; serverseitige Spracherkennung überspringt Stille.',
			ondevice:
				'Integrierte Demonstration: Es wird kein Live-Audio aufgenommen, kein Dienst kontaktiert und nichts abgerechnet.'
		}
	},

	cost: {
		/** Appended to a published rate: "$3.06" + "/hr". */
		perHour: '/Std.',
		free: 'Kostenlos',
		twoLanguages: '×2 Sprachen',
		estimate: 'Gesch. Kosten',
		twoSources: '×2 Quellen'
	},

	guard: {
		heading: 'Cloud-Kosten',
		idlePause: 'Pausieren, wenn so lange nichts untertitelt wurde',
		costWarning: 'Melden, wenn die geschätzten Kosten diesen Betrag übersteigen',
		durationWarning: 'Melden, wenn eine Sitzung so lange läuft',
		never: 'Nie',
		minutes: (n: number) => `${n} Minuten`,
		hours: (n: number) => (n === 1 ? '1 Stunde' : `${n} Stunden`),
		note: 'Nur für Cloud-Dienste: Lokale Transkription und die integrierte Demo kosten nichts. Pausiert wird wie mit „Pausieren“: Sitzung, Uhr und Transkript bleiben, wie sie sind. Die Hinweise beenden nie etwas.',
		idlePaused: (minutes: number) =>
			`Pausiert: ${minutes} Minuten lang wurde nichts untertitelt. Bis zum Fortsetzen wird nichts gesendet oder abgerechnet.`,
		costPassed: (amount: string) =>
			`Die geschätzten Kosten dieser Sitzung haben ${amount} überschritten. Sie läuft weiter.`,
		durationPassed: (hours: number) =>
			hours === 1
				? 'Diese Sitzung läuft seit einer Stunde. Sie läuft weiter.'
				: `Diese Sitzung läuft seit ${hours} Stunden. Sie läuft weiter.`,
		resume: 'Fortsetzen',
		dismiss: 'Schließen',
		showNotice: (text: string) => `„${text}“ im Overlay zeigen`
	},

	applications: {
		recovery:
			'Die Aufnahme der ausgewählten Anwendung wurde beendet. Wählen Sie sie erneut aus, sobald sie geschlossen oder neu gestartet wurde. Anderes Systemaudio wird nie automatisch ausgewählt.',
		mode: 'Systemaufnahme',
		output: 'Gesamtes Audio der ausgewählten Ausgabe',
		application: 'Eine Anwendung',
		choose: 'Anwendung auswählen',
		unsupported:
			'Die Anwendungsaufnahme erfordert Windows-Build 20348 oder neuer. Wählen Sie ausdrücklich das gesamte Ausgabeaudio, um diesen Modus zu verwenden.',
		hint: 'Nimmt die ausgewählte Anwendung und ihre Unterprozesse auf, einschließlich ihrer Benachrichtigungen. Bei einem Browser können mehrere Tabs enthalten sein.',
		missing: 'Anwendung nicht verfügbar – erneut auswählen',
		empty:
			'Keine zugänglichen Anwendungsfenster gefunden. Öffnen Sie die Anwendung und aktualisieren Sie.',
		reselect: 'Beenden und Anwendung auswählen'
	},
	devices: {
		refresh: 'Geräte aktualisieren',
		refreshing: 'Geräte werden aktualisiert…',
		output: 'Systemaudio-Ausgabe',
		missing: 'Ausgewähltes Gerät nicht verfügbar',
		retry: 'Sitzung beenden und erneut versuchen',
		fallback: 'Beenden und mit Standardgerät erneut versuchen',
		recovery:
			'Ein Aufnahmegerät ist ausgefallen. Ein erneuter Versuch beendet die laufende Sitzung einschließlich aller noch aktiven Quellen und startet eine neue. Ihr Transkript bleibt erhalten.',
		idleFallback:
			'Ein gespeichertes Audiogerät ist nicht verfügbar. Die nächste Sitzung verwendet den Windows-Standard.'
	},
	/** Das Banner, das eine Cloud-Quelle mit Offline-Whisper fortsetzt (#248). */
	fallback: {
		region: 'Sitzung fortsetzen',
		ended: (source: string, engine: string) =>
			`${source}: ${engine} hat die Untertitelung beendet.`,
		reconnecting: (source: string, engine: string) =>
			`${source}: ${engine} versucht seit 30 Sekunden, sich neu zu verbinden, und versucht es weiter, bis Sie wählen.`,
		whisper: (engine: string) => `Mit Offline-${engine} fortsetzen`,
		spoken: 'In der gesprochenen Sprache fortsetzen',
		keepsEnglish: 'Offline-Whisper übersetzt weiter ins Englische.',
		cannotTranslate: (engine: string, language: string) =>
			`Offline-${engine} kann nicht in ${language} übersetzen: Die Untertitel werden in der gesprochenen Sprache fortgesetzt.`,
		modelCannotTranslate: (model: string) =>
			`${model} kann nicht übersetzen: Die Untertitel werden in der gesprochenen Sprache fortgesetzt.`,
		bothSources: 'Beide Quellen werden damit fortgesetzt.',
		switching: 'Engine wird gewechselt…',
		continued: (source: string, engine: string) => `${source} wird mit ${engine} fortgesetzt.`,
		marker: (source: string, engine: string) => `${source}: ab hier ${engine}`,
		offline: (engine: string) => `Offline-${engine}`,
		notNow: 'Nicht jetzt'
	},
	rail: {
		locked: 'Sitzung gesperrt',
		lockedNote: 'Beenden Sie die Sitzung, um hieran etwas zu ändern.',
		demoNote:
			'Eine integrierte Demonstration läuft – es wird kein Mikrofon- oder Systemaudio aufgenommen.',
		rehearsalNote: 'Eine Beispielaufnahme läuft – im Raum wird nichts aufgenommen.',
		chip: {
			mode: 'Modus',
			source: 'Quelle',
			roomReads: 'Der Raum liest',
			engine: 'Engine'
		},
		arriving: 'Audio kommt an',
		stop: 'Untertitel beenden',
		stopping: 'Wird beendet…',
		pause: 'Pausieren',
		resume: 'Fortsetzen',
		pauseNote:
			'Pausiert: Die Untertitel-Engine ist getrennt, und es fallen keine Kosten an. Die Pegelanzeigen zeigen weiter den Raum.',

		step: {
			whatToShow: 'Was angezeigt wird',
			whereFrom: 'Woher das Audio kommt',
			engine: 'Engine',
			/** Step 04's heading, which asks a different question per mode. */
			roomReads: 'Der Raum liest',
			demoLanguage: 'Demo-Sprache',
			spokenLanguage: 'Gesprochene Sprache'
		},

		translate: {
			title: 'Live-Übersetzung',
			desc: 'Sprache wird erkannt und in die Sprache übersetzt, die der Raum liest.'
		},
		transcribe: {
			title: 'Untertitel',
			desc: 'Sprache lokal mit Whisper oder Cohere oder in der Cloud mit Voxtral, Gemini oder OpenAI transkribieren. Export als Text, Markdown, SRT oder VTT.'
		},

		sourceHint:
			'Systemaudio nimmt Anwendungen auf, die über die ausgewählte Ausgabe laufen – Zoom, Teams, einen Browser-Tab, einen Medienplayer.',
		dropMicEcho: 'Vom Raummikrofon gehörten Anruf weglassen',
		dropMicEchoNote:
			'Für einen Anruf über die Lautsprecher im Raum: Eine Mikrofonzeile, die wiederholt, was das Systemaudio gerade gesagt hat, wird weggelassen und so nicht doppelt untertitelt. Solange der Anruf läuft, erreichen fertige Mikrofonzeilen das Transkript einige Sekunden später. Mit Kopfhörern nicht nötig.',
		demoSourceHint:
			'Verwendet ein mitgeliefertes deterministisches Beispiel. Wählen Sie Whisper, Voxtral oder Gemini für Live-Untertitel von Mikrofon oder Systemaudio.',
		micDevice: 'Mikrofongerät',
		systemDefault: 'Systemstandard',
		noMicrophone: 'Kein Mikrofon gefunden',
		/** Appended to the name of the device Windows would pick on its own. */
		isDefault: (name: string) => `${name} (Standard)`,
		preferHeadset: 'Headset-Mikrofon bevorzugen',
		preferHeadsetNote:
			'Standardmäßig ein. Mit dem oben gewählten Systemstandard wird ein verbundenes Headset (Poly, Jabra, Bluetooth-Freisprechen …) statt des eingebauten Mikrofons verwendet. Ein selbst gewähltes Mikrofon hat immer Vorrang, und trennt sich das Headset, fällt die Sitzung auf den Systemstandard zurück.',
		preferHeadsetChosen: (name: string) => `Headset bevorzugt: ${name} wird verwendet.`,

		geminiLanguageHint:
			'Gemini schreibt Untertitel in der gesprochenen Sprache. Wählen Sie sie, wenn Sie sie kennen: Kurze Sätze werden dann sicherer erkannt. Die automatische Erkennung folgt Sprechenden, die die Sprache wechseln.',
		flipHint: 'Vor dem Start die ersten beiden Favoriten tauschen mit',
		demoLanguageHint:
			'Wählen Sie die Sprache der integrierten Demonstration. Dieser Modus führt Overlay und Export vor; er hört den Raum nicht ab.',

		/** Step 04: the names and terms the engine is asked to favour for the session. */
		glossary: {
			heading: 'Namen und Begriffe',
			summary: (n: number) => (n === 0 ? 'Keine' : n === 1 ? '1 Eintrag' : `${n} Einträge`),
			hint: (engine: string) =>
				`${engine} bevorzugt diese Schreibweisen: Namen der Vortragenden, Institutionen, Abkürzungen, Fachbegriffe. Ein Name oder Begriff pro Eintrag. Gilt ab dem nächsten Start.`,
			whisperLimit:
				'Whisper liest die Liste als kurzen Prompt: Ab einigen Dutzend Einträgen zählen nur die ersten. Stellen Sie die wichtigsten an den Anfang.',
			engineLimit: (engine: string, limit: number) =>
				`${engine} erhält die ersten ${limit} Einträge: Stellen Sie die wichtigsten an den Anfang.`,
			importHint:
				'Um viele auf einmal hinzuzufügen, fügen Sie mehrere Zeilen in das Feld ein oder importieren eine .txt- oder .csv-Datei: ein Name oder Begriff pro Zeile, die erste Spalte einer Tabelle.',
			cohereIgnores:
				'Cohere liest die Namen und Begriffe nicht: Die Liste bleibt für die anderen Engines und die Whisper-Modelle gespeichert.',
			count: (n: number, max: number) => `${n} von ${max} Einträgen.`,
			empty: 'Noch keine Namen oder Begriffe.',
			add: 'Namen oder Begriff hinzufügen',
			addButton: 'Hinzufügen',
			remove: (term: string) => `„${term}“ entfernen`,
			added: (term: string) => `„${term}“ hinzugefügt.`,
			removed: (term: string) => `„${term}“ entfernt.`,
			search: 'In der Liste suchen',
			noMatch: 'Kein Eintrag passt.',
			importFile: 'Aus Datei importieren…',
			exportFile: 'Exportieren…',
			exportName: 'namen-und-begriffe.txt',
			clear: 'Alle entfernen',
			clearConfirm: (n: number) =>
				n === 1 ? 'Den Eintrag entfernen' : `Alle ${n} Einträge entfernen`,
			cancel: 'Abbrechen',
			cleared: 'Die Liste ist leer.',
			imported: (added: number, duplicate: number, length: number, full: number) =>
				[
					added === 1 ? '1 Eintrag hinzugefügt.' : `${added} Einträge hinzugefügt.`,
					duplicate ? `${duplicate} bereits in der Liste.` : '',
					length ? `${length} zu lang, ausgelassen.` : '',
					full === 1
						? '1 passte nicht mehr hinein: Die Liste ist voll.'
						: full
							? `${full} passten nicht mehr hinein: Die Liste ist voll.`
							: ''
				]
					.filter(Boolean)
					.join(' '),
			importFailed: 'Die Datei konnte nicht gelesen werden. Wählen Sie eine Text- oder CSV-Datei.',
			exported: (path: string) => `Liste unter ${path} gespeichert.`,
			exportFailed: 'Die Liste konnte nicht gespeichert werden.',
			problem: {
				length: (max: number) => `Ein Eintrag darf höchstens ${max} Zeichen lang sein.`,
				duplicate: (term: string) => `„${term}“ steht bereits in der Liste.`,
				full: (max: number) =>
					`Die Liste fasst höchstens ${max} Namen und Begriffe. Entfernen Sie zuerst einen.`
			}
		}
	},

	settings: {
		heading: 'Einstellungen',
		openLabel: 'Einstellungen öffnen',
		closeLabel: 'Einstellungen schließen',
		appearance: 'Darstellung der Untertitel',
		/** Says where to look while choosing. The stand-in caption the overlay shows in
		 *  placement mode is set in whatever is chosen here, so placement is the preview. */
		appearanceNote:
			'Platzieren Sie das Overlay, um dies auf dem Projektor zu beurteilen – der Platzhalter-Untertitel wird in dem gesetzt, was Sie hier wählen.'
	},

	history: {
		stored: 'Der Transkriptverlauf wird lokal gespeichert, bis Sie ihn löschen.',
		heading: 'Transkriptverlauf',
		enable: 'Sitzungen automatisch lokal speichern',
		captionLog: 'Untertitelprotokoll als Textdatei automatisch speichern',
		captionLogNote:
			'Standardmäßig aktiviert. Jede Sitzung hängt abgeschlossene Zeilen (Original und Übersetzung) an eine .txt-Datei mit Zeitstempel in Ihrem Exportordner oder Dokumente/LiveTranslation an. Audio wird nicht gespeichert.',
		captionLogFailed: 'Das Untertitelprotokoll konnte nicht geschrieben werden.',
		privacy:
			'Standardmäßig deaktiviert. Speichert ab jetzt abgeschlossene Zeilen. Beim Deaktivieren bleiben vorhandene Sitzungen erhalten; löschen Sie diese hier. Audio wird nicht gespeichert.',
		retry: 'Speichern wiederholen',
		refresh: 'Aktualisieren',
		empty: 'Noch keine gespeicherten Sitzungen.',
		failed: 'Der Transkriptverlauf konnte nicht aktualisiert werden.',
		actionFailed: 'Die letzte Aktion für diese Sitzung ist fehlgeschlagen.',
		auto: 'Automatisch erkannte Sprache',
		sameLanguage: 'Gleichsprachige Untertitel',
		unfinished: 'Laufend oder unterbrochen · Dauer bis zur letzten Speicherung',
		unreadable: 'Unlesbare Sitzung',
		delete: 'Löschen',
		confirmDelete: 'Endgültig löschen',
		cancel: 'Abbrechen',
		copy: 'Transkript kopieren',
		copied: 'Transkript kopiert.',
		fullTranscript: 'Gespeichertes Transkript',
		selectAll: 'Alle angezeigten auswählen',
		select: (name: string) => `${name} auswählen`,
		selected: (n: number) =>
			n === 0 ? 'Keine ausgewählt' : n === 1 ? '1 Sitzung ausgewählt' : `${n} Sitzungen ausgewählt`,
		clearSelection: 'Auswahl aufheben',
		deleteSelected: 'Auswahl löschen',
		confirmDeleteSelected: (n: number) =>
			n === 1 ? '1 Sitzung endgültig löschen' : `${n} Sitzungen endgültig löschen`,
		selectionFormat: 'Exportformat der Auswahl',
		saveSelected: 'Auswahl in einem Ordner speichern…',
		deletedMany: (n: number) => (n === 1 ? '1 Sitzung gelöscht.' : `${n} Sitzungen gelöscht.`),
		savedMany: (n: number, folder: string) =>
			n === 1
				? `1 Transkript in ${folder} gespeichert`
				: `${n} Transkripte in ${folder} gespeichert`,
		skipped: (n: number) =>
			n === 1
				? '1 Sitzung übersprungen: unlesbar oder ohne die Zeitangaben, die Untertitel brauchen.'
				: `${n} Sitzungen übersprungen: unlesbar oder ohne die Zeitangaben, die Untertitel brauchen.`,
		/** In front of the first failure of a batch, in place of `actionFailed`. */
		batchFailed: (failed: number, total: number) =>
			failed === 1
				? `1 von ${total} ausgewählten Sitzungen wurde nicht abgeschlossen.`
				: `${failed} von ${total} ausgewählten Sitzungen wurden nicht abgeschlossen.`
	},
	overlayControls: {
		stable: 'Ruhiger Lesemodus',
		cleanSpeech: 'Fülllaute ausblenden',
		cleanSpeechHint: 'Nur im Overlay. Das Transkript behält den Originaltext.',
		showOriginal: 'Originalwortlaut unter der Übersetzung zeigen',
		showOriginalHint:
			'Eine kleinere Zeile unter jeder übersetzten Untertitelzeile – für alle, die der Sprache der vortragenden Person folgen. Nur bei Übersetzung, nicht im ruhigen Lesemodus.',
		fillerWords: {
			heading: 'Auszublendende Wörter',
			hint: 'Ein Wort aus der Liste wird überall ausgeblendet, wo es für sich steht, unabhängig von seiner Bedeutung. Wörter wie „also“, „halt“ oder „so“ tragen oft Bedeutung; wer sie hinzufügt, kann echten Inhalt entfernen.',
			empty: 'Die Liste ist leer, daher wird nichts ausgeblendet.',
			add: 'Wort hinzufügen',
			addButton: 'Hinzufügen',
			remove: (word: string) => `„${word}“ entfernen`,
			reset: 'Standardwörter wiederherstellen',
			added: (word: string) => `„${word}“ hinzugefügt.`,
			removed: (word: string) => `„${word}“ entfernt.`,
			restored: 'Standardwörter wiederhergestellt.',
			problem: {
				phrase: 'Fügen Sie jeweils ein Wort hinzu. Wortgruppen werden nicht unterstützt.',
				characters:
					'Verwenden Sie Buchstaben und Ziffern. Bindestriche und Apostrophe dürfen nur Wortteile verbinden.',
				length: (max: number) => `Ein Wort darf höchstens ${max} Zeichen lang sein.`,
				duplicate: (word: string) => `„${word}“ steht bereits in der Liste.`,
				full: (max: number) =>
					`Die Liste fasst höchstens ${max} Wörter. Entfernen Sie zuerst eines.`
			}
		},

		heading: 'Overlay',
		captionStyle: 'Untertitelstil',
		captionSize: 'Untertitelgröße',
		smaller: 'Kleinere Untertitel',
		larger: 'Größere Untertitel',
		captionLayout: 'Untertitel-Layout',
		fitWindow: 'An Fenster anpassen',
		compact: 'Kompakt',
		captionWidth: 'Zeilenbreite',
		narrower: 'Kürzere Untertitelzeilen',
		wider: 'Längere Untertitelzeilen',
		captionFace: 'Untertitel-Schriftart',
		faceDefault: (label: string) => `${label} (Standard)`,
		captionColour: 'Untertitelfarbe',
		scrimColour: 'Hintergrundfarbe',
		swatch: {
			white: 'Weiß',
			paleYellow: 'Hellgelb',
			mint: 'Mint',
			paleBlue: 'Hellblau',
			charcoal: 'Anthrazit',
			black: 'Schwarz',
			green: 'Dunkelgrün',
			navy: 'Marineblau'
		},
		scrimOpacity: 'Hintergrundstärke',
		weakerScrim: 'Schwächerer Hintergrund hinter den Untertiteln',
		strongerScrim: 'Stärkerer Hintergrund hinter den Untertiteln',
		contrast: (ratio: string) => `Kontrast ${ratio}:1`,
		contrastOk: 'Lesbar über einer hellen wie über einer dunklen Folie.',
		contrastLow: (step: string, target: string) =>
			`${step} liegt über einer hellen oder einer dunklen Folie unter ${target}:1.`,
		contrastStep: {
			live: 'Der laufende Untertitel',
			final: 'Eine fertige Zeile',
			label: 'Die Sprecherkennzeichnung',
			lead: 'Die vorherige Zeile, die nachläuft'
		},
		reset: 'Zurücksetzen',
		resetLabel: 'Overlay auf das Standardaussehen zurücksetzen',
		move: 'Untertitel verschieben',
		done: 'Fertig',
		moveLabel: 'Untertitel verschieben',
		moveDoneLabel: 'Verschieben des Overlays beenden',
		show: 'Untertitel einblenden',
		hide: 'Untertitel ausblenden',
		showLabel: 'Overlay einblenden',
		hideLabel: 'Overlay ausblenden',
		fit: {
			smaller: (size: number, rows: number) =>
				rows === 1
					? `In ${size} px dargestellt: Das Overlay ist für diese Größe zu niedrig.`
					: `In ${size} px dargestellt: Das Overlay ist für ${rows} Zeilen in dieser Größe zu niedrig.`,
			smallerAnnounce: (rows: number) =>
				rows === 1
					? 'Die Untertitel werden kleiner als gewählt dargestellt: Das Overlay ist zu niedrig.'
					: `Die Untertitel werden kleiner als gewählt dargestellt: Das Overlay ist für ${rows} Zeilen zu niedrig.`,
			noRoom: (rows: number) =>
				rows === 1
					? 'Kein Platz für Untertitel: Das Overlay ist zu niedrig.'
					: `Kein Platz für Untertitel: Das Overlay ist für ${rows} Zeilen zu niedrig.`,
			originalHidden: 'Die Originalsprache ist ausgeblendet, damit die Übersetzungen Platz haben.',
			action: (move: string, snap: string) => `„${move}“ und dann „${snap}“ schafft ihnen Platz.`
		}
	},

	overlayNotice: {
		openLabel: 'Einen Hinweis im Overlay zeigen…',
		heading: 'Hinweis im Overlay',
		field: 'Hinweistext',
		suggestions: 'Vorschläge',
		presets: {
			paused: 'Untertitel pausiert',
			backSoon: 'Gleich geht es weiter',
			shortBreak: 'Kurze Pause'
		},
		show: 'Hinweis zeigen',
		clear: 'Hinweis entfernen',
		untilCaptions: 'Entfernen, sobald nach einer Pause wieder Untertitel kommen',
		hint: 'Ersetzt die Untertitel im Overlay durch diese eine Zeile. Sie wird nicht ins Transkript geschrieben und nicht an Zoom gesendet und verschwindet, wenn die Sitzung endet.',
		showing: (text: string) => `Das Overlay zeigt „${text}“ statt der Untertitel.`,
		cleared: 'Das Overlay zeigt wieder Untertitel.'
	},

	overlayPresets: {
		heading: 'Gespeicherte Positionen',
		saveCurrent: 'Position speichern…',
		nameLabel: 'Positionsname',
		namePlaceholder: 'z. B. Beamer unten',
		save: 'Speichern',
		cancel: 'Abbrechen',
		remove: (name: string) => `„${name}“ entfernen`,
		applied: (name: string) => `Overlay auf „${name}“ verschoben.`,
		saved: (name: string) => `Position „${name}“ gespeichert.`,
		removed: (name: string) => `Position „${name}“ entfernt.`,
		limit: (max: number) => `Bis zu ${max} gespeicherte Positionen. Entfernen Sie zuerst eine.`
	},

	window: {
		heading: 'Fenster',
		minimizeToTray: 'In den Infobereich minimieren',
		keepRunning: 'Im Infobereich weiterlaufen lassen, wenn ich dieses Fenster schließe',
		keepRunningNote:
			'Standardmäßig aus, sodass die Schaltfläche zum Schließen wie gewohnt beendet. Ist die Option an, untertitelt die Sitzung nach dem Schließen weiter, und das Symbol im Infobereich ist der Weg zurück.',
		needsDesktop: 'Erfordert die Desktop-App – eine Browser-Vorschau hat keinen Infobereich.'
	},

	support: {
		heading: 'Entwicklung unterstützen',
		note: 'Wenn Ihnen diese App nützt, können Sie ihre Entwicklung mitfinanzieren. Die Unterstützung ist völlig freiwillig und schaltet keine zusätzlichen Funktionen frei.',
		link: 'Spendieren Sie mir einen Kaffee',
		opensInBrowser: ' (öffnet sich im Browser)',
		madeBy: (name: string) => `Entwickelt von ${name}`
	},

	updates: {
		heading: 'Aktualisierungen',
		available: (version: string) => `Version ${version} ist verfügbar`,
		releaseNotes: 'Versionshinweise',
		notNow: 'Nicht jetzt',
		ask: 'Nach neuen Versionen suchen? Dazu wird GitHub einmal täglich gefragt.',
		turnOn: 'Einschalten',
		noThanks: 'Nein danke',
		toggle: 'Nach neuen Versionen suchen',
		toggleNote:
			'Fragt GitHub einmal täglich, ob es eine neuere Version gibt, und zeigt sie hier und auf dem Startbildschirm an. Es wird nichts heruntergeladen oder installiert, und die Anfrage enthält nur Name und Version der App.',
		lastChecked: (when: string) => `Zuletzt geprüft: ${when}`,
		notChecked: 'Noch nicht geprüft'
	},

	zoom: {
		button: 'Zoom-Untertitel',
		title: 'Untertitel in Zoom',
		buttonLabel: (state: string) => `Zoom-Untertitel: ${state}`,
		state: {
			sharing: 'aktiv',
			waiting: 'wartet',
			refused: 'abgelehnt',
			unreachable: 'nicht erreichbar'
		},
		close: 'Schließen',
		intro:
			'Zeigt diese Untertitel in Zooms eigener Untertitelleiste; die Teilnehmenden schalten sie in Zoom ein. Gesendet wird nur der Untertiteltext – die Audioaufnahme bleibt unverändert.',
		steps: {
			settings:
				'Aktivieren Sie in den Zoom-Webeinstellungen die manuelle Untertitelung und erlauben Sie das Untertitel-API-Token für Dienste von Drittanbietern.',
			meeting:
				'Im Meeting wählt der Host oder ein Co-Host Untertitel anzeigen › Manuellen Untertitler einrichten › API-Token kopieren.',
			paste: 'Fügen Sie es hier ein und starten Sie das Teilen.'
		},
		/** Opens the setup guide, which is in English, in the browser. */
		guide: 'Schritt-für-Schritt-Anleitung (auf Englisch)',
		link: 'Untertitel-Link (API-Token)',
		showLink: 'Link anzeigen',
		hideLink: 'Link verbergen',
		linkHint:
			'Wird wie ein Passwort behandelt: nur aufbewahrt, bis die App geschlossen wird, und nie in Konfigurationen oder Profilen gespeichert.',
		language: 'Untertitelsprache',
		sources: 'Untertitel dieser Quellen teilen',
		origin: {
			microphone: 'Raum (Mikrofon)',
			system: 'Remote (Systemaudio)'
		},
		privacy:
			'Beim Teilen wird Untertiteltext an Zoom gesendet, auch wenn die Untertitel auf diesem PC entstehen.',
		status: {
			off: 'Es wird nichts geteilt.',
			sharing: 'Untertitel werden mit Zoom geteilt.',
			waiting:
				'Laut Zoom hat das Meeting noch nicht begonnen. Die Untertitel erscheinen, sobald es begonnen hat.',
			refused:
				'Zoom hat diesen Link abgelehnt. Er ist möglicherweise abgelaufen: Kopieren Sie ein neues API-Token.',
			unreachable: 'Zoom ist nicht erreichbar. Mit jedem neuen Untertitel wird es erneut versucht.'
		},
		sent: (n: number) => (n === 1 ? '1 Untertitel gesendet.' : `${n} Untertitel gesendet.`),
		dropped: (n: number) =>
			n === 1
				? '1 Untertitel wurde übersprungen, weil er nicht rechtzeitig zugestellt werden konnte.'
				: `${n} Untertitel wurden übersprungen, weil sie nicht rechtzeitig zugestellt werden konnten.`,
		start: 'Teilen starten',
		stop: 'Teilen beenden',
		test: 'Testuntertitel senden',
		testCaption: 'Testuntertitel von Live Translation.',
		showOnScreen: 'Untertitel auch auf diesem Bildschirm anzeigen',
		showOnScreenNote:
			'Ausschalten, um nur Zoom zu untertiteln: Das Overlay bleibt ausgeblendet, bis Sie es wieder einblenden.'
	},

	stage: {
		browserBanner: {
			before:
				'Läuft im Browser ohne die Tauri-Laufzeit – die Bedienelemente sind deaktiviert. Starten Sie mit',
			command: 'npm run tauri dev',
			after: 'für Audioaufnahme, Übersetzung und Untertitel.'
		},
		view: {
			label: 'Ansicht',
			live: 'Live',
			transcript: 'Transkript'
		},
		onScreen: 'Jetzt auf dem Bildschirm',
		newestLast: 'Neueste unten',
		twoSpeakers: 'Zwei Sprechende · neueste unten',
		origin: {
			microphone: 'Raum',
			system: 'Remote',
			demo: 'Demo'
		},
		originSub: {
			microphone: 'Mikrofon',
			system: 'System',
			demo: 'Beispiel'
		},
		waitingTranslation: 'Übersetzte Untertitel erscheinen hier und im Overlay.',
		waitingSubtitles: 'Live-Untertitel erscheinen hier und im Overlay.',
		waitingDemo: 'Demonstrations-Untertitel erscheinen hier und im Overlay.'
	},

	preflight: {
		kicker: 'Vorabprüfung',
		heading: 'Bereit, wenn Sie es sind',
		headingBlocked: 'Vor dem Start',
		intro:
			'Die Prüfungen unten, dann die Start-Schaltfläche oben im Fenster. Alles auf der linken Seite wird gesperrt, während Untertitel laufen, damit mitten in der Sitzung nichts versehentlich geändert wird.',

		demoRow: {
			title: 'Integrierte Demo · kein Schlüssel nötig',
			checking: 'Die integrierte Demonstration wird geprüft…',
			/** The core names the readiness state; these word it. Kept here rather than in
			 *  `ondevice/mod.rs` so the German interface does not read them in English. */
			ready:
				'Bereit – mitgelieferte Beispiel-Untertitel können das Overlay ohne Mikrofon, Konto, Schlüssel, Sprachpaket oder Netzwerk vorführen.',
			checkFailed: 'Die integrierte Demonstration konnte nicht geprüft werden.'
		},

		audio: {
			/** Row title: names whatever is being checked. */
			title: {
				microphone: 'Raummikrofon',
				system: 'Systemaudio',
				both: 'Audio',
				demo: 'Demo-Audio'
			},
			/** What was heard, in the past tense, once a test has confirmed it. */
			heard: {
				microphone: 'Das Raummikrofon hat Ton aufgenommen',
				system: 'Das Systemaudio hat Ton empfangen',
				both: 'Sowohl das Raummikrofon als auch das Systemaudio haben Ton empfangen',
				demo: 'Mitgeliefertes Beispiel ist bereit – es wird kein Mikrofon geöffnet'
			},
			/** The same fact in the present tense, while the test is still running. English
			 *  used to reach this by replacing "was" with "is"; that does not survive
			 *  translation, so both tenses are written out. */
			hearing: {
				microphone:
					'Das Raummikrofon nimmt Ton auf – beenden Sie den Test, wenn Sie zufrieden sind',
				system: 'Das Systemaudio empfängt Ton – beenden Sie den Test, wenn Sie zufrieden sind',
				both: 'Sowohl das Raummikrofon als auch das Systemaudio empfangen Ton – beenden Sie den Test, wenn Sie zufrieden sind',
				demo: 'Mitgeliefertes Beispiel ist bereit – es wird kein Mikrofon geöffnet'
			},
			listening: 'Es wird zugehört – sprechen Sie ins Mikrofon oder spielen Sie Audio ab',
			silenced:
				'Es wird Ton abgespielt, aber es kommt nur Stille an – das System hindert diese App möglicherweise an der Aufnahme',
			unchecked:
				'Noch nicht geprüft – Audio wird nur während eines Tests oder einer laufenden Sitzung überwacht',
			chooseApplication:
				'Wählen Sie unter „Woher das Audio kommt“ eine Anwendung – ohne sie lässt sich nicht starten',
			test: 'Audio testen',
			retest: 'Erneut testen',
			stopTest: 'Test beenden'
		},

		echo: {
			title: 'Lautsprecher?',
			off: 'Läuft der Anruf über Lautsprecher, hört ihn auch das Raummikrofon, und jede Zeile wird doppelt untertitelt. Lassen Sie den vom Raummikrofon gehörten Anruf weg – mit Kopfhörern nicht nötig.',
			on: 'Der vom Raummikrofon gehörte Anruf wird weggelassen. Während des Anrufs erreichen fertige Mikrofonzeilen das Transkript einige Sekunden später.',
			action: 'Anruf weglassen'
		},

		overlay: {
			title: 'Overlay-Platzierung',
			placed: 'Platziert – Untertitel erscheinen dort, wo Sie sie verankert haben',
			unplaced: 'Noch nicht platziert – Untertitel sitzen unten mittig auf diesem Bildschirm',
			place: 'Untertitel verschieben',
			adjust: 'Untertitel verschieben',
			done: 'Fertig',
			placeLabel: 'Untertitel verschieben',
			adjustLabel: 'Untertitel verschieben',
			doneLabel: 'Platzieren des Overlays beenden'
		},

		cost: {
			title: 'Laufende Kosten',
			billed: 'Abrechnung pro Minute übertragenem Audio, solange die Sitzung offen ist',
			free: 'In der App enthalten – es wird nichts abgerechnet'
		},

		start: {
			translate: 'Übersetzung starten',
			subtitles: 'Untertitel starten',
			demo: 'Demo-Untertitel starten',
			starting: 'Wird gestartet…'
		},
		rehearse: {
			action: 'Probelauf',
			hint: 'Spielt eine mitgelieferte Beispielaufnahme durch die Live-Pipeline – kein Mikrofon nötig.',
			demoHint: 'Demo-Untertitel starten führt die integrierte Demonstration bereits aus.'
		},
		privacy: {
			memoryOnly: 'Das Transkript bleibt im Arbeitsspeicher, bis Sie es speichern.',
			spoolFailing:
				'Das Transkript bleibt im Arbeitsspeicher, bis Sie es speichern. Die lokale Wiederherstellungskopie schlägt fehl.',
			spooled:
				'Das Transkript bleibt im Arbeitsspeicher und wird lokal zwischengespeichert, bis Sie es speichern.',
			demo: 'Die integrierte Demo bleibt vollständig in der App.',
			cloud: (vendor: string) => `Außer Audio an ${vendor} verlässt nichts den Rechner.`
		}
	},

	key: {
		title: (name: string) => `${name}-Schlüssel`,
		saved: 'In der Windows-Anmeldeinformationsverwaltung gespeichert · nur vom Rust-Kern gelesen',
		desc: {
			before:
				'In der Windows-Anmeldeinformationsverwaltung gespeichert, nur vom Rust-Kern verwendet. Benötigt Zugriff auf',
			after: '.'
		},
		/** Under the DeepL key field: Voice is not on DeepL's free API. */
		deeplPlan:
			'DeepL Voice erfordert einen kostenpflichtigen DeepL-API-Tarif (Growth oder höher): Kostenlose API-Schlüssel, die auf :fx enden, werden abgelehnt.',
		getKey: 'Schlüssel holen',
		opensInBrowser: ' (öffnet sich im Browser)',
		placeholder: (name: string) => `${name}-API-Schlüssel einfügen`,
		save: 'Speichern',
		saving: 'Wird gespeichert…',
		replace: 'Ersetzen',
		remove: 'Entfernen',
		cancel: 'Abbrechen',
		/** Asked before Remove deletes a stored key. */
		removePrompt: {
			title: (name: string) => `${name}-Schlüssel entfernen?`,
			body: (name: string) =>
				`Der ${name}-Schlüssel wird aus der Windows-Anmeldeinformationsverwaltung gelöscht. Um diese Engine wieder zu nutzen, müssen Sie den Schlüssel erneut einfügen.`,
			confirm: 'Schlüssel entfernen',
			cancel: 'Schlüssel behalten'
		}
	},

	transcript: {
		heading: 'Transkript',
		jumpToLatest: 'Zum Neuesten springen',
		copy: 'Kopieren',
		copyRange: 'Kopierumfang',
		copyWindow: (minutes: number) => (minutes ? `Letzte ${minutes} Minuten` : 'Ganzes Transkript'),
		copied: (minutes: number) =>
			minutes ? `Letzte ${minutes} Minuten kopiert.` : 'Ganzes Transkript kopiert.',
		inProgress: 'Wird noch gesprochen',
		lines: (n: number) => (n === 1 ? '1 Zeile' : `${n} Zeilen`),
		unsaved: 'Nicht gespeichert',
		saved: 'Gespeichert',
		recoveryFailing: 'Wiederherstellungskopie schlägt fehl',
		historyFailing: 'Verlauf wird nicht gespeichert',
		saveAs: 'Speichern unter…',
		format: 'Exportformat',
		plainText: 'Reiner Text',
		includeOriginal: 'Originalwortlaut einschließen',
		markersNeedFormat: 'Wählen Sie Text, Markdown oder WebVTT, um die Marken zu speichern.',
		noTiming:
			'Dieses wiederhergestellte Transkript hat keine Zeitangaben. Speichern Sie es als Text oder Markdown.',
		clear: 'Leeren',
		confirmClear: 'Nicht gespeicherte Zeilen verwerfen?',
		savedTo: 'Gespeichert unter',
		savedAnnouncement: (path: string) => `Transkript gespeichert unter ${path}`,
		staleBefore: 'Zeilen, die seit dem Speichern unter',
		staleAfter: 'hinzugekommen sind, liegen noch nicht auf der Festplatte.',
		longSession: (threshold: number) =>
			`Dies ist eine lange Sitzung, und seit sie über ${threshold} Zeilen hinausgewachsen ist, wurde nichts davon gespeichert. Es geht nichts verloren, aber speichern Sie jetzt, damit ein Absturz sie nicht mitnehmen kann.`,
		find: {
			open: 'Suchen',
			field: 'Im Transkript suchen',
			count: (current: number, total: number) =>
				total === 0 ? 'Keine Treffer' : `${current} von ${total}`,
			previous: 'Vorheriger Treffer',
			next: 'Nächster Treffer',
			close: 'Suche schließen'
		},
		emptyTranslate:
			'Fertige Übersetzungen sammeln sich hier und können im gewählten Format exportiert werden.',
		emptySubtitles:
			'Fertige Untertitel sammeln sich hier und können im gewählten Format exportiert werden.',
		side: {
			microphone: 'Raum',
			system: 'Remote'
		},
		recovery: {
			title: 'Während des Untertitelns eine lokale Wiederherstellungskopie behalten',
			note: 'Schreibt die fertigen Zeilen alle paar Sekunden auf diesen PC, damit ein Absturz oder ein Stromausfall die Sitzung nicht mitnimmt. Verlässt nie den Rechner, enthält weder Audio noch API-Schlüssel und wird gelöscht, sobald Sie speichern, leeren oder dies ausschalten.',
			needsDesktop: 'Erfordert die Desktop-App – eine Browser-Vorschau hat keinen Ort dafür.'
		}
	},

	marker: {
		add: 'Marke setzen',
		addLabel: 'Eine Marke ins Transkript setzen',
		field: 'Text der Marke (optional)',
		placeholder: 'Vortrag 2 beginnt',
		hint: 'Leer lassen für einen nummerierten Abschnitt. Marken werden mit dem Transkript gespeichert und exportiert, aber nie im Overlay gezeigt.',
		confirm: 'Setzen',
		cancel: 'Abbrechen',
		section: (n: number) => `Abschnitt ${n}`,
		added: (title: string, time: string) => `Marke bei ${time} gesetzt: ${title}`
	},

	// What the saved file says. Issue #23 puts the transcript's headings in the interface
	// language: an operator working in German is writing a German document, and the file is
	// the part of this app that leaves the machine.
	export: {
		title: 'Transkript der Live-Untertitel',
		original: 'Original',
		origin: {
			microphone: 'Raum',
			system: 'Remote'
		}
	},

	prompt: {
		unsaved: {
			title: 'Dieses Transkript vor dem Schließen speichern?',
			sessionEnded: 'Die Sitzung wurde beendet und die letzten Untertitel wurden erfasst.',
			markersOnly: 'Beim Schließen ohne Speichern gehen Ihre Transkriptmarken verloren.',
			body: (lines: number) =>
				lines === 1
					? '1 Zeile wurde nicht gespeichert. Schließen ohne Speichern verwirft sie.'
					: `${lines} Zeilen wurden nicht gespeichert. Schließen ohne Speichern verwirft sie.`,
			failed: (error: string) => `Speichern nicht möglich: ${error}`,
			save: 'Speichern und schließen',
			saving: 'Wird gespeichert…',
			discard: 'Verwerfen und schließen',
			cancel: 'Abbrechen',
			note: 'Wählen Sie, wo das Transkript gespeichert werden soll. Abbrechen lässt die App geöffnet.'
		},
		recovery: {
			title: 'Transkript der letzten Sitzung wiederherstellen?',
			markersOnly: (savedAt: string) =>
				`Ihre Transkriptmarken wurden um ${savedAt} lokal gesichert.`,
			body: (lines: number, savedAt: string) =>
				lines === 1
					? `Die App wurde mit 1 nicht gespeicherten Zeile im Protokoll geschlossen. Sie wurde um ${savedAt} lokal zwischengespeichert und hat diesen PC nicht verlassen.`
					: `Die App wurde mit ${lines} nicht gespeicherten Zeilen im Protokoll geschlossen. Sie wurden um ${savedAt} lokal zwischengespeichert und haben diesen PC nicht verlassen.`,
			restore: 'Transkript wiederherstellen',
			delete: 'Löschen',
			noteBefore: 'Beide Antworten entfernen die Zwischenspeicherdatei unter',
			noteAfter:
				'. Beim Wiederherstellen werden die Zeilen wieder ins Protokoll geladen, weiterhin ungespeichert, sodass Sie sie dort ablegen können, wo Sie sie haben möchten.'
		},
		activeSession: {
			title: 'Eine Untertitelsitzung läuft',
			body: (elapsed: string) =>
				`Untertitel laufen seit ${elapsed} live. Beim Schließen wird die Sitzung beendet, auf die letzten Untertitel gewartet und die App danach geschlossen.`,
			noteBefore:
				'Um das Fenster wegzulegen, ohne etwas zu beenden, verwenden Sie In den Infobereich minimieren – oder aktivieren Sie',
			noteEmphasis: 'Im Infobereich weiterlaufen lassen, wenn ich dieses Fenster schließe',
			noteAfter: '.',
			keep: 'Weiter untertiteln',
			stop: 'Beenden und schließen',
			whisperPending: (seconds: number) =>
				`Die lokale Transkription muss noch ${seconds} s Audio verarbeiten. Beim Schließen bekommt sie dafür einige Sekunden, danach wird der Rest verworfen und das Transkript bleibt unvollständig.`
		},
		trayHide: {
			title: 'Live Translation läuft weiter',
			bodyBefore:
				'Sie haben festgelegt, dass die App beim Schließen dieses Fensters im Infobereich weiterläuft, also verschwindet sie aus der Taskleiste',
			bodyRunning: 'und untertitelt weiter.',
			bodyIdle: 'bleibt aber bereit.',
			bodyAfter:
				'Ihr Symbol bleibt im Infobereich neben der Uhr – von dort öffnen Sie die App, blenden das Overlay ein oder aus, beenden die Sitzung oder schließen die App.',
			noteBefore: 'Wird einmal gesagt. Wieder ausschalten mit',
			noteEmphasis: 'Im Infobereich weiterlaufen lassen, wenn ich dieses Fenster schließe',
			noteAfter: '.',
			hide: 'Verstanden – in den Infobereich',
			quit: 'Stattdessen beenden'
		},
		aiConsent: {
			title: (vendor: string) => `Audio an ${vendor} senden?`,
			body: (vendor: string) =>
				`Mit dieser Engine geht das aufgenommene Audio von diesem Computer an ${vendor}, um untertitelt zu werden – mit allem, was darin gesagt wird, auch Namen und anderen personenbezogenen Daten. Es läuft über Ihr eigenes Konto und Ihren API-Schlüssel, zu den Bedingungen von ${vendor}, die Ihnen dafür Kosten berechnen können. Der Entwickler dieser App erhält nichts.`,
			note: 'Wird einmal pro Anbieter gefragt. Lokale Transkription und die integrierte Demo senden nichts. Die Datenschutzerklärung:',
			send: (vendor: string) => `An ${vendor} senden`,
			cancel: 'Abbrechen'
		}
	},

	overlay: {
		placeholder: (size: number) => `Untertitel sitzen hier, zwei Zeilen mit ${size} px.`,
		dragToPlace: 'Zum Platzieren ziehen',
		moveMode: 'Verschiebemodus',
		paused: 'Untertitel sind im Overlay pausiert',
		keysLocks: 'verankert',
		keysCancels: 'bricht ab',
		keysNudge: 'verschieben',
		keyEnter: 'Eingabe',
		keyEscape: 'Esc',
		keyArrows: 'Pfeiltasten',
		size: 'Größe',
		smaller: 'Kleinere Untertitel',
		larger: 'Größere Untertitel',
		snapToBottom: 'Unten ausrichten',
		lock: 'An Position verankern',
		origin: {
			microphone: 'Raum',
			system: 'Remote'
		}
	},

	// One sentence per failure the core can name (`src-tauri/src/errors.rs`). The technical
	// detail is appended in parentheses by `describeError`, so none of these end in a full
	// stop. Keep the ids and the keys in step: `errors.test.ts` reads the Rust file and fails
	// if a failure the core can report has no sentence here.
	error: {
		whisperModel: 'Das Transkriptionsmodell konnte nicht vorbereitet werden',
		whisperNoSpace: 'Nicht genügend freier Speicherplatz zum Herunterladen dieses Modells',
		whisperCpu:
			'Die lokale Transkription kann auf diesem Prozessor nicht laufen; wählen Sie eine andere Engine, etwa die integrierte Demo',
		whisperSession:
			'Die lokale Transkription konnte nicht abgeschlossen werden; das Transkript ist möglicherweise unvollständig',
		deviceEnumeration: 'Windows konnte die Audiogeräte nicht auflisten',
		keychain: 'Die Windows-Anmeldeinformationsverwaltung hat die Anfrage abgelehnt',
		apiKeyFormat:
			'Der API-Schlüssel wurde nicht gespeichert. Kopieren Sie ihn erneut von der Seite des Anbieters: Dieser enthält ein Leerzeichen oder ein Zeichen, das in keinem API-Schlüssel vorkommt',
		demoUnavailable: 'Die integrierte Demonstration konnte nicht vorbereitet werden',
		sessionStart: 'Die Sitzung konnte nicht gestartet werden',
		sessionPause: 'Die Sitzung konnte nicht pausiert oder fortgesetzt werden',
		sessionFallback: 'Die Quelle konnte nicht mit einer anderen Engine fortgesetzt werden',
		audioTestStart: 'Der Audiotest konnte diese Quelle nicht öffnen',
		overlayWindow: 'Das Overlay-Fenster hat nicht reagiert',
		operatorWindow: 'Das Hauptfenster hat nicht reagiert',
		transcriptWrite: 'Das Transkript konnte nicht geschrieben werden',
		recoveryWrite: 'Die Wiederherstellungskopie konnte nicht geschrieben werden',
		recoveryRead: 'Die Wiederherstellungskopie der letzten Sitzung konnte nicht gelesen werden',
		recoveryDelete: 'Die Wiederherstellungskopie konnte nicht gelöscht werden',
		historyStorage: 'Der Verlaufsordner konnte nicht gelesen oder geändert werden',
		captionLogStorage: 'Die Untertitelprotokolldatei konnte nicht geschrieben werden',
		historySessionDeleted: 'Diese Sitzung wurde gelöscht und kann nicht mehr umbenannt werden',
		openLink: 'Windows konnte die Seite nicht im Browser öffnen',
		taskFailed: 'Eine Hintergrundaufgabe wurde unerwartet beendet',
		micStream:
			'Das Mikrofon sendet kein Audio mehr. Prüfen Sie die Verbindung unter Windows-Einstellungen > System > Sound (ms-settings:sound) und versuchen Sie es erneut',
		micCapture:
			'Die Mikrofonaufnahme ist fehlgeschlagen. Falls der Zugriff blockiert ist, aktivieren Sie ihn unter Windows-Einstellungen > Datenschutz und Sicherheit > Mikrofon (ms-settings:privacy-microphone) und starten Sie erneut',
		micNone:
			'An diesen PC ist kein Mikrofon angeschlossen. Schließen Sie eines an oder wählen Sie Systemaudio',
		systemCapture:
			'Die Aufnahme des Systemaudios ist fehlgeschlagen. Prüfen Sie die ausgewählte Ausgabe unter Windows-Einstellungen > System > Sound (ms-settings:sound) und versuchen Sie es erneut',
		applicationClosed:
			'Die untertitelte Anwendung wurde geschlossen. Öffnen Sie sie, wählen Sie sie erneut aus und starten Sie erneut',
		outputDisconnected:
			'Die untertitelte Ausgabe wurde getrennt oder deaktiviert. Wählen Sie eine andere Ausgabe und starten Sie erneut',
		providerRejected:
			'Der Anbieter hat die Verbindung abgelehnt – prüfen Sie den API-Schlüssel und den Modellzugriff',
		deeplPaidPlan:
			'DeepL Voice erfordert einen kostenpflichtigen DeepL-API-Tarif; kostenlose API-Schlüssel, die auf :fx enden, können keine Sprachsitzung öffnen',
		providerStopped: 'Der Anbieter hat die Sitzung beendet',
		providerReconnecting: 'Die Verbindung wurde unterbrochen; Neuverbindung läuft',
		lmstudioUnreachable:
			'LM Studio hat nicht geantwortet – prüfen Sie, ob es mit gestartetem lokalen Server läuft',
		lmstudioModel:
			'LM Studio hat dieses Modell nicht geladen – laden Sie es in LM Studio oder löschen Sie den Modellnamen, um das geladene zu verwenden',
		lmstudioTimeout: 'LM Studio hat für eine Untertitelzeile zu lange gebraucht',
		lmstudioRequest: 'LM Studio hat die Übersetzungsanfrage abgelehnt',
		zoomLink:
			'Dies ist kein Zoom-Untertitel-Link. Wählen Sie im Meeting Manuellen Untertitler einrichten und kopieren Sie das API-Token erneut',
		zoomRefused:
			'Zoom hat den Untertitel-Link abgelehnt: Er ist möglicherweise abgelaufen, wurde widerrufen oder unvollständig kopiert. Kopieren Sie ein neues API-Token',
		zoomNotSharing: 'Es werden keine Untertitel mit Zoom geteilt'
	}
};
