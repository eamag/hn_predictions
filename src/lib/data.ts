import indexUrl from './generated/catalogue.json?url';
import detailsUrl from './generated/details.json?url';
import type { Catalogue, Details } from './model';

async function read<T>(url: string): Promise<T> {
	const response = await fetch(url);
	if (!response.ok) throw Error('Could not load predictions');
	return response.json();
}

// Prerender directly from the snapshot. Send data to the browser as cacheable JSON, outside the JS bundle.
export const catalogue: Catalogue = import.meta.env.SSR
	? ((await import('./generated/catalogue.json')).default as Catalogue)
	: await read<Catalogue>(indexUrl);
export const rows = catalogue.rows;
export const years = [...new Set(rows.map((p) => p.year))].sort().reverse();
export const topics = [...new Set(rows.map((p) => p.topic))].sort();
export const archive = rows.filter((p) => p.label);

type Notes = { originals: Record<number, string>; details: Record<string, Details> };
let pending: Promise<Record<string, Details>> | undefined;
export function more(): Promise<Record<string, Details>> {
	return (pending ??= read<Notes>(detailsUrl)
		.then(({ originals, details }) =>
			Object.fromEntries(
				rows.map((p) => [p.id, { ...details[p.id], original: originals[p.comment] }])
			)
		)
		.catch((e) => {
			pending = undefined;
			throw e;
		}));
}
