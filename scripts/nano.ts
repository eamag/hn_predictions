export const model = 'mistral-5-0-nano';
export const hash = (text: string) => new Bun.CryptoHasher('sha256').update(text).digest('hex');

export class IncompleteModelResponse extends Error {
	constructor(public readonly finishReason: string) {
		super('Incomplete or unexpected model response: ' + finishReason);
		this.name = 'IncompleteModelResponse';
	}
}

export function textContent(content: string | { type: string; text?: string }[]) {
	return typeof content === 'string'
		? content
		: content
				.filter((c) => c.type === 'text')
				.map((c) => c.text)
				.join('');
}

// Only cache validated JSON. The API may return private reasoning chunks alongside the answer.
export async function ask<T>(
	system: string,
	input: unknown,
	validate: (answer: unknown) => T,
	options: { effort?: 'low' | 'high' } = {}
): Promise<T> {
	const body = JSON.stringify({
		model,
		reasoning_effort: options.effort ?? 'low',
		max_tokens: 10000,
		response_format: { type: 'json_object' },
		messages: [
			{ role: 'system', content: system },
			{ role: 'user', content: JSON.stringify(input) }
		]
	});
	const file = Bun.file('.cache/nano/' + hash(body) + '.json');
	if (await file.exists()) return validate(await file.json());
	const key = Bun.env.MISTRAL_API_KEY?.trim();
	if (!key) throw Error('Missing MISTRAL_API_KEY. Load it with bun --env-file=…');
	for (let attempt = 0; ; attempt++) {
		try {
			const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
				method: 'POST',
				headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
				body,
				signal: AbortSignal.timeout(120_000)
			});
			if (!res.ok) throw new Error('Mistral HTTP ' + res.status);
			const data = await res.json();
			if (data.model !== model) throw Error('Unexpected model response');
			if (data.choices[0].finish_reason !== 'stop')
				throw new IncompleteModelResponse(data.choices[0].finish_reason);
			const json = JSON.parse(textContent(data.choices[0].message.content));
			const checked = validate(json);
			await Bun.write(file, JSON.stringify(json));
			return checked;
		} catch (err) {
			if (
				attempt >= 3 ||
				/HTTP 40[0134]/.test(String(err)) ||
				(err instanceof IncompleteModelResponse && err.finishReason === 'length')
			)
				throw err;
			await Bun.sleep(1000 * 2 ** attempt);
		}
	}
}

export async function parallel<T, U>(items: T[], task: (item: T) => Promise<U>, concurrency = 8) {
	let next = 0;
	let done = 0;
	const result = new Array<U>(items.length);
	const failures: string[] = [];
	await Promise.all(
		Array.from({ length: Math.min(items.length, Math.max(1, concurrency)) }, async () => {
			while (next < items.length) {
				const i = next++;
				try {
					result[i] = await task(items[i]);
				} catch (err) {
					failures.push('Item ' + i + ': ' + String(err));
					if (/HTTP 40[0134]/.test(String(err))) throw err;
				}
				if (++done % 25 === 0 || done === items.length) console.log(done + '/' + items.length);
			}
		})
	);
	if (failures.length) throw Error(failures.join('\n'));
	return result;
}
