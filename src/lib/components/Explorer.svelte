<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import {
		Search,
		X,
		CalendarDays,
		Layers,
		SlidersHorizontal,
		ArrowDownUp,
		Download,
		ChevronDown,
		ChevronLeft,
		ChevronRight,
		ArrowUpRight,
		FilterX
	} from '@lucide/svelte';
	import { rows, topics, years, more, catalogue } from '#lib/data.ts';
	import { count, formatDate, hn, labels, percent, summarize } from '#lib/model.ts';
	import { filters, select, sortNames } from '#lib/filter.ts';
	import Verdict from './Verdict.svelte';
	import Avatar from './Avatar.svelte';
	import Rating from './Rating.svelte';
	import Topic from './Topic.svelte';
	import Select from './Select.svelte';
	import Overview from './Overview.svelte';
	import Detail from './Detail.svelte';

	const outcomes = {
		...labels,
		cited: 'With evidence',
		archive: '2024 archive',
		rescored: 'Re-checked archive',
		settled: 'Correct or incorrect'
	};
	const yearOptions = Object.fromEntries(years.map((y) => ['y' + y, y]));
	let ready = $state(false);
	let search: HTMLInputElement;
	let controls: HTMLDivElement;
	let opened = $state('');
	let explanations = $state.raw<Record<string, string>>({});
	let searchStarted = false;
	let downloadError = $state(false);
	const viewUrl = $derived(page.shallow?.url ?? page.url);
	const params = $derived(ready ? viewUrl.searchParams : new URLSearchParams());
	const f = $derived(filters(params, { years, topics }));
	const filtered = $derived(select(rows, f, explanations));
	const total = $derived(filtered.length);
	const last = $derived(Math.max(1, Math.ceil(total / f.size)));
	const current = $derived(Math.min(last, f.page));
	const start = $derived((current - 1) * f.size);
	const shown = $derived(filtered.slice(start, start + f.size));
	const any = $derived(!!(f.query || f.author || f.year || f.topic || f.status || f.id));
	const summary = $derived(summarize(filtered));
	let focused = $derived(f.id || opened);
	onMount(() => {
		ready = true;
	});
	$effect(() => {
		if (f.query && !/^\s*@\S+\s*$/.test(f.query) && !searchStarted) {
			searchStarted = true;
			more()
				.then((d) => {
					explanations = Object.fromEntries(
						Object.entries(d).map(([id, v]) => [
							id,
							[v.explanation, v.labelExplanation, v.category].join(' ')
						])
					);
				})
				.catch(() => {
					searchStarted = false;
				});
		}
	});
	function update(key: string, value: string) {
		const url = new URL(viewUrl.href);
		url.searchParams.delete('id');
		url.searchParams.delete('page');
		if (key === 'q' && value.trimStart().startsWith('@')) url.searchParams.delete('author');
		if (value) url.searchParams.set(key, value);
		else url.searchParams.delete(key);
		opened = '';
		void goto(url, { replace: true, shallow: true });
	}
	function paginate(n: number) {
		update('page', n === 1 ? '' : String(n));
		controls.scrollIntoView({ block: 'start' });
	}
	function shortcuts(e: KeyboardEvent) {
		if (
			e.key === '/' &&
			!e.metaKey &&
			!e.ctrlKey &&
			!e.altKey &&
			!(e.target instanceof HTMLInputElement)
		) {
			e.preventDefault();
			search.focus();
		}
		if (e.key === 'Escape') {
			if (e.target === search) {
				update('q', '');
				search.blur();
			} else opened = '';
		}
	}
	async function download() {
		try {
			downloadError = false;
			const extra = await more();
			const predictions = filtered.map((p) => ({
				...p,
				...extra[p.id],
				commentUrl: hn(p.comment),
				threadUrl: hn(p.thread)
			}));
			const file = URL.createObjectURL(
				new Blob(
					[JSON.stringify({ asOf: catalogue.asOf, model: catalogue.model, predictions }, null, 2)],
					{ type: 'application/json' }
				)
			);
			const link = document.createElement('a');
			link.href = file;
			link.download = 'hn-predictions-' + catalogue.asOf + '.json';
			link.click();
			setTimeout(() => URL.revokeObjectURL(file), 1000);
		} catch {
			downloadError = true;
		}
	}
</script>

<svelte:window onkeydown={shortcuts} />
<svelte:head>
	<title>HN Predictions · Prediction explorer</title><meta
		name="description"
		content="Search Hacker News predictions from 2010–2027. Read the original comments, explore the forecast record and check the sources behind the verdicts."
	/>
</svelte:head>
<Overview />
<div class="controls" bind:this={controls}>
	<div class="search">
		<Search size={18} />
		<input
			type="search"
			aria-label="Search predictions"
			placeholder="Search predictions or @username"
			value={f.query}
			oninput={(e) => update('q', e.currentTarget.value)}
			bind:this={search}
		/>
		{#if f.query}<button
				aria-label="Clear search"
				onclick={() => {
					update('q', '');
					search.focus();
				}}
			>
				<X size={16} />
			</button>{:else}<kbd>/</kbd>{/if}
	</div>
	<div class="filters">
		<Select
			icon={CalendarDays}
			label="Year"
			placeholder="All years"
			items={yearOptions}
			value={f.year ? 'y' + f.year : ''}
			change={(v) => update('year', v.slice(1))}
		/>
		<Select
			icon={Layers}
			label="Topic"
			placeholder="All topics"
			items={Object.fromEntries(topics.map((t) => [t, t]))}
			value={f.topic}
			change={(v) => update('topic', v)}
		/>
		<Select
			icon={SlidersHorizontal}
			label="Verdict"
			placeholder="All verdicts"
			items={outcomes}
			value={f.status}
			change={(v) => update('status', v)}
		/>
	</div>
	<button
		class="btn download"
		title="Download matching predictions as JSON"
		aria-label="Download predictions"
		onclick={download}
	>
		<Download size={17} />
	</button>
</div>
{#if downloadError}<p role="alert">
		Couldn’t load the records. Please try the download again.
	</p>{/if}
<div class="context">
	<div class="matches" aria-live="polite">
		{#if f.author}<button class="who" onclick={() => update('author', '')}>
				<Avatar name={f.author} />{f.author}<X size={13} />
			</button>{/if}
		<span><b>{count(total)}</b> {total === 1 ? 'prediction' : 'predictions'}</span>
		{#if any}
			{#if summary.accuracy && !f.id && (!f.status || ['archive', 'cited', 'settled', 'rescored'].includes(f.status))}
				<span class="interval">
					{summary.correct}/{summary.settled} correct ({percent(summary.accuracy.rate)}) · 95% CI {percent(
						summary.accuracy.low
					)}–{percent(summary.accuracy.high)}
				</span>
			{/if}
			<a class="link" href="/">{f.id ? 'See all' : 'Clear filters'}</a>
		{:else}
			<span class="date">Updated {formatDate(catalogue.asOf)}</span>
			<a class="link evidence" href="/?status=cited">With evidence <ArrowUpRight size={13} /></a>
		{/if}
	</div>
	{#if !f.id}
		<div class="sort">
			<Select
				label="Sort by"
				placeholder="Featured"
				icon={ArrowDownUp}
				items={sortNames}
				value={f.sort}
				active={false}
				change={(v) => update('sort', v)}
			/>
		</div>
	{/if}
</div>

<section class="panel list" aria-label="Predictions">
	<div class="columns headings eyebrow" aria-hidden="true">
		<span>Prediction</span>
		<span>Year</span><span>Topic</span>
		<span class="specificity" title="How precisely a prediction can be checked, out of 5">
			Specificity
		</span>
		<span>Verdict</span><span></span>
	</div>
	{#each shown as p (p.id)}
		{const expanded = $derived(focused === p.id)}
		<article class={{ expanded }}>
			<div class="columns row">
				<div class="forecast">
					<button
						class="open"
						aria-expanded={expanded}
						aria-controls={expanded ? 'detail-' + p.id : undefined}
						onclick={() => {
							if (f.id) update('id', '');
							else opened = expanded ? '' : p.id;
						}}
					>
						{p.text}
					</button>
					<div class="by">
						{#if p.author}
							<a
								href={'/?author=' + encodeURIComponent(p.author)}
								title={'See all predictions by ' + p.author}
							>
								<Avatar name={p.author} />{p.author}
							</a>
						{:else}Unknown author{/if}
						<span class="dot">·</span>
						<a
							class="hn"
							href={hn(p.comment)}
							target="_blank"
							rel="noreferrer"
							aria-label={'View HN comment ' + p.comment}
							title="Original HN comment"
						>
							HN <ArrowUpRight size={12} />
						</a>
						{#if p.label}<span class="dot">·</span>
							{p.rescored ? 'Archive · Re-checked' : 'Archive'}{/if}
					</div>
				</div>
				<div class="year mono">{p.year}</div>
				<div class="topic"><Topic name={p.topic} /></div>
				<div
					class="specificity"
					title={p.specificity
						? p.specificity + ' out of 5'
						: 'Rated forecast · no specificity score'}
				>
					{#if p.specificity}<Rating value={p.specificity} />{:else}—{/if}
				</div>
				<div class="status"><Verdict status={p.status} /></div>
				<div class="arrow">
					{#if expanded}<ChevronDown size={17} />{:else}<ChevronRight size={17} />{/if}
				</div>
			</div>
			{#if expanded}<div id={'detail-' + p.id}><Detail {p} /></div>{/if}
		</article>
	{:else}
		<div class="empty">
			<FilterX size={26} />
			<h3>No matching predictions</h3>
			<p>Try a different year, topic, or search term.</p>
			<a class="link" href="/">Clear filters</a>
		</div>
	{/each}
	{#if total > 0 && !f.id}
		<div class="pagination">
			<span>{count(start + 1)}–{count(start + shown.length)} of {count(total)}</span>
			<div class="size">
				<Select
					label="Rows per page"
					placeholder="20 rows"
					items={{ 10: '10 rows', 50: '50 rows', 100: '100 rows' }}
					value={f.size === 20 ? '' : String(f.size)}
					active={false}
					change={(v) => update('size', v)}
				/>
			</div>
			<button
				class="btn"
				aria-label="Previous page"
				disabled={current === 1}
				onclick={() => paginate(current - 1)}
			>
				<ChevronLeft size={15} />
			</button>
			<span>Page {current} of {last}</span>
			<button
				class="btn"
				aria-label="Next page"
				disabled={current === last}
				onclick={() => paginate(current + 1)}
			>
				<ChevronRight size={15} />
			</button>
		</div>
	{/if}
</section>

<style>
	.controls,
	.filters,
	.search,
	.search button,
	.context,
	.matches,
	.who,
	.by,
	.by a,
	.pagination,
	.arrow {
		display: flex;
		align-items: center;
	}
	.controls {
		margin-top: 32px;
		gap: 10px;
		scroll-margin: 16px;
	}
	.filters {
		gap: 10px;
	}
	.search {
		min-width: 0;
		flex: 1;
		gap: 10px;
		padding: 0 13px;
		height: 40px;
		border-radius: 8px;
		border: 1px solid var(--stroke);
		background: var(--panel);
		color: var(--muted);
		box-shadow: 0 1px 2px #181a1805;
	}
	.search:focus-within {
		border-color: var(--orange);
		box-shadow: 0 0 0 3px var(--tint);
	}
	input {
		flex: 1;
		min-width: 0;
		border: 0;
		padding: 0;
		height: 100%;
		font-size: 14px;
		letter-spacing: -0.1px;
		background: transparent;
		color: var(--ink);
		outline: none;
	}
	input::placeholder {
		color: var(--muted);
		opacity: 0.94;
	}
	input::-webkit-search-cancel-button {
		display: none;
	}
	kbd {
		font: 12px var(--mono);
		border: 1px solid var(--line);
		color: var(--muted);
		padding: 0 5px;
		border-radius: 4px;
		background: var(--paper);
	}
	.download {
		width: 41px;
		padding: 0;
	}
	.context {
		margin: 18px 0 12px;
		justify-content: space-between;
		gap: 8px;
		min-height: 28px;
	}
	.matches {
		color: var(--muted);
		font-size: 13px;
		flex-wrap: wrap;
		gap: 6px 12px;
	}
	.matches b {
		font-weight: 650;
		color: var(--ink);
	}
	.evidence {
		display: inline-flex;
		align-items: center;
		gap: 2px;
	}
	.date,
	.interval {
		border-left: 1px solid var(--stroke);
		padding-left: 12px;
		line-height: 1.1;
	}
	.who {
		gap: 6px;
		color: var(--accent);
		background: var(--tint);
		border-radius: 5px;
		padding: 4px 7px;
	}
	.sort :global(label) {
		background: none;
		border: 0;
		box-shadow: none;
		padding: 0;
		gap: 6px;
		font-size: 13px;
		height: 26px;
	}
	.list {
		overflow: hidden;
	}
	.columns {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 8% 15% 12% 12% 17px;
		gap: 10px;
		padding: 0 23px;
		align-items: center;
	}
	.headings {
		height: 41px;
		background: var(--soft);
		font-size: 11.5px;
	}
	article {
		border-top: 1px solid var(--line);
	}
	.row {
		position: relative;
		padding-block: 17px;
		color: var(--secondary);
		font-size: 13px;
		min-height: 91px;
	}
	.open {
		display: block;
		color: var(--ink);
		font-size: 15px;
		line-height: 1.45;
		text-align: left;
		font-weight: 555;
		letter-spacing: -0.245px;
		overflow-wrap: anywhere;
	}
	.open::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.forecast {
		min-width: 0;
		padding-right: clamp(10px, 2.5vw, 42px);
	}
	.by {
		gap: 8px;
		color: var(--muted);
		font-size: 12.5px;
		margin-top: 7px;
		flex-wrap: wrap;
	}
	.by a {
		gap: 6px;
		position: relative;
		z-index: 1;
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	.by .hn {
		gap: 1px;
		font-size: 11.5px;
	}
	.by a:hover {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.dot,
	.arrow {
		color: var(--light);
	}
	.topic,
	.specificity,
	.status {
		display: flex;
		align-items: center;
	}
	.specificity:not(.headings *) {
		color: var(--light);
	}
	.row:hover,
	.expanded {
		background: color-mix(in srgb, var(--soft) 60%, var(--panel));
	}
	.row:hover .arrow,
	.expanded .arrow {
		color: var(--accent);
	}
	.pagination {
		gap: 14px;
		padding: 15px 23px;
		border-top: 1px solid var(--line);
		font-size: 13px;
		color: var(--muted);
	}
	.pagination .size {
		margin-left: auto;
	}
	.pagination .btn,
	.size :global(label) {
		height: 32px;
		padding-inline: 8px;
		font-size: 12px;
	}
	.empty {
		display: grid;
		place-items: center;
		gap: 8px;
		padding: 56px 20px;
		color: var(--muted);
		font-size: 14px;
		text-align: center;
	}
	.empty h3 {
		color: var(--ink);
	}
	@media (max-width: 960px) {
		.columns {
			grid-template-columns: minmax(0, 1fr) 10% 17% 14% 16px;
			padding-inline: 17px;
		}
		.specificity {
			display: none;
		}
		.filters,
		.controls {
			gap: 7px;
		}
		.filters :global(label) {
			padding: 0 9px;
			gap: 5px;
		}
		.search kbd {
			display: none;
		}
		.forecast {
			padding-right: 8px;
		}
		.open {
			font-size: 14px;
		}
	}
	@media (max-width: 850px) {
		.controls {
			flex-wrap: wrap;
		}
		.filters {
			order: 3;
			flex-basis: 100%;
		}
		.filters :global(label) {
			flex: 1;
		}
		.controls {
			margin-top: 22px;
		}
		.columns {
			grid-template-columns: minmax(0, 1fr) 9% 19% 16% 14px;
		}
		.date {
			display: none;
		}
		.interval {
			order: 3;
			flex-basis: 100%;
			padding: 0;
			border: 0;
			font-size: 11px;
			line-height: 1.5;
		}
	}
	@media (max-width: 700px) {
		.headings {
			display: none;
		}
		article:first-of-type {
			border-top: 0;
		}
		.row {
			display: flex;
			gap: 6px 14px;
			flex-wrap: wrap;
			justify-content: flex-start;
			padding: 15px 16px 16px;
		}
		.forecast {
			order: 2;
			width: 100%;
			padding: 0;
		}
		.by {
			margin-top: 9px;
		}
		.topic,
		.year {
			font-size: 12px;
			color: var(--muted);
		}
		.topic :global(span) {
			gap: 5px;
		}
		.topic :global(svg) {
			width: 14px;
		}
		.status {
			order: -1;
		}
		.status :global(.tag) {
			font-size: 11.5px;
			line-height: 18px;
			padding: 1px 7px;
		}
		.arrow {
			margin-left: auto;
		}
		.open {
			font-size: 14.5px;
			margin-top: 2px;
		}
		.context {
			margin: 12px 0 8px;
		}
		.evidence {
			display: none;
		}
		.matches {
			font-size: 12px;
			gap: 5px 8px;
		}
		.controls {
			gap: 8px;
		}
		.filters {
			gap: 6px;
		}
		.filters :global(label) {
			padding: 0 7px;
			font-size: 12.5px;
			gap: 2px;
			height: 36px;
		}
		.pagination {
			gap: 7px;
			padding: 12px;
			font-size: 12px;
			flex-wrap: wrap;
		}
		.size {
			display: none;
		}
		.pagination > span:first-child {
			margin-right: auto;
		}
		input {
			font-size: 16px;
		}
		input::placeholder {
			font-size: 13px;
		}
	}
</style>
