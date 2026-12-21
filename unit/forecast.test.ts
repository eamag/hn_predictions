import { describe, expect, test } from 'bun:test';
import { interval, ranking, summarize, type Catalogue, type Prediction } from '../src/lib/model';
import { featured, filters, select } from '../src/lib/filter';
import { parseClaims, plainLines, type Claim } from '../scripts/extract';
import { parseReviews } from '../scripts/score';
import { textContent } from '../scripts/nano';
import { blockedPredictionHost } from '../scripts/rescore-prediction';

const { rows, threads, asOf }: Catalogue = await Bun.file(
	'src/lib/generated/catalogue.json'
).json();

const choices = {
	years: [...new Set(rows.map((p) => p.year))],
	topics: [...new Set(rows.map((p) => p.topic))]
};

describe('scoring', () => {
	test('Wilson intervals handle tiny samples, extremes and missing observations', () => {
		expect(interval(0, 0)).toBeNull();
		expect(interval(0, 1)?.high).toBeCloseTo(0.79345, 5);
		expect(interval(1, 1)?.low).toBeCloseTo(0.20655, 5);
		expect(interval(2, 4)?.low).toBeCloseTo(0.15004, 5);
		expect(interval(2, 4)?.high).toBeCloseTo(0.84996, 5);
		expect(interval(50, 100)?.low).toBeGreaterThan(interval(5, 10)!.low);
	});
	test('only binary results enter the denominator', () => {
		const sample: Prediction[] = ['correct', 'open', 'wrong', 'mixed', 'unresolved'].map((status) =>
			rows.find((p) => p.status === status)!
		);
		const stats = summarize(sample);
		expect(stats.settled).toBe(2);
		expect(stats.accuracy?.rate).toBe(0.5);
		expect(summarize(sample.slice(3)).accuracy).toBeNull();
	});
	test('the board orders by lower bounds, not just percentages', () => {
		const correct = rows.find((p) => p.status === 'correct')!;
		const sample: Prediction[] = [
			{ ...correct, author: 'Solo' },
			...Array.from({ length: 10 }, (_, i): Prediction => ({
				...correct,
				author: 'Many',
				status: i < 9 ? 'correct' : 'wrong'
			}))
		];
		expect(ranking(sample, 'author', 1).map((p) => p.name)).toEqual(['Many', 'Solo']);
		expect(ranking(sample, 'author', 10)).toHaveLength(1);
	});
});

describe('provider input and output', () => {
	test('HN markup becomes plain text and entities are decoded once', () => {
		expect(
			plainLines('<p>1. I&#x27;ll visit <a href="x">HQ</a><p>2. &lt;ten&gt; &amp;amp;')
		).toEqual(["1. I'll visit HQ", '2. <ten> &amp;']);
	});
	test('extracts only final text chunks', () => {
		expect(
			textContent([
				{ type: 'thinking', text: 'skip' },
				{ type: 'text', text: '{' },
				{ type: 'text', text: '}' }
			])
		).toBe('{}');
		expect(textContent('plain')).toBe('plain');
	});
	test('prediction source policy blocks search and social citations', () => {
		expect(blockedPredictionHost('www.google.com', '/search')).toBe(true);
		expect(blockedPredictionHost('www.youtube.com', '/watch')).toBe(true);
		expect(blockedPredictionHost('www.linkedin.com', '/pulse/example')).toBe(true);
		expect(blockedPredictionHost('en.wikipedia.org', '/wiki/Evidence')).toBe(false);
	});
	test('rejects missing source lines, bad scales and invented confidence', () => {
		const claim: Claim = {
			line: 1,
			topic: 'Science',
			text: 'Rain tomorrow',
			subject: 'Weather',
			boldness: 3,
			specificity: 5,
			probability: 70
		};
		expect(parseClaims({ claims: [claim] }, ['Rain tomorrow'])[0].probability).toBeNull();
		expect(parseClaims({ claims: [claim] }, ['70% chance of rain tomorrow'])[0].probability).toBe(
			70
		);
		expect(() => parseClaims({ claims: [{ ...claim, specificity: 6 }] }, ['x'])).toThrow();
		expect(() => parseClaims({ claims: [{ ...claim, line: 3 }] }, ['x'])).toThrow();
	});
	test('matches numbered source lines without assuming array or label numbering', () => {
		const claim: Claim = {
			line: 4,
			topic: 'Science',
			text: 'Insect populations will plummet',
			subject: 'Weather',
			boldness: 3,
			specificity: 5,
			probability: null
		};
		const lines = [
			'1.) Drones filling the sky',
			'2. Self-driving cars',
			'(4) Insect populations plummeting',
			'5. Water shortages worsening'
		];
		const parsed = parseClaims(
			{
				claims: [
					claim,
					{ ...claim, text: 'Water shortages will worsen' },
					{ ...claim, line: 5, text: 'Water shortages will worsen' }
				]
			},
			lines,
			{ matchSourceLines: true }
		);
		expect(parsed.map((p) => p.line)).toEqual([3, 4, 4]);
		expect(() =>
			parseClaims({ claims: [{ ...claim, text: '' }] }, lines, { matchSourceLines: true })
		).toThrow('Invalid claim fields');
	});
	test('verdict references are local to the supplied evidence', () => {
		const source = { title: 'A', url: 'https://example.com/record', fact: 'date', comments: [5] };
		const review = { claim: 1, verdict: 'correct', explanation: 'Matched', evidence: [1] };
		expect(parseReviews({ reviews: [review] }, 1, [source]).get(1)?.sources).toEqual([source.url]);
		for (const change of [
			{ claim: 2 },
			{ evidence: [] },
			{ evidence: [2] },
			{ verdict: 'maybe' },
			{ explanation: '' }
		])
			expect(() => parseReviews({ reviews: [{ ...review, ...change }] }, 1, [source])).toThrow();
	});
});

describe('published data', () => {
	test('the archive preserves original labels and keeps unverified mostly labels unresolved', () => {
		const old = rows.filter((p) => p.label);
		expect(old).toHaveLength(2804);
		const originalLabels: Record<string, number> = {};
		for (const p of old) originalLabels[p.label!] = (originalLabels[p.label!] ?? 0) + 1;
		expect(originalLabels).toMatchObject({
			correct: 1124,
			wrong: 1012,
			'mostly correct': 319,
			'mostly wrong': 62,
			"can't be decided": 68,
			'can not be decided': 219
		});
		const map: Record<string, Prediction['status']> = {
			correct: 'correct',
			wrong: 'wrong',
			'mostly correct': 'unresolved',
			'mostly wrong': 'unresolved',
			"can't be decided": 'unresolved',
			'can not be decided': 'unresolved'
		};
		const unverified = old.filter((p) => !p.rescored);
		for (const p of unverified) expect(p.status).toBe(map[p.label!]);
		expect(unverified.some((p) => p.status === 'mixed')).toBe(false);
		for (const p of old.filter((p) => p.status === 'mixed')) {
			expect(p.rescored).toBe(true);
			expect(p.cited).toBe(true);
		}
		const original = old.reduce(
			(n, p) => n + (p.label === 'correct' ? 1 : p.label === 'mostly correct' ? 0.5 : 0),
			0
		);
		expect((100 * original) / old.length).toBeCloseTo(45.77, 2);
	});
	test('the 2022 Russia/Ukraine archive forecast is re-checked as incorrect with a source', async () => {
		const p = rows.find((row) => row.id === '29782939-2')!;
		expect(p.label).toBe('mostly correct');
		expect(p.rescored).toBe(true);
		expect(p.status).toBe('wrong');
		expect(p.cited).toBe(true);
		const notes = await Bun.file('src/lib/generated/details.json').json();
		expect(notes.details[p.id].explanation).toMatch(/invad/i);
		expect(notes.details[p.id].labelExplanation).toBeTruthy();
		const sources = notes.details[p.id].sources as { url: string }[];
		expect(
			sources.some((source) =>
				/^https:\/\/(en\.wikipedia\.org|www\.britannica\.com|www\.reuters\.com)\//.test(source.url)
			)
		).toBe(true);
	});
	test('failed re-checks do not resurrect settled 2024 labels', () => {
		for (const id of ['25597882-1', '25600996-1', '25602596-1']) {
			const p = rows.find((row) => row.id === id)!;
			expect(p).toBeDefined();
			expect(p.rescored).toBe(true);
			expect(p.status).toBe('unresolved');
			expect(p.cited).toBe(false);
		}
	});
	test('re-checked archive rows keep their original label and cite HTTPS sources when settled', async () => {
		const notes = await Bun.file('src/lib/generated/details.json').json();
		for (const p of rows.filter((row) => row.rescored)) {
			expect(p.label).toBeTruthy();
			if (['correct', 'wrong', 'mixed'].includes(p.status)) {
				expect(p.cited).toBe(true);
				expect(notes.details[p.id].sources.length).toBeGreaterThan(0);
				for (const source of notes.details[p.id].sources) {
					const parsed = new URL(source.url);
					expect(parsed.protocol).toBe('https:');
					expect(parsed.pathname.startsWith('/goto')).toBe(false);
				}
			}
		}
	});
	test('each new forecast keeps its author and comment, with no premature rulings', async () => {
		const notes = await Bun.file('src/lib/generated/details.json').json();
		expect(threads.map((t) => t.id)).toContainAllValues([
			50977627, 50633531, 46297348, 42490343, 38777115, 21941278
		]);
		expect(new Set(rows.map((p) => p.id)).size).toBe(rows.length);
		for (const p of rows.filter((row) => !row.label)) {
			expect(notes.originals[p.comment]).toBeTruthy();
			expect(p.author).toBeTruthy();
			expect(p.specificity).toBeWithin(1, 6);
			expect(p.boldness).toBeWithin(1, 6);
			if (+p.year > +asOf.slice(0, 4)) expect(p.status).toBe('open');
			if (!['open', 'unresolved'].includes(p.status)) {
				expect(p.cited).toBe(true);
				expect(notes.details[p.id].sources.length).toBeGreaterThan(0);
				for (const source of notes.details[p.id].sources)
					expect(new URL(source.url).protocol).toBe('https:');
			}
		}
	});
	test('the standard import covers the full thread and cardigan source comment', () => {
		const thread = threads.find((t) => t.id === 21941278);
		expect(thread?.count).toBe(480);
		const importedComments = new Set(
			rows.filter((p) => p.thread === 21941278).map((p) => p.comment)
		);
		expect(importedComments.size).toBeGreaterThan(100);
		const cardigan = rows.filter((p) => p.author === 'cardigan' && p.thread === 21941278);
		expect(cardigan.length).toBeGreaterThan(0);
		expect(cardigan.some((p) => p.comment === 21942784)).toBe(true);
		expect(cardigan.every((p) => p.year === '2020–30' && p.status === 'open')).toBe(true);
		expect(select(rows, filters(new URLSearchParams('q=@cardigan'), choices))).toHaveLength(
			cardigan.length
		);
	});
	test('the first page contains all featured predictions, in order', () => {
		const defaults = filters(new URLSearchParams(), choices);
		expect(
			select(rows, defaults)
				.slice(0, defaults.size)
				.map((p) => p.id)
		).toEqual(featured);
	});
	test('filters combine, match handles exactly, and isolate cohorts', () => {
		const find = (query: string) => select(rows, filters(new URLSearchParams(query), choices));
		expect(find('year=xxx&topic=unknown')).toHaveLength(rows.length);
		expect(find('q=@').length).toBeLessThan(rows.length);
		expect(find('q=@MV4+software+jobs').map((p) => p.id)).toContain('50982678-1');
		expect(find('q=@mv4').map((p) => p.author)).toContain('mv4');
		expect(find('q=@mv4').every((p) => p.author === 'mv4')).toBe(true);
		expect(find('q=@Baudouin').some((p) => p.author === 'BaudouinVH')).toBe(false);
		expect(find('year=2027&topic=Technology&status=wrong')).toHaveLength(0);
		expect(find('status=cited').every((p) => p.cited)).toBe(true);
		expect(find('status=archive')).toHaveLength(2804);
		expect(find('id=50672057-1')[0].thread).toBe(50633531);
	});
});
