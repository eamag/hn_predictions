import { type Prediction, labels, statuses } from './model';

export const featured = [
	'50980538-3',
	'42494027-3',
	'42492090-1',
	'50981251-6',
	'38797936-18',
	'46318553-2',
	'50982678-1',
	'42495011-1',
	'50983910-9',
	'42494053-3',
	'42491707-3',
	'50982183-2',
	'50983103-8',
	'42532393-4',
	'42494027-2',
	'50983560-4',
	'42505968-3',
	'38784049-24',
	'50981525-10',
	'50672057-1'
];
const priorities = new Map(featured.map((id, i) => [id, i]));

export const sortNames: Record<string, string> = {
	newest: 'Newest',
	oldest: 'Oldest',
	bold: 'Boldest',
	specific: 'Most specific',
	probability: 'Author probability',
	author: 'Author A–Z',
	topic: 'Topic A–Z',
	subject: 'Subject A–Z',
	text: 'Prediction A–Z',
	status: 'Verdict A–Z'
};
export function filters(
	params: Pick<URLSearchParams, 'get'>,
	choices: { years: string[]; topics: string[] }
) {
	const year = params.get('year') ?? '';
	const topic = params.get('topic') ?? '';
	const query = params.get('q') ?? '';
	const status = params.get('status') ?? '';
	const size = Number(params.get('size'));
	const sort = params.get('sort') ?? '';
	return {
		query,
		author: query.trimStart().startsWith('@') ? '' : (params.get('author') ?? ''),
		year: choices.years.includes(year) ? year : '',
		topic: choices.topics.includes(topic) ? topic : '',
		id: params.get('id') ?? '',
		status: ([...statuses, 'cited', 'settled', 'archive', 'rescored'] as string[]).includes(status)
			? status
			: '',
		sort: Object.hasOwn(sortNames, sort) ? sort : '',
		size: [10, 20, 50, 100].includes(size) ? size : 20,
		page: Math.max(1, Math.floor(Number(params.get('page')) || 1))
	};
}
export type Filters = ReturnType<typeof filters>;

export function select(rows: Prediction[], f: Filters, explanations: Record<string, string> = {}) {
	const words = f.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
	const matchAuthor =
		words[0]?.startsWith('@') && words[0].length > 1
			? words.shift()!.slice(1)
			: f.author.toLowerCase();
	const filtered = rows.filter((p) => {
		if (f.id) return f.id === p.id;
		if (matchAuthor && p.author.toLowerCase() !== matchAuthor) return false;
		if ((f.year && p.year !== f.year) || (f.topic && p.topic !== f.topic)) return false;
		switch (f.status) {
			case 'archive':
				if (!p.label) return false;
				break;
			case 'rescored':
				if (!p.rescored) return false;
				break;
			case 'cited':
				if (!p.cited) return false;
				break;
			case 'settled':
				if (p.status !== 'correct' && p.status !== 'wrong') return false;
				break;
			default:
				if (f.status && p.status !== f.status) return false;
		}
		if (words.length) {
			const text = [
				p.author,
				p.text,
				p.topic,
				p.subject,
				p.year,
				p.status,
				labels[p.status],
				p.label,
				explanations[p.id]
			]
				.join(' ')
				.toLowerCase();
			return words.every((w) => text.includes(w));
		}
		return true;
	});
	const byDate = (a: Prediction, b: Prediction) => b.comment - a.comment;
	return filtered.sort((a, b) => {
		switch (f.sort) {
			case 'newest':
				return byDate(a, b);
			case 'oldest':
				return byDate(b, a);
			case 'bold':
				return (b.boldness ?? 0) - (a.boldness ?? 0) || (b.specificity ?? 0) - (a.specificity ?? 0);
			case 'specific':
				return (b.specificity ?? 0) - (a.specificity ?? 0) || (b.boldness ?? 0) - (a.boldness ?? 0);
			case 'probability':
				return (b.probability ?? -1) - (a.probability ?? -1);
			case 'author':
			case 'text':
			case 'topic':
			case 'subject':
				return a[f.sort].localeCompare(b[f.sort]);
			case 'status':
				return labels[a.status].localeCompare(labels[b.status]);
			default:
				return (
					(priorities.get(a.id) ?? featured.length) - (priorities.get(b.id) ?? featured.length) ||
					byDate(a, b)
				);
		}
	});
}
