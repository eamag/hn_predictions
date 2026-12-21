import { statuses, type Source, type Status } from '../src/lib/model';
import { model } from './nano';
import {
	blockedPredictionHost,
	predictionDigest,
	loadRows,
	rescoreVersion,
	type PredictionReview
} from './rescore-prediction';

const inputs = Bun.argv.slice(2).filter((a) => !a.startsWith('--'));
const outPath = 'data/prediction-reviews.json';
if (!inputs.length) inputs.push('.cache/prediction-review-v2.json');

const predictionRows = new Map(loadRows().map((row) => [row.id, row]));
let meta = { model, asOf: '2026-12-21', prompt: rescoreVersion };
const merged = new Map<string, PredictionReview>();

// Later files override earlier files, letting targeted fix passes supersede earlier reviews.
for (const srcPath of inputs) {
	if (!(await Bun.file(srcPath).exists())) throw Error('Missing review batch: ' + srcPath);
	const raw: {
		model?: string;
		asOf?: string;
		prompt?: string;
		reviews: Record<string, PredictionReview>;
	} = await Bun.file(srcPath).json();
	if (raw.model && raw.model !== model) throw Error('Unexpected model in ' + srcPath);
	if (raw.asOf && raw.asOf !== meta.asOf) throw Error('Unexpected review date in ' + srcPath);
	if (raw.prompt && raw.prompt !== rescoreVersion)
		throw Error('Stale scoring prompt in ' + srcPath + '; rerun it with the current rescorer');
	if (raw.prompt)
		meta = { model: raw.model ?? meta.model, asOf: raw.asOf ?? meta.asOf, prompt: raw.prompt };
	for (const [id, r] of Object.entries(raw.reviews)) {
		merged.set(id, r);
	}
}

const exported: Record<
	string,
	{ verdict: Status; explanation: string; sources: Source[]; digest: string }
> = {};
const stats: Record<string, number> = {};
let demotedUnchecked = 0;
let demotedNoSource = 0;

for (const [id, r] of merged) {
	const row = predictionRows.get(id);
	if (!row) throw Error('Unknown prediction row ' + id);
	if (typeof r.checked !== 'boolean') throw Error('Missing checked flag for ' + id);
	if (r.originalVerdict !== row.result_enum) throw Error('Original verdict mismatch for ' + id);
	if (!statuses.includes(r.verdict)) throw Error('Invalid verdict for ' + id);
	if (!r.explanation?.trim()) throw Error('Missing explanation for ' + id);
	const digest = predictionDigest(row.text);
	const settled = ['correct', 'wrong', 'mixed'].includes(r.verdict);
	const sources: Source[] = settled
		? (r.sources ?? []).filter((s) => {
				try {
					const u = new URL(s.url);
					return (
						u.protocol === 'https:' &&
						!blockedPredictionHost(u.hostname, u.pathname) &&
						!!s.title?.trim() &&
						!!s.fact?.trim()
					);
				} catch {
					return false;
				}
			})
		: [];
	if (!r.checked) {
		demotedUnchecked++;
		exported[id] = {
			verdict: 'unresolved',
			explanation:
				'The re-check could not verify a reliable verdict; this prediction is excluded from the hit rate.',
			sources: [],
			digest
		};
	} else if (settled && !sources.length) {
		demotedNoSource++;
		exported[id] = {
			verdict: 'unresolved',
			explanation:
				'The re-check did not retain a reliable source for this settled verdict; this prediction is excluded from the hit rate.',
			sources: [],
			digest
		};
	} else {
		exported[id] = {
			verdict: r.verdict,
			explanation: r.explanation.trim(),
			sources,
			digest
		};
	}
	const k = `${r.originalVerdict} -> ${exported[id].verdict}`;
	stats[k] = (stats[k] ?? 0) + 1;
}

const sorted = Object.fromEntries(Object.entries(exported).sort(([a], [b]) => a.localeCompare(b)));
await Bun.write(outPath, JSON.stringify({ ...meta, reviews: sorted }, null, 2) + '\n');
console.log(`Exported ${Object.keys(sorted).length} verified prediction reviews to ${outPath}`);
console.log({ demotedUnchecked, demotedNoSource });
const byVerdict: Record<string, number> = {};
for (const v of Object.values(sorted)) byVerdict[v.verdict] = (byVerdict[v.verdict] ?? 0) + 1;
console.log('By new verdict:', byVerdict);
console.log(
	'Top transitions:',
	Object.entries(stats).sort((a, b) => b[1] - a[1])
);
