// Keeps the core and the overlay window in step with the operator window. Every effect here
// pushes state out and none reads anything back, so each one is a plain mirror of a store.

import { fromStore, get } from 'svelte/store';
import { untrack } from 'svelte';
import { shouldGuardClose } from './document';
import { locale, t } from './i18n';
import { recovery, spoolFailure, startRecoverySpool } from './recovery';
import {
	closeToTray,
	globalShortcuts,
	mediaKeyToggle,
	isRunning,
	markers,
	options,
	recoveryEnabled,
	sessionState,
	statusMessage,
	transcript,
	transcriptDirty,
	trackEngines
} from './stores';
import { api, on } from './tauri';
import { listenAll } from './coreEvents';
import { globalShortcutStatus } from './globalShortcuts';
import { captionLanguageOf, secondCaptionLanguageOf } from './types';
import type { OverlayController } from './overlayController.svelte';
import type { SessionClock } from './sessionClock.svelte';

/** Start mirroring. Call while the operator page initialises: each mirror is an effect and
 *  stops with the page. A browser preview has no core and no second window, so nothing runs. */
export function syncNative({
	desktop,
	overlay,
	clock
}: {
	desktop: boolean;
	overlay: OverlayController;
	clock: SessionClock;
}) {
	if (!desktop) return;
	const running = fromStore(isRunning);
	const dirty = fromStore(transcriptDirty);
	const trayOnClose = fromStore(closeToTray);
	const systemWideKeys = fromStore(globalShortcuts);
	const mediaKey = fromStore(mediaKeyToggle);
	const state = fromStore(sessionState);
	const spooling = fromStore(recoveryEnabled);
	const messages = fromStore(t);
	const interfaceLocale = fromStore(locale);
	const setup = fromStore(options);
	const engines = fromStore(trackEngines);

	// The core's close guard. While it and the tray preference are both false a close is not
	// intercepted at all, so a wedged renderer cannot produce an unclosable window.
	$effect(() => {
		void api.setCloseGuard(shouldGuardClose(dirty.current, running.current)).catch(() => {});
	});

	// The tray preference is a standing setting rather than something session state decides,
	// so the core tracks it separately.
	$effect(() => {
		void api.setCloseToTray(trayOnClose.current).catch(() => {});
	});

	// The system-wide keys are held only while the switch is on and a session is running or
	// paused, so an idle app holds none. The answer says which the system refused; after Stop
	// the last one is kept, so Settings can still name a refused key, until the switch is off.
	$effect(() => {
		const enabled = systemWideKeys.current;
		const active = running.current;
		const media = mediaKey.current;
		void api
			.setGlobalShortcuts(enabled, active, media)
			.then((status) => {
				if (active || !enabled || media) globalShortcutStatus.set(status);
			})
			.catch(() => {});
	});

	// The tray menu must never describe a state the app has left: pushed on every change, and
	// once on mount. Its status line gives the session's length in whole minutes, so a running
	// session crosses IPC once a minute rather than with every tick of the clock (review E3):
	// the derived value only changes, and the effect only runs, when the minute does.
	const trayMinutes = $derived(running.current ? Math.floor(clock.elapsedMs / 60_000) : 0);
	$effect(() => {
		const m = messages.current;
		void api
			.setTrayState(running.current, overlay.overlayVisible, {
				open: m.design.trayOpen,
				quit: m.design.trayQuit,
				stop: m.design.trayStop,
				show: m.design.trayShow,
				hide: m.design.trayHide,
				status: `${m.state[state.current]}${running.current ? ' · ' + m.design.trayElapsed(trayMinutes) : ''}`
			})
			.catch(() => {});
	});

	// The opt-in crash spool (issue #25): only the unsaved part of the transcript, and only
	// while the operator has asked for it.
	$effect(() => {
		if (!spooling.current) return;
		return startRecoverySpool(
			() => (get(transcriptDirty) ? get(transcript) : null),
			(error) => statusMessage.set(spoolFailure(error)),
			recovery,
			() => get(markers)
		);
	});

	// The overlay is a separate webview, so the operator's interface language and the
	// audience's caption language are pushed to it the same way the caption size is — on load,
	// which also syncs the rest of the appearance, and on every change. One effect, so load
	// sends one config rather than one per language. Derived, so a change to some other
	// option (the audio source, say) does not push the whole appearance again.
	const captionLanguage = $derived(captionLanguageOf(setup.current));
	const secondCaptionLanguage = $derived(secondCaptionLanguageOf(setup.current));
	$effect(() => {
		// A source can change its caption language without changing the saved setup.
		void engines.current;
		overlay.pushOverlayConfig({
			locale: interfaceLocale.current,
			captionLanguage,
			secondCaptionLanguage
		});
	});

	// A notice on the overlay waits for the break to end (`overlayNotice.ts`): the session's
	// state arms it, and Stop takes it down, so a notice never outlives its session.
	$effect(() => {
		const current = state.current;
		untrack(() => overlay.noteSessionState(current));
	});
	$effect(() => {
		if (!running.current) untrack(() => overlay.clearNotice());
	});

	// …and once more whenever the overlay says it is ready (U5). A push only reaches listeners
	// already registered, so an overlay that loaded after the push above — a cold start, a
	// WebView2 reload — would otherwise wait for the operator to change something. The answer
	// is the whole of it: appearance, both caption languages, the interface language and
	// whether move mode is on.
	$effect(() => {
		return listenAll([
			on.overlayState((msg) => {
				if (msg.ready !== true) return;
				overlay.pushOverlayConfig({
					locale: interfaceLocale.current,
					interactive: overlay.moveOverlay
				});
			})
		]).stop;
	});
}
