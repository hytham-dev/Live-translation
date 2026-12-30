<script lang="ts">
	import WhisperModels from '../WhisperModels.svelte';
	import { t } from '../i18n';
	import { options } from '../stores';
	import { PROVIDER_META, isLocalWhisper, modelIdParts, modelLabel, rateParts } from '../providers';
	import { preflightContext } from '../operatorContext';
	import type { Provider } from '../types';
	import type { SetupActions } from '../setupActions';

	/** Step 03: the engines that serve the chosen mode, with what each costs. */
	let {
		actions,
		locked,
		browserMode
	}: { actions: SetupActions; locked: boolean; browserMode: boolean } = $props();
	const preflight = preflightContext();

	// Each mode is served by its own backends; this step lists the ones for the current mode.
	const modeProviders = $derived<Provider[]>(
		$options.mode === 'translate'
			? ['gemini', 'openai', 'deepl', 'qwen', 'lmstudio', 'whisper-translate']
			: ['whisper', 'mistral', 'gemini-transcribe', 'openai-transcribe', 'ondevice']
	);
</script>

<section class="rail-section">
	<div class="step-head">
		<span class="step-no">03</span>
		<h2 class="kicker">{$t.rail.step.engine}</h2>
	</div>
	<div class="engines">
		{#each modeProviders as id (id)}
			{@const p = PROVIDER_META[id]}
			{@const rate = rateParts(p, $t)}
			<!-- Whisper on a processor it was not built for stays listed, so the operator learns
			     why it is missing, but cannot be chosen. -->
			{@const refused = isLocalWhisper(id) && preflight.whisperRefused}
			<!-- The model id breaks only between its words (`modelIdParts`). -->
			{@const model = modelIdParts(modelLabel(p, $t))}
			<button
				class="engine ui-card"
				disabled={locked || refused}
				aria-pressed={$options.provider === id}
				onclick={() => actions.setProvider(id)}
			>
				<span class="engine-body">
					<span class="engine-name">{$t.provider.vendor[id]}</span>
					<span class="engine-model">
						{#if model.length > 1}{#each model as part, i (i)}{#if i}<wbr />{/if}<span
									class="model-part"
								>
									{part}
								</span>{/each}{:else}{model[0]}{/if}
					</span>{#if id === 'gemini-transcribe'}<span class="hint">
							{$t.design.geminiTranscribeSummary}
						</span>{/if}{#if id === 'deepl'}<span class="hint">
							{$t.provider.deeplNote}
						</span>{/if}{#if refused}<span class="hint">
							{$t.whisper.cpuUnsupported(preflight.whisperCpuMissing)}
						</span>{/if}
				</span>
				<span class="engine-rate">{rate[0]}<span class="unit">{rate[1]}</span></span>
			</button>
		{/each}
	</div>
	{#if $options.provider === 'lmstudio'}
		<div class="lmstudio-settings">
			<label>
				<span>{$t.provider.lmstudioBaseUrl}</span>
				<input
					type="url"
					disabled={locked}
					placeholder="http://127.0.0.1:1234/v1"
					value={$options.lmstudioBaseUrl ?? ''}
					oninput={(event) =>
						options.update((o) => ({ ...o, lmstudioBaseUrl: event.currentTarget.value }))}
				/>
			</label>
			<label>
				<span>{$t.provider.lmstudioModel}</span>
				<input
					type="text"
					disabled={locked}
					placeholder={$t.provider.lmstudioModelHint}
					value={$options.lmstudioModel ?? ''}
					oninput={(event) =>
						options.update((o) => ({ ...o, lmstudioModel: event.currentTarget.value }))}
				/>
			</label>
			<p class="hint">{$t.provider.lmstudioNote}</p>
		</div>
	{/if}
	{#if isLocalWhisper($options.provider)}<WhisperModels {locked} {browserMode} />{/if}
</section>

<style>
	/* Direct children of the rail's scrolling column keep their height rather than
	   compress, so a short window scrolls instead of clipping text. */
	.kicker {
		flex: 0 0 auto;
	}

	.engines {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}
	.engine {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-3) var(--space-3);
	}
	.engine-body {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		min-width: 0;
	}
	.engine-name {
		font-size: var(--type-body);
		font-weight: 500;
		line-height: 1;
		color: var(--text-secondary);
	}
	.engine[aria-pressed='true'] .engine-name {
		color: var(--text-body);
		font-weight: 600;
	}
	.engine-model {
		font-family: var(--font-mono);
		font-size: var(--type-caption);
		line-height: var(--leading-tight);
		color: var(--text-muted);
		overflow-wrap: anywhere;
	}
	/* Each part of an id stays whole; the line breaks only at the `<wbr>` between parts. */
	.model-part {
		white-space: nowrap;
	}
	.engine-rate {
		margin-left: auto;
		font-family: var(--font-mono);
		font-size: var(--type-small);
		font-weight: 500;
		line-height: 1;
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.engine[aria-pressed='true'] .engine-rate {
		color: var(--accent-soft);
	}
	/* The unit stays grey when the selected engine turns its rate mint. */
	.engine-rate .unit {
		color: var(--text-muted);
	}
	.lmstudio-settings {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-top: var(--space-2);
	}
	.lmstudio-settings label {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		font-size: var(--type-caption);
		color: var(--text-secondary);
	}
	.lmstudio-settings input {
		font-family: var(--font-mono);
		font-size: var(--type-small);
		color: var(--text-body);
		background: var(--surface-2, transparent);
		border: 1px solid var(--border, currentColor);
		border-radius: var(--radius-control);
		padding: var(--space-1) var(--space-2);
	}
	.lmstudio-settings .hint {
		font-size: var(--type-caption);
		color: var(--text-muted);
		margin: 0;
	}
</style>
