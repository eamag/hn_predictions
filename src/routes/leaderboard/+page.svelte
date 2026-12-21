<script lang="ts">
	import { ChevronRight, Users, Layers, SlidersHorizontal } from '@lucide/svelte';
	import { rows } from '#lib/data.ts';
	import { ranking, percent, count } from '#lib/model.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Topic from '#lib/components/Topic.svelte';
	import Select from '#lib/components/Select.svelte';
	let group = $state<'author' | 'topic'>('author');
	let sample = $state('');
	let threshold = $state('');
	let order = $state('');
	let limit = $state(25);
	const pool = $derived(
		rows.filter((p) =>
			sample === 'archive'
				? !!p.label
				: sample === 'rescored'
					? !!p.rescored
					: sample === 'cited'
						? !!p.cited
						: true
		)
	);
	const leaders = $derived.by(() => {
		const list = ranking(pool, group, Number(threshold) || (sample === 'cited' ? 1 : 10));
		if (order === 'rate')
			list.sort((a, b) => b.accuracy!.rate - a.accuracy!.rate || b.settled - a.settled);
		if (order === 'count') list.sort((a, b) => b.settled - a.settled);
		return list;
	});
	function url(name: string) {
		const params = new URLSearchParams({ [group]: name });
		if (sample === 'cited') params.set('status', 'cited');
		if (sample === 'archive') params.set('status', 'archive');
		if (sample === 'rescored') params.set('status', 'rescored');
		return '/?' + params;
	}
</script>

<svelte:head>
	<title>Leaderboard · HN Predictions</title><meta
		name="description"
		content="Compare Hacker News forecasters and topics by their track record and uncertainty."
	/>
</svelte:head>
<div class="intro">
	<h1>Leaderboard</h1>
	<p class="lead">See who got it right and which topics proved hardest to predict.</p>
</div>
<div class="toolbar">
	<div class="switch">
		<button
			aria-pressed={group === 'author'}
			onclick={() => {
				group = 'author';
				limit = 25;
			}}
		>
			<Users size={16} />Forecasters
		</button>
		<button aria-pressed={group === 'topic'} onclick={() => (group = 'topic')}>
			<Layers size={16} />Topics
		</button>
	</div>
	<div class="controls">
		<Select
			label="Source"
			placeholder="All records"
			items={{ cited: 'With evidence', rescored: 'Re-checked archive', archive: '2024 archive' }}
			value={sample}
			change={(v) => {
				sample = v;
				threshold = '';
				limit = 25;
			}}
		/>
		<Select
			label="Minimum settled predictions"
			icon={SlidersHorizontal}
			placeholder={sample === 'cited' ? '1+ settled' : '10+ settled'}
			items={sample === 'cited'
				? { 5: '5+ settled', 10: '10+ settled' }
				: { 1: '1+ settled', 5: '5+ settled', 20: '20+ settled' }}
			value={threshold}
			change={(v) => {
				threshold = v;
				limit = 25;
			}}
		/>
		<Select
			label="Rank by"
			placeholder="Lower bound"
			items={{ rate: 'Hit rate', count: 'Most settled' }}
			value={order}
			change={(v) => (order = v)}
		/>
	</div>
</div>
<div class="panel table">
	<div class="row header eyebrow">
		<span>#</span><span>{group === 'author' ? 'Forecaster' : 'Topic'}</span><span>
			Correct
		</span><span>Hit rate</span><span class="ci">95% confidence interval</span>
	</div>
	{#each leaders.slice(0, limit) as item, i (item.name)}
		{const a = $derived(item.accuracy!)}
		<a href={url(item.name)} class="row person">
			<span class="rank mono">{i + 1}</span>
			<strong>
				{#if group === 'author'}<Avatar name={item.name} size={22} />{item.name}{:else}<Topic
						name={item.name}
					/>{/if}
			</strong>
			<span class="ratio">{count(item.correct)} / {count(item.settled)}</span>
			<b>{percent(a.rate)}</b>
			<div class="bounds">
				<div class="track">
					<span style:left={a.low * 100 + '%'} style:width={(a.high - a.low) * 100 + '%'}></span>
					<i style:left={a.rate * 100 + '%'}></i>
				</div>
				<span class="mono">{percent(a.low)}–{percent(a.high)}</span>
			</div>
			<ChevronRight size={16} />
		</a>
	{:else}<p class="empty">No records meet that threshold. Try a smaller minimum.</p>{/each}
	{#if limit < leaders.length}<div class="next">
			<button class="btn" onclick={() => (limit += 25)}>
				Show more ({leaders.length - limit} left)
			</button>
		</div>{/if}
</div>
<div class="notes">
	<p>
		Only correct and incorrect verdicts count. The default sort uses the lower end of the 95% Wilson
		interval, so a single lucky call carries less weight. Select a row to read the predictions.
	</p>
	<p>
		{sample === 'cited'
			? 'Source-backed verdicts include audited 2024–26 claims and re-checked archive entries.'
			: sample === 'rescored'
				? 'Re-checked archive predictions replace ambiguous or erroneous 2024 labels while keeping the originals on each row.'
				: 'Unchecked archive rows keep their 2024 label for provenance; unverified “mostly correct” and “mostly wrong” labels display as Unresolved. Re-checked rows use source-backed verdicts.'}
		<a class="link" href="/methodology#accuracy">How scoring works</a>
	</p>
</div>

<style>
	.intro {
		padding-block: 46px 32px;
	}
	.toolbar,
	.switch,
	.switch button,
	.controls,
	.bounds,
	strong {
		display: flex;
		align-items: center;
	}
	.toolbar {
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 14px;
		margin-bottom: 17px;
	}
	.switch {
		gap: 2px;
		padding: 3px;
		border: 1px solid var(--line);
		background: var(--soft);
		border-radius: 9px;
	}
	.switch button {
		gap: 7px;
		color: var(--muted);
		font-size: 14px;
		font-weight: 550;
		padding: 6px 15px;
		border: 1px solid transparent;
		border-radius: 6px;
	}
	.switch button[aria-pressed='true'] {
		border-color: var(--line);
		color: var(--ink);
		background: var(--panel);
		box-shadow: 0 1px 2px #1618140a;
	}
	.controls {
		gap: 8px;
	}
	.table {
		overflow: hidden;
	}
	.row {
		display: grid;
		grid-template-columns: 42px 1fr 0.6fr 0.6fr 1.5fr 16px;
		align-items: center;
		gap: 18px;
		padding: 15px 24px;
	}
	.header {
		padding-block: 14px;
		background: var(--soft);
	}
	.person,
	.next {
		border-top: 1px solid var(--line);
	}
	.person {
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.person:hover {
		background: var(--soft);
	}
	.person:hover strong {
		color: var(--accent);
	}
	strong {
		gap: 10px;
		font-weight: 595;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.ratio,
	.rank,
	.bounds,
	.person :global(svg:last-child) {
		color: var(--muted);
	}
	.rank {
		font-size: 13px;
	}
	.bounds {
		gap: 20px;
		font-size: 12px;
	}
	.track {
		height: 4px;
		background: var(--line);
		border-radius: 3px;
		position: relative;
		flex: 1;
	}
	.track span,
	.track i {
		position: absolute;
	}
	.track span {
		height: 6px;
		top: -1px;
		border-radius: 4px;
		background: var(--orange);
		opacity: 0.55;
	}
	.track i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		transform: translate(-50%, -3px);
		background: var(--orange);
	}
	.notes {
		margin: 22px 0 0;
		color: var(--muted);
		font-size: 14px;
		max-width: 720px;
		line-height: 1.7;
	}
	.notes p + p {
		margin-top: 7px;
	}
	.next,
	.empty {
		text-align: center;
		padding: 15px;
	}
	@media (max-width: 850px) {
		.row {
			grid-template-columns: 26px 1fr 90px 68px 1fr 14px;
			gap: 10px;
			padding: 14px;
		}
		.bounds {
			flex-direction: column;
			align-items: stretch;
			font-size: 11px;
			gap: 10px;
		}
		.track {
			flex: none;
		}
		.bounds .mono {
			text-align: center;
		}
		.ci {
			text-align: center;
		}
	}
	@media (max-width: 665px) {
		.intro {
			padding-block: 26px;
		}
		.controls {
			width: 100%;
			gap: 6px;
		}
		.controls :global(label) {
			font-size: 12px;
			padding: 0 6px;
			gap: 3px;
		}
		.row {
			grid-template-columns: 19px 1fr 72px 54px;
			gap: 6px 8px;
			padding: 13px 12px;
		}
		.person {
			font-size: 12.5px;
		}
		.person > :global(svg),
		.ci {
			display: none;
		}
		.bounds {
			grid-column: 2/-1;
			flex-direction: row;
			align-items: center;
			font-size: 10px;
			gap: 12px;
		}
		.track {
			flex: 1;
		}
		.header {
			font-size: 10px;
		}
		.switch {
			width: 100%;
		}
		.switch button {
			flex: 1;
			justify-content: center;
		}
		.ratio {
			font-size: 12px;
		}
		strong {
			gap: 6px;
		}
		.notes {
			font-size: 13px;
		}
	}
</style>
