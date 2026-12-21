<script lang="ts">
	import { ArrowUpRight } from '@lucide/svelte';
	import { rows, archive, catalogue } from '#lib/data.ts';
	import { count, formatDate, hn, percent, summarize, statuses, type Status } from '#lib/model.ts';
	import Verdict from '#lib/components/Verdict.svelte';
	const fresh = rows.filter((p) => !p.label);
	const checked = rows.filter((p) => p.cited);
	const rescored = archive.filter((p) => p.rescored);
	const totals = summarize(rows);
	const recent = summarize(checked);
	const meanings: Record<Status, string> = {
		correct: 'The event happened within the stated conditions.',
		wrong: 'The result contradicted the prediction.',
		mixed: 'Distinct parts of a multi-part forecast were confirmed and contradicted.',
		open: 'The thread year is still ahead or in progress, with no settled verdict yet.',
		unresolved:
			'The archive could not decide, a claim is too vague to test, or a past thread has no conclusive review here. This also covers unverified archive “mostly correct” and “mostly wrong” labels.'
	};
</script>

<svelte:head>
	<title>Methodology · HN Predictions</title><meta
		name="description"
		content="How we turn Hacker News comments into individual predictions, evaluate evidence, and show confidence intervals."
	/>
</svelte:head>
<div class="intro">
	<h1>Methodology</h1>
	<p class="lead">
		How a Hacker News comment becomes a prediction, a verdict, and a place on the leaderboard.
	</p>
</div>
<div class="cols">
	<article>
		<section>
			<h2>From comment to prediction</h2>
			<p>
				The latest snapshot covers {count(catalogue.threads.reduce((n, t) => n + t.count, 0))} top-level
				comments in {catalogue.threads.length} discussions. We skip replies to avoid counting debates
				and quoted forecasts twice. Deleted comments and posts missing from the HN Algolia index may be
				absent.
			</p>
			<p>
				Mistral 5 Nano split comments into {count(fresh.length)} forecasts. The summaries are paraphrases.
				Expand any new row to check the original wording, including conditions, jokes, and longer deadlines
				that the model may have missed. The year in the table identifies the discussion.
			</p>
			<p>
				The <a href={hn(50633531)}>Show HN discussion</a> inspired exact author search, linked sources,
				and uncertainty estimates. We only include explicit forecasts from that thread.
			</p>
		</section>
		<section>
			<h2>Specificity and boldness</h2>
			<p>
				For the new threads, the model rates <strong>specificity</strong> from 1 (a vague
				impression) to 5 (a precise threshold or clear yes-or-no event). <strong>Boldness</strong> runs
				from 1 (business as usual) to 5 (a major surprise). Both are subjective. Retrospective scoring
				can reflect hindsight.
			</p>
			<p>
				Probabilities belong to the author. We show them when the comment gives an explicit number.
				We don’t assign an implied 100% to statements made without odds.
			</p>
		</section>
		<section>
			<h2>Check the outcome</h2>
			<p>
				We used SearchAPI and public records to check selected 2024–26 claims and re-check flagged
				or ambiguous archive predictions. Nano proposed verdicts using supplied sources, and we kept <a
					href="/?status=cited"
				>
					{count(checked.length)} verdicts with linked evidence
				</a>. This sample favors events with clear public records and cannot represent a whole year.
			</p>
			{#if recent.accuracy}
				<p class="review">
					<strong>Source-checked results</strong><br />{recent.correct} of {recent.settled} correct ({percent(
						recent.accuracy.rate
					)}) · 95% confidence interval {percent(recent.accuracy.low)}–{percent(
						recent.accuracy.high
					)}
				</p>
			{/if}
			{#each statuses as status}
				<div class="definition">
					<a href={'/?status=' + status}><Verdict {status} /></a><span>{meanings[status]}</span>
				</div>
			{/each}
		</section>
		<section id="accuracy">
			<h2>Read the hit rate and interval</h2>
			<p>
				The hit rate counts only correct and incorrect verdicts. Across both datasets, {count(
					totals.correct
				)} of {count(totals.settled)} such predictions were correct ({percent(
					totals.accuracy!.rate
				)}). Open, partial, and unresolved calls have no effect.
			</p>
			<p>
				We use a <a href="https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm">
					95% Wilson confidence interval
				</a> for each hit rate. A small sample produces a wide interval. The leaderboard ranks by the
				lower bound by default, with at least ten settled predictions.
			</p>
			<p>
				Each new prediction shows the historical range for its topic when at least ten archive
				predictions have binary verdicts, excluding the 2020–30 thread. It describes the group’s
				historical hit rate. It cannot tell you the odds for an individual forecast.
			</p>
			<p>
				Wilson intervals assume independent observations. Authors often share ideas or make several
				related calls, so the intervals may be too narrow. They also leave out selection bias and
				grading errors.
			</p>
		</section>
		<section id="archive">
			<h2>The 2024 archive</h2>
			<p>
				The <a href="/?status=archive">{count(archive.length)} original forecasts</a> come from
				eleven Ask HN threads, including two decade threads. We have
				<a href="/?status=rescored">re-checked {count(rescored.length)}</a>
				ambiguous, premature, or questionable archive entries against public records or for testability
				while preserving each row’s original 2024 label and explanation for comparison. Settled re-checked
				rows carry source-backed verdicts; rejected, inconclusive, unverified “mostly correct” and “mostly
				wrong” rows are shown as unresolved rather than partial and are excluded from the hit rate. Topics
				have been grouped to make comparison easier.
			</p>
			<p>
				The <a href="https://eamag.me/2024/HackerNews-Prediction-Evaluator">original project</a> gave
				half credit to “mostly correct” and included undecided predictions in the denominator. That method
				produced 45.77%. The current leaderboard uses the binary rule above.
			</p>
		</section>
	</article>
	<aside>
		<div class="panel">
			<h3>Source threads</h3>
			<p>Snapshot · {formatDate(catalogue.asOf)}</p>
			{#each catalogue.threads as t}
				<a href={hn(t.id)} target="_blank" rel="noreferrer">
					<span>
						{t.title}<small>
							{count(fresh.filter((p) => p.thread === t.id).length)}
							{t.id === 50633531 ? 'forecast' : 'forecasts'} · {t.count} comments
						</small>
					</span><ArrowUpRight size={16} />
				</a>
			{/each}
		</div>
	</aside>
</div>

<style>
	.intro {
		padding: 46px 0 37px;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 690px) minmax(280px, 340px);
		justify-content: space-between;
		gap: 62px;
	}
	article {
		color: var(--secondary);
		line-height: 1.72;
		font-size: 15px;
	}
	h2 {
		color: var(--ink);
		margin-bottom: 13px;
		font-size: 22px;
	}
	p + p {
		margin-top: 13px;
	}
	article p a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	section {
		border-top: 1px solid var(--line);
		padding: 28px 0;
		scroll-margin-top: 10px;
	}
	.review {
		background: var(--panel);
		padding: 14px 18px;
		border-radius: 8px;
		border: 1px solid var(--line);
		font-size: 14px;
	}
	.definition {
		display: grid;
		grid-template-columns: 125px 1fr;
		gap: 6px;
		margin-top: 14px;
		font-size: 14px;
	}
	aside .panel {
		padding: 22px 22px 7px;
	}
	aside p,
	small {
		font-size: 12px;
		color: var(--muted);
		display: block;
		margin: 5px 0 13px;
	}
	aside a {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding-top: 14px;
		border-top: 1px solid var(--line);
		font-weight: 525;
		font-size: 14px;
	}
	aside a:hover {
		color: var(--accent);
	}
	@media (max-width: 850px) {
		.cols {
			gap: 30px;
		}
	}
	@media (max-width: 730px) {
		.intro {
			padding: 28px 0;
		}
		.cols {
			display: block;
		}
		article {
			font-size: 14px;
		}
		.definition {
			grid-template-columns: 110px 1fr;
			font-size: 13px;
		}
		section {
			padding: 23px 0;
		}
	}
</style>
