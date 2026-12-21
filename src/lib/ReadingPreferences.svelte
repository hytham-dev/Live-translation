<script lang="ts">
	import { t } from './i18n';
	import {
		options,
		overlayHoldSeconds,
		overlayPace,
		overlayCaptionLayout,
		overlayCleanSpeech,
		overlayCaptionWidth,
		overlayShowOriginal
	} from './stores';
	import { overlayContext } from './operatorContext';
	import type { CaptionLayout } from './captionLayout';
	import { DEFAULT_HOLD_SECONDS, HOLD_NEVER, HOLD_SECONDS_MAX, HOLD_SECONDS_MIN } from './reading';
	import { OVERLAY_WIDTH_MAX, OVERLAY_WIDTH_MIN } from './appearance';
	import Field from './ui/Field.svelte';
	import Select from './ui/Select.svelte';
	import Stepper from './ui/Stepper.svelte';
	import Preference from './ui/Preference.svelte';
	import FillerWordList from './FillerWordList.svelte';
	const overlay = overlayContext();
	// The seconds to return to when "until replaced" is switched off: the last timed hold
	// this panel saw, or the default when it opened already set to never expire.
	let timedHold = $state(
		$overlayHoldSeconds === HOLD_NEVER ? DEFAULT_HOLD_SECONDS : $overlayHoldSeconds
	);
	$effect(() => {
		if ($overlayHoldSeconds !== HOLD_NEVER) timedHold = $overlayHoldSeconds;
	});
</script>

<div class="reading">
	<Field label={$t.overlayControls.captionLayout}>
		<Select
			value={$overlayCaptionLayout}
			onchange={(e) => overlay.setCaptionLayout(e.currentTarget.value as CaptionLayout)}
		>
			<option value="fit">{$t.overlayControls.fitWindow}</option><option value="stable">
				{$t.overlayControls.stable}
			</option><option value="compact">{$t.overlayControls.compact}</option>
		</Select>
	</Field>
	{#if $overlayCaptionLayout === 'compact'}<Stepper
			label={$t.overlayControls.captionWidth}
			value={$overlayCaptionWidth}
			min={OVERLAY_WIDTH_MIN}
			max={OVERLAY_WIDTH_MAX}
			step={2}
			unit="ch"
			decreaseLabel={$t.overlayControls.narrower}
			increaseLabel={$t.overlayControls.wider}
			onchange={overlay.setCaptionWidth}
		/>{/if}
	<Stepper
		label={$t.usability.hold}
		value={$overlayHoldSeconds === HOLD_NEVER ? timedHold : $overlayHoldSeconds}
		min={HOLD_SECONDS_MIN}
		max={HOLD_SECONDS_MAX}
		unit="s"
		disabled={$overlayCaptionLayout === 'stable' || $overlayHoldSeconds === HOLD_NEVER}
		onchange={overlay.setHoldSeconds}
	/>
	<Preference
		label={$t.usability.holdNever}
		checked={$overlayHoldSeconds === HOLD_NEVER}
		disabled={$overlayCaptionLayout === 'stable'}
		onchange={(keep) => overlay.setHoldSeconds(keep ? HOLD_NEVER : timedHold)}
	/>
	<p>{$t.usability.holdHint}</p>
	<Field label={$t.usability.pace}>
		<Select
			value={$overlayPace}
			onchange={(e) => overlay.setPace(e.currentTarget.value === 'steady' ? 'steady' : 'immediate')}
		>
			<option value="immediate">{$t.usability.immediate}</option><option value="steady">
				{$t.usability.steady}
			</option>
		</Select>
	</Field>
	<p>{$t.usability.paceHint}</p>
	<Preference
		label={$t.overlayControls.cleanSpeech}
		note={$t.overlayControls.cleanSpeechHint}
		checked={$overlayCleanSpeech}
		onchange={overlay.setCleanSpeech}
	/>
	{#if $overlayCleanSpeech}<FillerWordList />{/if}
	<Preference
		label={$t.overlayControls.showOriginal}
		note={$t.overlayControls.showOriginalHint}
		checked={$overlayShowOriginal}
		onchange={overlay.setShowOriginal}
	/>
	{#if $options.provider === 'gemini-transcribe'}<p>{$t.usability.geminiVerbatim}</p>{/if}
</div>

<style>
	.reading {
		display: grid;
		gap: var(--space-3);
	}
	p {
		margin: 0 0 var(--space-2);
		font-size: var(--type-small);
		line-height: var(--leading-body);
		color: var(--text-muted);
	}
</style>
