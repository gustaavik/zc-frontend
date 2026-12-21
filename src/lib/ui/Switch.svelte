<!-- An on/off switch built on a checkbox, so it works with forms and keyboards. -->
<script lang="ts">
	let {
		checked = $bindable(false),
		label,
		hint,
		disabled = false,
		onchange
	}: {
		checked?: boolean;
		label: string;
		hint?: string;
		disabled?: boolean;
		onchange?: (v: boolean) => void;
	} = $props();
</script>

<label class="ui-switch">
	<span class="txt">
		<span class="label">{label}</span>
		{#if hint}
			<span class="hint">{hint}</span>
		{/if}
	</span>
	<input type="checkbox" role="switch" bind:checked {disabled} onchange={() => onchange?.(checked)}>
	<span class="track" aria-hidden="true"><span class="thumb"></span></span>
</label>

<style>
	.ui-switch {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--s4);
		min-height: 44px;
		cursor: pointer;
	}
	.txt {
		display: flex;
		flex: 1;
		flex-direction: column;
	}
	.label {
		font-weight: 600;
		font-size: var(--fs-sm);
	}
	.hint {
		color: var(--text-3);
		font-size: var(--fs-xs);
	}
	input {
		position: absolute;
		opacity: 0;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		cursor: pointer;
	}
	.track {
		display: flex;
		flex: none;
		align-items: center;
		width: 44px;
		height: 26px;
		padding: 3px;
		border-radius: var(--r-pill);
		background: var(--border-strong);
		transition: background-color var(--t-base) var(--ease-out);
	}
	.thumb {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
		transition: transform var(--t-base) var(--ease-spring);
	}
	input:checked + .track {
		background: var(--brand);
	}
	input:checked + .track .thumb {
		transform: translateX(18px);
	}
	input:focus-visible + .track {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}
	input:disabled + .track {
		opacity: 0.5;
	}
</style>
