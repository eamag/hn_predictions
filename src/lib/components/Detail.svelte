<script lang="ts">
	import { ArrowUpRight, Link2, Check, ExternalLink } from '@lucide/svelte';
	import { archive, catalogue, more } from '#lib/data.ts';
	import { formatDate, hn, percent, summarize, type Prediction } from '#lib/model.ts';
	import Rating from './Rating.svelte';
	let { p }: { p: Prediction } = $props();
	const history = $derived(
		summarize(archive.filter((a) => a.topic === p.topic && a.year !== '2020–30'))
	);
	const previous = $derived(history.accuracy);
	const thread = $derived(catalogue.threads.find((t) => t.id === p.thread));
	let copied = $state(false);
	let failed = $state(false);
	async function copy() {
		try {
			await navigator.clipboard.writeText(location.origin + '/?id=' + p.id);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			failed = true;
		}
	}
	const extra = more();
</script>

<div class="details">
	<div class="split">
		<div>
			{#await extra}
				<p>Loading source…</p>
			{:then details}
				{const note = $derived(details[p.id])}
				{#if p.label && !p.rescored}
					<h3>Original 2024 label · {p.label}</h3>
					<p>{note.explanation || 'The original archive did not include an explanation.'}</p>
					<p class="muted">
						Not re-checked against sources. Imported from the 2024 evaluation without source checks;
						the original label is kept for provenance and is not the current verdict.
						{#if p.label === 'mostly correct' || p.label === 'mostly wrong'}
							Unverified “{p.label}” labels display as Unresolved rather than Partial.
						{/if}
						Original category · {note.category}
						{p.subject ? ' / ' + p.subject : ''}
					</p>
				{:else if p.label && p.rescored}
					{#if note.sources?.length}
						<h3>Why this verdict?</h3>
						<p>{note.explanation}</p>
						{#each note.sources as source}
							<a class="source link" href={source.url} target="_blank" rel="noreferrer">
								{source.title}
								<ExternalLink size={13} />
							</a>
						{/each}
					{:else}
						<h3>{p.status === 'open' ? 'Awaiting an outcome' : 'Unresolved forecast'}</h3>
						<p>{note.explanation}</p>
					{/if}
					<div class="prediction-note">
						<h3>Original 2024 label · {p.label}</h3>
						<p>
							{note.labelExplanation || 'The original archive did not include an explanation.'}
						</p>
						<p class="muted">
							Kept for provenance; superseded by the re-checked verdict above. Original category ·
							{note.category}{p.subject ? ' / ' + p.subject : ''}
						</p>
					</div>
				{:else}
					{#if note.explanation}
						<h3>Why this verdict?</h3>
						<p>{note.explanation}</p>
						{#each note.sources ?? [] as source}
							<a class="source link" href={source.url} target="_blank" rel="noreferrer">
								{source.title}
								<ExternalLink size={13} />
							</a>
						{/each}
					{:else}
						<h3>{p.status === 'open' ? 'Awaiting an outcome' : 'Unresolved forecast'}</h3>
						<p>
							{p.status === 'open'
								? 'The forecast window is still open. This prediction has no verdict yet.'
								: 'There is no conclusive evidence in this review. This claim is excluded from the hit rate.'}
						</p>
					{/if}
					{#if note.original}
						<details open={note.original.length < 480}>
							<summary>Original comment · {p.author} · {formatDate(p.date!)}</summary>
							<blockquote>{note.original}</blockquote>
						</details>
					{/if}
				{/if}
			{:catch}
				<p>Couldn’t load the notes. The original HN comment is linked below.</p>
			{/await}
		</div>
		<aside>
			{#if !p.label}
				<h3>{p.subject}</h3>
				<div class="score">Specificity <Rating value={p.specificity!} /></div>
				<div class="score">Boldness <Rating value={p.boldness!} /></div>
				{#if p.probability != null}<div class="score">
						Author probability <b>{p.probability}%</b>
					</div>{/if}
				<p class="muted">Scored by Mistral 5 Nano</p>
				{#if history.settled >= 10 && previous}
					<p class="prior">
						<strong>{p.topic} history</strong> · {history.correct} of {history.settled} correct<br
						/>
						95% CI {percent(previous.low)}–{percent(previous.high)}<br />This interval describes
						past forecasts in this topic.
						<a class="link" href="/methodology#accuracy">How to read this</a>
					</p>
				{:else}
					<p class="prior">
						Fewer than 10 settled {p.topic} forecasts in the archive. No historical interval shown.
					</p>
				{/if}
			{:else}
				<h3>Archive · {p.year}</h3>
				<p>
					{#if p.rescored && p.cited}
						Re-checked against public records as of {formatDate(catalogue.asOf)}. Original 2024
						label preserved as provenance.
					{:else if p.rescored}
						Reviewed as of {formatDate(catalogue.asOf)} for evidence or testability. Original 2024 label
						preserved as provenance.
					{:else}
						Not re-checked against sources. Original 2024 label preserved as provenance.
					{/if}
					<a class="link" href="/methodology#archive"> About the archive </a>
				</p>
			{/if}
		</aside>
	</div>
	<div class="actions">
		<a class="link" href={hn(p.comment)} target="_blank" rel="noreferrer">
			View comment <ArrowUpRight size={14} />
		</a>
		<a href={hn(p.thread)} target="_blank" rel="noreferrer" title={thread?.title}>
			{p.thread === 50633531 ? 'Show HN' : 'Ask HN'} thread <ArrowUpRight size={14} />
		</a>
		{#if failed}<a href={'/?id=' + p.id}>Permalink <Link2 size={14} /></a>
		{:else}<button onclick={copy}>
				{#if copied}<Check size={14} />Link copied{:else}<Link2 size={14} />Copy link{/if}
			</button>{/if}
	</div>
</div>

<style>
	.details {
		padding: 6px 28px 19px;
		color: var(--secondary);
		font-size: 14px;
		line-height: 1.65;
		overflow-wrap: anywhere;
	}
	.split {
		display: grid;
		grid-template-columns: 1fr minmax(250px, 29%);
		gap: 38px;
	}
	h3 {
		font-size: 14px;
		color: var(--ink);
		margin-bottom: 6px;
	}
	.muted,
	.prior {
		font-size: 12px;
		color: var(--muted);
		margin-top: 6px;
	}
	aside {
		border-left: 1px solid var(--line);
		padding-left: 26px;
	}
	.score {
		font-size: 13px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		max-width: 235px;
	}
	.prior {
		border-top: 1px solid var(--line);
		padding-top: 10px;
		margin-top: 10px;
	}
	.prediction-note {
		border-top: 1px solid var(--line);
		margin-top: 14px;
		padding-top: 12px;
		color: var(--muted);
		font-size: 13px;
	}
	.prediction-note h3 {
		color: var(--secondary);
		font-size: 13px;
	}
	.prior a {
		display: block;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 24px;
		margin-top: 18px;
		font-size: 13px;
		font-weight: 525;
		flex-wrap: wrap;
	}
	.actions a,
	.actions button,
	.source {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		text-align: left;
	}
	.actions button:hover,
	.actions a:hover {
		color: var(--accent);
	}
	.source {
		display: flex;
		font-size: 13px;
		margin-top: 6px;
	}
	details {
		margin-top: 12px;
		font-size: 13px;
	}
	summary {
		cursor: pointer;
		font-weight: 550;
	}
	blockquote {
		border-left: 2px solid var(--stroke);
		margin: 8px 0 0;
		padding-left: 14px;
		white-space: pre-wrap;
		max-height: 320px;
		overflow: auto;
		color: var(--muted);
	}
	@media (max-width: 730px) {
		.split {
			display: block;
		}
		.details {
			padding: 8px 16px 18px;
		}
		aside {
			border-left: none;
			border-top: 1px solid var(--line);
			margin-top: 12px;
			padding: 12px 0 0;
		}
		.actions {
			gap: 10px 16px;
		}
	}
</style>
