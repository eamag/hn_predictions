<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	let {
		label,
		value,
		placeholder,
		items,
		change,
		icon: Icon,
		active = !!value
	}: {
		label: string;
		value: string;
		placeholder: string;
		items: Record<string, string>;
		change: (value: string) => void;
		icon?: typeof ChevronDown;
		active?: boolean;
	} = $props();
</script>

<label class={['field', { active }]}>
	{#if Icon}<Icon size={16} strokeWidth={1.8} />{/if}
	<span>{items[value] ?? placeholder}</span><ChevronDown size={14} />
	<select aria-label={label} {value} onchange={(e) => change(e.currentTarget.value)}>
		<option value="">{placeholder}</option>
		{#each Object.entries(items) as [key, text]}<option value={key}>{text}</option>{/each}
	</select>
</label>

<style>
	span {
		max-width: 138px;
		text-overflow: ellipsis;
		overflow: hidden;
	}
	label :global(svg:last-of-type) {
		color: var(--muted);
		margin-left: 4px;
	}
	@media (max-width: 720px) {
		label {
			flex: 1;
			min-width: 0;
			gap: 5px;
		}
		label :global(svg:first-of-type:not(:last-of-type)) {
			display: none;
		}
		label :global(svg:last-of-type) {
			margin-left: 0;
		}
	}
</style>
