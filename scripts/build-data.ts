import prediction from '../data/prediction';
import {
	statuses,
	type Catalogue,
	type Details,
	type Prediction,
	type Source,
	type Status
} from '../src/lib/model';
import type { Forecasts } from './extract';
import { evidence, scoringVersion, type RecordBook } from './score';
import { blockedPredictionHost, predictionDigest, rescoreVersion } from './rescore-prediction';

const labels: Record<number, string> = {
	1025681: '2010–20',
	1970023: '2011',
	3395201: '2012',
	6994370: '2014',
	8822723: '2015',
	10809767: '2016',
	16007988: '2018',
	21802596: '2020–30',
	25594068: '2021',
	29746236: '2022',
	34125628: '2023'
};
const status: Record<string, Status> = {
	correct: 'correct',
	wrong: 'wrong',
	'mostly correct': 'unresolved',
	'mostly wrong': 'unresolved',
	"can't be decided": 'unresolved',
	'can not be decided': 'unresolved'
};

const aliases: Record<string, string[]> = {
	AI: ['Artificial Intelligence'],
	Technology: ['Tech', 'Cybersecurity', 'Programming', 'Internet', 'Gaming', 'Social Media'],
	Politics: ['Military', 'Defense', 'Geopolitics', 'Law', 'Terrorism', 'Politics and Economy'],
	Business: ['Retail', 'E-commerce', 'Startups', 'Food & Retail'],
	Economy: ['Trade', 'Real Estate', 'Wealth'],
	Markets: ['Investing', 'Cryptocurrency', 'Finance'],
	Health: ['Healthcare', 'Health Care', 'Health and Wellness', 'Fitness'],
	Transport: [
		'Transportation',
		'Automotive',
		'Autonomous Vehicles',
		'Aviation',
		'Travel',
		'Logistics'
	],
	Culture: ['Entertainment', 'Books', 'Movies', 'Pop Culture', 'Media', 'Fashion', 'Language'],
	Space: ['Space Exploration'],
	Society: [
		'Education',
		'Religion',
		'Social Issues',
		'Social',
		'Personal',
		'Work',
		'Workplace',
		'Demographics',
		'Career',
		'Academia',
		'Work & Life',
		'Crime',
		'Personal Development',
		'Personal Life',
		'Societal Trends'
	],
	Environment: ['Natural Disasters', 'Weather', 'Agriculture'],
	Science: ['Behavioral Science'],
	Energy: [],
	Sports: []
};
const categories = new Map(
	Object.entries(aliases).flatMap(([key, values]) => [key, ...values].map((v) => [v, key] as const))
);
function topic(category: string, subject: string) {
	if (
		/^(AI|Artificial Intelligence|Machine Learning|Generative AI|Large Language Models|AGI)$/i.test(
			subject
		)
	)
		return 'AI';
	return categories.get(category) ?? 'Other';
}

const snapshot: Forecasts = await Bun.file('data/forecasts.json').json();
const book: { model: string; asOf: string; prompt: string; reviews: RecordBook } =
	await Bun.file('data/reviews.json').json();
const docs = new Map((await evidence()).map((s) => [s.url, s]));
const rows: Prediction[] = [];
const details: Record<string, Details> = {};
const originals: Record<number, string> = {};
const threadById = new Map(snapshot.threads.map((t) => [t.id, t]));
const unused = new Set(Object.keys(book.reviews));
if (book.prompt !== scoringVersion || book.asOf > snapshot.asOf || book.model !== snapshot.model)
	throw Error('Check review version and date');
for (const c of snapshot.comments) {
	const thread = threadById.get(c.thread);
	const y = thread?.year;
	if (c.claims.length) originals[c.id] = c.lines.join('\n\n');
	if (!thread || !y) throw Error('Missing thread');
	for (const [i, p] of c.claims.entries()) {
		const id = c.id + '-' + (i + 1);
		const r = book.reviews[id];
		if (
			r &&
			(r.digest !== c.digest ||
				r.claim !== p.text ||
				!['correct', 'wrong', 'mixed'].includes(r.verdict) ||
				!r.sources.length ||
				y > +book.asOf.slice(0, 4))
		)
			throw Error('Stale, unsupported or premature ruling ' + id);
		unused.delete(id);
		const sources = r?.sources.map((url) => {
			const source = docs.get(url);
			if (!source?.comments.includes(c.id)) throw Error('Invalid source for ' + id);
			return { title: source.title, fact: source.fact, url };
		});
		rows.push({
			id,
			year: thread.label ?? String(y),
			thread: c.thread,
			comment: c.id,
			author: c.author,
			date: c.date,
			text: p.text,
			subject: p.subject,
			topic: p.topic,
			status:
				r?.verdict ?? (thread.ongoing || y >= +snapshot.asOf.slice(0, 4) ? 'open' : 'unresolved'),
			probability: p.probability,
			boldness: p.boldness,
			specificity: p.specificity,
			cited: !!r
		});
		details[id] = { explanation: r?.explanation, sources };
	}
}
if (unused.size) throw Error('Orphaned reviews: ' + [...unused].join(', '));
interface PredictionReviewEntry {
	verdict: Status;
	explanation: string;
	sources: Source[];
	digest: string;
}
interface PredictionReviewBook {
	model: string;
	asOf: string;
	prompt: string;
	reviews: Record<string, PredictionReviewEntry>;
}
const predictionReviewsPath = Bun.file('data/prediction-reviews.json');
const predictionBook: PredictionReviewBook | null = (await predictionReviewsPath.exists())
	? await predictionReviewsPath.json()
	: null;
if (
	predictionBook &&
	(predictionBook.asOf > snapshot.asOf ||
		predictionBook.model !== snapshot.model ||
		predictionBook.prompt !== rescoreVersion)
)
	throw Error('Check prediction review version and date');
const unusedPrediction = new Set(Object.keys(predictionBook?.reviews ?? {}));
const serial = new Map<number, number>();
for (const p of prediction) {
	const n = (serial.get(p.comment_id) ?? 0) + 1;
	serial.set(p.comment_id, n);
	const id = p.comment_id + '-' + n;
	const lr = predictionBook?.reviews[id];
	if (lr) {
		unusedPrediction.delete(id);
		if (!statuses.includes(lr.verdict) || !lr.explanation?.trim() || !Array.isArray(lr.sources))
			throw Error('Invalid prediction review ' + id);
		if (lr.digest !== predictionDigest(p.text)) throw Error('Stale prediction review text ' + id);
		if (['correct', 'wrong', 'mixed'].includes(lr.verdict) && !lr.sources.length)
			throw Error('Missing source for prediction review ' + id);
		for (const s of lr.sources) {
			const parsed = new URL(s.url);
			if (
				parsed.protocol !== 'https:' ||
				blockedPredictionHost(parsed.hostname, parsed.pathname) ||
				!s.title?.trim() ||
				!s.fact?.trim()
			)
				throw Error('Invalid prediction source for ' + id + ': ' + s.url);
		}
	}
	rows.push({
		id,
		year: labels[p.post_id],
		thread: p.post_id,
		comment: p.comment_id,
		author: p.comment_author,
		text: p.text,
		topic: topic(p.category, p.sub_category),
		subject: p.sub_category,
		status: lr?.verdict ?? status[p.result_enum],
		label: p.result_enum,
		cited: !!lr?.sources.length,
		rescored: !!lr
	});
	details[id] = lr
		? {
				explanation: lr.explanation,
				labelExplanation: p.explanation ?? undefined,
				sources: lr.sources,
				category: p.category
			}
		: { explanation: p.explanation ?? undefined, category: p.category };
}
if (unusedPrediction.size)
	throw Error('Orphaned prediction reviews: ' + [...unusedPrediction].join(', '));
if (
	Object.keys(details).length !== rows.length ||
	rows.some((p) => !statuses.includes(p.status) || !p.year)
)
	throw Error('Invalid rows or duplicate ids');
const catalogue: Catalogue = {
	rows,
	threads: snapshot.threads,
	model: snapshot.model,
	asOf: snapshot.asOf
};
await Bun.write('src/lib/generated/catalogue.json', JSON.stringify(catalogue));
await Bun.write('src/lib/generated/details.json', JSON.stringify({ originals, details }));
console.log('Prepared ' + rows.length + ' predictions');
