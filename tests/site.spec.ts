import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
});

test('latest thread, year controls, and filter links survive reload', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Prediction explorer' })).toBeVisible();
	await page.getByRole('link', { name: /Open for 2027/ }).click();
	const items = page.locator('article');
	await expect(page.getByLabel('Year', { exact: true })).toHaveValue('y2027');
	await expect(items.first()).toContainText('Open');
	await page.getByLabel('Topic', { exact: true }).selectOption('Technology');
	await page.getByLabel('Verdict', { exact: true }).selectOption('open');
	await page.getByLabel('Sort by').selectOption('specific');
	await page.reload();
	await expect(page.getByLabel('Sort by')).toHaveValue('specific');
	await expect(page.locator('article .year').first()).toHaveText('2027');
	await expect(page.locator('article .topic').first()).toHaveText('Technology');
	await page.getByRole('button', { name: 'Next page' }).click();
	await expect(page.getByText(/^Page 2 of/)).toBeVisible();
	await page.getByLabel('Rows per page').selectOption('10');
	await expect(items).toHaveCount(10);
	await expect(page.getByText(/^Page 1 of/)).toBeVisible();
	await page.getByRole('link', { name: 'Clear filters' }).click();
	await expect(page.getByLabel('Year', { exact: true })).toHaveValue('');
});

test('exact author search, no match, source, and evidence download', async ({ page }) => {
	await page.goto('/table');
	const search = page.getByRole('searchbox');
	await expect(page.locator('article').first()).toBeVisible();
	await page.waitForLoadState('networkidle');
	await page.keyboard.press('/');
	await expect(search).toBeFocused();
	await search.fill('impossible_query_rsw31');
	await expect(page.getByText('No matching predictions')).toBeVisible();
	await search.fill('@BaudouinVH');
	await expect(page.locator('article .by a:first-child').first()).toHaveText('BaudouinVH');
	await page.getByLabel('Verdict', { exact: true }).selectOption('cited');
	await page.getByRole('button', { name: /Bluesky will reach/ }).click();
	await expect(page.getByRole('link', { name: /Bluesky 2025 transparency/i })).toHaveAttribute(
		'href',
		/^https:\/\/bsky.social/
	);
	await expect(page.locator('article.expanded blockquote')).toContainText('100 million');
	const downloading = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Download predictions' }).click();
	const data = JSON.parse(await Bun.file(await (await downloading).path()).text());
	expect(data.predictions.length).toBeGreaterThan(0);
	for (const p of data.predictions) {
		expect(p.author).toBe('BaudouinVH');
		expect(p.sources[0].url).toMatch(/^https:/);
	}
});

test('permalinks identify original HN comments and distinguish historical frequency', async ({
	page
}) => {
	await page.goto('/?id=50982678-1');
	await expect(page.locator('article')).toHaveCount(1);
	await expect(page.getByText(/95% CI/).last()).toBeVisible();
	await expect(page.getByRole('link', { name: 'View comment' })).toHaveAttribute(
		'href',
		'https://news.ycombinator.com/item?id=50982678'
	);
	await expect(page.locator('article')).toContainText('Awaiting an outcome');
	await page.getByRole('link', { name: 'mv4', exact: true }).click();
	await expect(page).toHaveURL(/author=mv4/);
	await page.getByRole('searchbox').fill('@BaudouinVH bluesky');
	await expect(page.locator('article .by a:first-child').first()).toHaveText('BaudouinVH');
	await expect(page).not.toHaveURL(/author=mv4/);
	await page.goto('/?id=50672057-1');
	await expect(page.getByRole('link', { name: 'Show HN thread' })).toHaveAttribute(
		'href',
		/50633531/
	);
});

test('cardigan predictions from the standard thread import are searchable', async ({ page }) => {
	await page.goto('/?q=@cardigan');
	await expect(page.locator('article').first()).toBeVisible();
	await expect(page.locator('article .by a:first-child').first()).toHaveText('cardigan');
	await expect(page.locator('.matches b')).not.toHaveText('0');
});

test('leaderboard links to matching rows and separates evidence from archive', async ({ page }) => {
	await page.goto('/leaderboard');
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: 'Topics' }).click();
	await page.getByLabel('Source', { exact: true }).selectOption('cited');
	await expect(page.locator('.person').first()).toHaveAttribute('href', /topic=.*status=cited/);
	await page.locator('.person').first().click();
	await expect(page.getByLabel('Verdict', { exact: true })).toHaveValue('cited');
	await page.goto('/?status=archive');
	await expect(page.locator('.matches b')).toHaveText('2,804');
	await page.locator('article button.open').first().click();
	await expect(page.getByText(/Original 2024 label/)).toBeVisible();
});

test('rescored archive verdict shows evidence and preserves the original 2024 label', async ({
	page
}) => {
	await page.goto('/?id=29782939-2');
	const article = page.locator('article');
	await expect(article).toHaveCount(1);
	await expect(article).toContainText('Incorrect');
	await expect(article).not.toContainText('Partial');
	await expect(article).toContainText('Why this verdict?');
	await expect(article.locator('a.source').first()).toHaveAttribute(
		'href',
		/^https:\/\/(en\.wikipedia\.org|www\.britannica\.com|www\.reuters\.com)\//
	);
	await expect(article).toContainText('Original 2024 label · mostly correct');
	await expect(article).toContainText('Re-checked against public records');
});

test('mobile layout, persistent dark theme, and methods', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	for (const url of ['/', '/leaderboard', '/methodology', '/?id=42495011-1']) {
		await page.goto(url);
		await page.waitForLoadState('networkidle');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			360
		);
	}
	await page.getByRole('button', { name: 'Use dark theme' }).click();
	await page.reload();
	await expect(page.getByRole('button', { name: 'Use light theme' })).toBeVisible();
	await page.getByRole('link', { name: 'Methodology' }).click();
	await expect(page.getByRole('link', { name: '95% Wilson confidence interval' })).toBeVisible();
});

test('Static preview returns a real 404 and cache headers for immutable assets', async ({
	request
}) => {
	const response = await request.get('/not-a-page');
	expect(response.status()).toBe(404);
	const home = await request.get('/');
	const stylesheet = (await home.text()).match(/href="([^"]+\.css)"/);
	expect(stylesheet).not.toBeNull();
	const asset = await request.get(new URL(stylesheet![1], home.url()).href);
	expect(asset.headers()['cache-control']).toContain('immutable');
});
