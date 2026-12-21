<script lang="ts">
	import { Check, X, CircleDashed, CircleHelp, CircleMinus } from '@lucide/svelte';
	import { labels, type Status } from '#lib/model.ts';
	let { status }: { status: Status } = $props();
	const icons = {
		correct: Check,
		wrong: X,
		open: CircleDashed,
		unresolved: CircleHelp,
		mixed: CircleMinus
	};
	const Icon = $derived(icons[status]);
</script>

<span class={'tag ' + status}><Icon size={14} strokeWidth={2.25} />{labels[status]}</span>

<style>
	.tag {
		font-weight: 570;
		font-size: 12px;
		letter-spacing: -0.1px;
		line-height: 20px;
		padding: 2px 9px;
		border-radius: 6px;
		gap: 5px;
		white-space: nowrap;
	}
	.correct {
		color: var(--green);
		background: var(--green-bg);
	}
	.wrong {
		color: var(--red);
		background: var(--red-bg);
	}
	.open {
		color: var(--blue);
		background: var(--blue-bg);
	}
	.mixed {
		color: var(--gold);
		background: var(--gold-bg);
	}
	.unresolved {
		color: var(--secondary);
		background: var(--soft);
	}
</style>
