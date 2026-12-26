import { expect, test } from '@playwright/test';

test('the blog pairs each theme with its painting and keeps the drips above the filters', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/blog');
	const bird = page.getByRole('img', { name: 'A watercolor kingfisher in flight.' });
	const filters = page.getByRole('group', { name: 'Filter posts by category' });
	await expect(filters).toBeVisible();
	for (const width of [320, 510, 511, 1440]) {
		await page.setViewportSize({ width, height: 850 });
		for (const colorScheme of ['light', 'dark'] as const) {
			await page.emulateMedia({ colorScheme });
			await expect
				.poll(() =>
					bird.evaluate((img: HTMLImageElement) =>
						img.complete && img.naturalWidth ? img.currentSrc : ''
					)
				)
				.toContain('kingfisher-' + colorScheme + '.webp');
			await expect
				.poll(async () => {
					const image = await bird.boundingBox();
					const controls = await filters.boundingBox();
					return (
						image &&
						controls &&
						image.y + image.height <= controls.y &&
						image.x >= 0 &&
						image.x + image.width <= width
					);
				})
				.toBe(true);
		}
	}
});

test('category buttons filter the list by keyboard and All restores every entry', async ({
	page
}) => {
	await page.goto('/blog');
	const posts = page.getByRole('list', { name: 'Blog posts' }).getByRole('listitem');
	const filters = page.getByRole('group', { name: 'Filter posts by category' }).getByRole('button');
	await expect(filters.first()).toBeVisible();
	const total = await posts.count();
	const category = filters.nth(1);
	const label = await category.innerText();
	const matches = (await posts.locator('time + span').allTextContents()).filter(
		(text) => text.trim() === label
	).length;
	expect(matches).toBeGreaterThan(0);
	await category.press('Enter');
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	await expect(posts).toHaveCount(matches);
	await filters.first().press('Space');
	await expect(posts).toHaveCount(total);
});

test('switching to a short category keeps the filters under the pointer', async ({ page }) => {
	await page.goto('/blog');
	const buttons = page.getByRole('group', { name: 'Filter posts by category' }).getByRole('button');
	const all = buttons.first();
	await expect(all).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	// The CI fixture has a single post. Even a list that short should let the
	// reader bring the buttons to the top and keep them there between clicks.
	for (const width of [1490, 390, 320]) {
		await page.setViewportSize({ width, height: 840 });
		await all.evaluate((button) => button.scrollIntoView({ block: 'start' }));
		const top = () => all.evaluate((button) => button.getBoundingClientRect().top);
		await expect.poll(top).toBeLessThan(1);
		const initial = await top();
		for (const button of [...(await buttons.all()).slice(1), all]) {
			await button.click();
			await expect(button).toHaveAttribute('aria-pressed', 'true');
			expect(Math.abs((await top()) - initial)).toBeLessThan(1);
		}
	}
});

test('an article has its paper background before hydration', async ({ browser }) => {
	const page = await browser.newPage({ javaScriptEnabled: false });
	try {
		await page.goto('/blog');
		await page.getByRole('list', { name: 'Blog posts' }).getByRole('link').first().click();
		const paper = await page
			.locator('.page-wrapper')
			.evaluate((el) => getComputedStyle(el).backgroundColor);
		expect(paper).not.toBe('rgba(0, 0, 0, 0)');
		await expect(page.locator('html')).toHaveCSS('background-color', paper);
		await expect(page.locator('body')).toHaveCSS('background-color', paper);
	} finally {
		await page.close();
	}
});

test('a blog category link survives reading a post and returning', async ({ page }) => {
	await page.goto('/blog?category=missing&from=archive');
	const filters = page.getByRole('group', { name: 'Filter posts by category' });
	const all = filters.getByRole('button', { name: 'All', exact: true });
	await expect(all).toHaveAttribute('aria-pressed', 'true');
	const category = filters.getByRole('button').nth(1);
	const label = (await category.innerText()).trim();
	await category.press('Enter');
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	expect(new URL(page.url()).searchParams.get('category')).toBe(label);
	await page.reload();
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('list', { name: 'Blog posts' }).getByRole('link').first().click();
	await expect(page).toHaveURL(/\/blog\//);
	await page.goBack();
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	await all.click();
	await expect(page).toHaveURL(/\/blog\?from=archive$/);
});
