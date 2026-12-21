<script lang="ts">
	import { ArrowUpRight, Layers, Users, Target, Hourglass } from '@lucide/svelte';
	import { rows, years } from '#lib/data.ts';
	import { count, percent, summarize } from '#lib/model.ts';
	import Horizon from './Horizon.svelte';
	const overview = summarize(rows);
	const accuracy = overview.accuracy!;
	const people = (arr: typeof rows) => new Set(arr.map((r) => r.author).filter(Boolean)).size;
	const annual = years
		.filter((y) => y.length === 4)
		.reverse()
		.map((y) => rows.filter((p) => p.year === y));
	const sums = annual.map((a) => a.length);
	const authors = annual.map(people);
	const latest = annual.at(-1)!;
</script>

{#snippet histogram(values: number[], unit: string)}
	<div class="spark" aria-label={unit + ' by annual thread'} role="img">
		{#each values as n, i}
			<span
				style:height={Math.max(3, Math.round((32 * n) / Math.max(...values))) + 'px'}
				title={annual[i][0].year + ' · ' + count(n) + ' ' + unit}
			></span>
		{/each}
	</div>
{/snippet}
<div class="intro">
	<div>
		<h1>Prediction explorer</h1>
		<p class="lead">What Hacker News got right, got wrong, and what’s still open.</p>
	</div>
	<div class="art"><Horizon /></div>
</div>
<div class="overview panel">
	<div class="metric">
		<div>
			<div class="title"><Layers />Predictions</div>
			<strong>{count(overview.total)}</strong>
		</div>
		{@render histogram(sums, 'predictions')}
	</div>
	<div class="metric">
		<div>
			<div class="title"><Users />Forecasters</div>
			<strong>{count(people(rows))}</strong>
		</div>
		{@render histogram(authors, 'forecasters')}
	</div>
	<a href="/methodology#accuracy" class="metric rate">
		<div>
			<div class="title"><Target />Hit rate</div>
			<strong>{percent(accuracy.rate)}</strong>
		</div>
		<div class="confidence">
			<span>95% CI</span><br />{percent(accuracy.low)}–{percent(accuracy.high)}
		</div>
	</a>
	<a href={'/?year=' + latest[0].year + '&status=open'} class="metric latest">
		<div>
			<div class="title"><Hourglass />Open for {latest[0].year}</div>
			<strong>{count(summarize(latest).open)}</strong>
		</div>
		<div class="arrow"><ArrowUpRight size={19} /></div>
	</a>
</div>

<style>
	.intro {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: clamp(154px, 13.7vw, 181px);
		position: relative;
	}
	.art {
		position: absolute;
		width: min(52%, 580px);
		bottom: 0;
		right: 12px;
		pointer-events: none;
	}
	.overview {
		display: grid;
		grid-template-columns: 1fr 1fr 1.13fr 0.95fr;
		padding-block: 22px;
	}
	.metric {
		padding: 0 clamp(17px, 2.1vw, 31px);
		display: flex;
		align-items: end;
		gap: 8px;
		justify-content: space-between;
		min-width: 0;
	}
	.metric + .metric {
		border-left: 1px solid var(--line);
	}
	.title {
		display: flex;
		gap: 7px;
		align-items: center;
		color: var(--muted);
		font-weight: 510;
		font-size: 13px;
		letter-spacing: -0.13px;
		white-space: nowrap;
	}
	.title :global(svg) {
		width: 15px;
		height: 15px;
		stroke-width: 1.8;
	}
	strong {
		font-weight: 650;
		display: block;
		line-height: 1.05;
		letter-spacing: -1.1px;
		font-size: 29px;
		margin-top: 9px;
		font-variant-numeric: tabular-nums;
	}
	.spark {
		display: flex;
		gap: 3px;
		align-items: end;
		height: 34px;
		padding-bottom: 2px;
	}
	.spark span {
		display: block;
		min-width: 4px;
		background: var(--orange);
		opacity: 0.7;
		border-radius: 1px;
	}
	.spark span:last-child {
		opacity: 1;
	}
	.metric:nth-child(2) .spark span {
		background: #8898b3;
	}
	.confidence {
		font-size: 12px;
		letter-spacing: -0.1px;
		line-height: 1.55;
		color: var(--muted);
		font-family: var(--mono);
		text-align: right;
	}
	.confidence span {
		font-size: 11px;
		letter-spacing: 0.03em;
	}
	.arrow {
		border: 1px solid var(--line);
		background: var(--paper);
		width: 34px;
		height: 34px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--secondary);
		align-self: center;
	}
	.latest:hover .arrow {
		background: var(--orange);
		color: white;
		border-color: var(--orange);
	}
	.metric:hover:is(a) .title {
		color: var(--accent);
	}
	@media (max-width: 1050px) {
		.art {
			width: 46%;
			right: 0;
		}
		.spark {
			gap: 2px;
		}
		.spark span {
			min-width: 3px;
		}
		.metric {
			padding: 0 16px;
		}
		.overview {
			grid-template-columns: 1fr 1fr 1.2fr 0.95fr;
		}
	}
	@media (max-width: 870px) {
		.spark {
			display: none;
		}
		.art {
			width: 39%;
		}
		.confidence {
			font-size: 10px;
		}
		.lead {
			max-width: 365px;
		}
		.overview {
			grid-template-columns: 0.9fr 0.9fr 1.42fr 1.06fr;
		}
		.arrow {
			width: 26px;
			height: 26px;
		}
		.latest {
			gap: 4px;
		}
		.metric {
			padding: 0 12px;
		}
		strong {
			font-size: 25px;
		}
	}
	@media (max-width: 700px) {
		.overview {
			grid-template-columns: 1fr 1fr;
			row-gap: 16px;
			padding-block: 16px;
		}
		.metric:nth-child(3) {
			border: none;
		}
		.metric {
			padding: 0 16px;
		}
		.spark {
			display: flex;
			gap: 2px;
		}
		.intro {
			min-height: 155px;
			align-items: flex-start;
			padding-top: 26px;
		}
		.art {
			width: 48%;
		}
		.lead {
			max-width: 62%;
			margin-top: 7px;
		}
		.title {
			font-size: 12px;
		}
		strong {
			margin-top: 5px;
		}
		.confidence {
			font-size: 10px;
		}
	}
	@media (max-width: 480px) {
		.spark {
			display: none;
		}
		.metric {
			padding: 0 13px;
		}
		.rate {
			display: block;
			position: relative;
		}
		.confidence {
			display: flex;
			font-size: 10px;
			text-align: left;
			gap: 5px;
			white-space: nowrap;
			margin-top: 4px;
			letter-spacing: -0.4px;
		}
		.confidence span {
			font-size: 10px;
			letter-spacing: -0.4px;
		}
		.confidence br {
			display: none;
		}
		.latest {
			align-items: start;
		}
		.latest .arrow {
			align-self: center;
		}
		.lead {
			max-width: 72%;
			font-size: 13px;
		}
		.intro {
			min-height: 147px;
		}
		.art {
			width: 52%;
		}
		.title {
			gap: 5px;
		}
		strong {
			font-size: 23px;
		}
	}
	@media (max-width: 400px) {
		.confidence {
			font-size: 9.5px;
			gap: 3px;
		}
		.art {
			width: 45%;
		}
		.latest .arrow {
			width: 20px;
			height: 20px;
			align-self: center;
		}
		.arrow :global(svg) {
			width: 14px;
		}
		.title {
			font-size: 11.5px;
		}
		.lead {
			max-width: 80%;
		}
	}
</style>
