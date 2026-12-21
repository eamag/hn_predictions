export const statuses = ['correct', 'wrong', 'mixed', 'open', 'unresolved'] as const;
export type Status = (typeof statuses)[number];
export const labels = {
	correct: 'Correct',
	wrong: 'Incorrect',
	mixed: 'Partial',
	open: 'Open',
	unresolved: 'Unresolved'
};
export type Source = { title: string; url: string; fact: string };
export interface Prediction {
	id: string;
	year: string;
	thread: number;
	comment: number;
	author: string;
	text: string;
	topic: string;
	subject: string;
	status: Status;
	label?: string;
	date?: string;
	specificity?: number;
	boldness?: number;
	probability?: number | null;
	cited?: boolean;
	rescored?: boolean;
}
export interface Details {
	explanation?: string;
	labelExplanation?: string;
	original?: string;
	category?: string;
	sources?: Source[];
}
export type Thread = {
	id: number;
	year: number;
	title: string;
	count: number;
	label?: string;
	ongoing?: boolean;
};
export interface Catalogue {
	rows: Prediction[];
	asOf: string;
	threads: Thread[];
	model: string;
}
export const hn = (id: number) => 'https://news.ycombinator.com/item?id=' + id;
export const count = (n: number) => n.toLocaleString('en-US');
export const percent = (n: number) => (100 * n).toFixed(1) + '%';
export const formatDate = (s: string) =>
	new Date(s + 'T00:00Z').toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});

// Wilson score interval, two-sided with a 95% confidence level.
export function interval(correct: number, total: number) {
	if (total <= 0 || correct < 0 || correct > total) return null;
	const z = 1.959963984540054;
	const rate = correct / total;
	const mean = (correct + (z * z) / 2) / (total + z * z);
	const margin = (z * Math.sqrt(correct * (1 - rate) + (z * z) / 4)) / (total + z * z);
	return { rate, low: Math.max(0, mean - margin), high: Math.min(1, mean + margin) };
}
export function summarize(rows: Prediction[]) {
	const tally = { correct: 0, wrong: 0, mixed: 0, open: 0, unresolved: 0 };
	for (const p of rows) tally[p.status]++;
	const settled = tally.correct + tally.wrong;
	return { ...tally, total: rows.length, settled, accuracy: interval(tally.correct, settled) };
}

export function ranking(rows: Prediction[], key: 'author' | 'topic', minimum: number) {
	const groups = new Map<string, Prediction[]>();
	for (const row of rows) {
		const name = row[key];
		if (!name) continue;
		if (!groups.has(name)) groups.set(name, []);
		groups.get(name)!.push(row);
	}
	return Array.from(groups, ([name, items]) => ({ name, ...summarize(items) }))
		.filter((group) => group.settled >= minimum)
		.sort(
			(a, b) =>
				(b.accuracy?.low ?? -1) - (a.accuracy?.low ?? -1) ||
				b.settled - a.settled ||
				a.name.localeCompare(b.name)
		);
}
