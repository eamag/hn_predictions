import { defineConfig } from '@playwright/test';

const port = Number(Bun.env.HN_TEST_PORT ?? 8793);
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
	webServer: {
		command: `bun run build && bunx --bun vite preview --host 127.0.0.1 --port ${port} --strictPort`,
		url: baseURL,
		timeout: 90000
	},
	use: { baseURL, trace: 'retain-on-failure' },
	testDir: 'tests',
	workers: 2
});
