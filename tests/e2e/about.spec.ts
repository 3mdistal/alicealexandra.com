import { expect, test } from '@playwright/test';

test('mobile About keeps paragraphs separate and restores illustrated links and navigation', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/about');
	await page.getByRole('button', { name: 'Open menu' }).click();
	await page.getByRole('button', { name: 'Close menu' }).click();
	const question = page.getByText('If art is to be mimesis', { exact: false }).locator('..');
	await question.scrollIntoViewIfNeeded();
	const gaps = await question.evaluate((el) => [
		el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom,
		el.nextElementSibling!.getBoundingClientRect().top - el.getBoundingClientRect().bottom
	]);
	for (const gap of gaps) expect(gap).toBeGreaterThan(16);
	await expect(page.locator('figure img').last()).toHaveCSS('animation-name', 'none');
	await page.locator('#connect').scrollIntoViewIfNeeded();
	const drawings = page.locator('#connect a img');
	await expect(drawings).toHaveCount(4);
	for (const drawing of await drawings.all())
		await expect(drawing).toHaveAttribute('alt', /illustrat|painted/i);
});

test('paintings animate as they enter while prose stays visible', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/about');
	const painting = page.locator('figure').last();
	await expect(painting).not.toHaveClass(/entered/);
	await painting.scrollIntoViewIfNeeded();
	await expect(painting).toHaveClass(/entered/);
	await expect(painting.locator('img')).not.toHaveCSS('animation-name', 'none');
	await expect(painting.locator('img')).toHaveCSS('border-radius', '24px');
	await expect(page.locator('article').last().locator('p').first()).toHaveCSS('opacity', '1');
});

for (const colorScheme of ['dark', 'light'] as const) {
	test(`About continues the homepage wave into a distinct ${colorScheme} reading area`, async ({
		page
	}) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
		await page.goto('/');
		const wave = await page
			.locator('.homepage-section.about')
			.evaluate((el) => getComputedStyle(el).backgroundColor);
		await page.goto('/about');
		await expect(page.locator('.opening')).toHaveCSS('background-color', wave);
		const [hero, paper] = await page.evaluate(() => {
			const ctx = document.createElement('canvas').getContext('2d')!;
			function brightness(selector: string) {
				ctx.fillStyle = getComputedStyle(document.querySelector(selector)!).backgroundColor;
				ctx.fillRect(0, 0, 1, 1);
				const rgb = ctx.getImageData(0, 0, 1, 1).data;
				return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
			}
			return [brightness('.opening'), brightness('main')] as const;
		});
		if (colorScheme === 'dark') expect(paper).toBeLessThan(hero);
		else expect(paper).toBeGreaterThan(hero);
	});
}

test('social drawings spring in once as the reader reaches them', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/about');
	const drawings = page.locator('#connect #container > div');
	await expect(drawings).toHaveCount(4);
	expect(
		await drawings.evaluateAll((items) => items.flatMap((item) => item.getAnimations()))
	).toHaveLength(0);
	await page.locator('#connect').scrollIntoViewIfNeeded();
	await page.waitForFunction(
		() => document.querySelector('#connect #container > div')?.getAnimations().length
	);
	const delays = await drawings.evaluateAll((items) =>
		items.map((item) => item.getAnimations()[0]!.effect!.getTiming().delay)
	);
	expect(delays).toEqual([0, 90, 180, 270]);
	await drawings.evaluateAll((items) => items.forEach((item) => item.getAnimations()[0]!.finish()));
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.locator('#connect').scrollIntoViewIfNeeded();
	expect(
		await drawings.evaluateAll((items) => items.flatMap((item) => item.getAnimations()))
	).toHaveLength(0);
});

test('reading a blog post leaves About typography and background unchanged', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto('/about');
	const paragraph = page.locator('article p').first();
	const appearance = () =>
		paragraph.evaluate((p) => {
			const style = getComputedStyle(p);
			return {
				background: getComputedStyle(document.body).backgroundColor,
				color: style.color,
				fontSize: style.fontSize,
				margin: style.margin,
				firstLetter: getComputedStyle(p, '::first-letter').color
			};
		});
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'about');
	const initial = await appearance();
	await page.locator('.site-chrome__home').hover();
	await page.locator('.site-chrome__link[href="/blog"]').click();
	await page.getByRole('list', { name: 'Blog posts' }).getByRole('link').first().click();
	await expect(page.locator('[data-prose]')).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL(/\/blog$/);
	await expect(page.locator('.app')).toHaveAttribute('data-surface', 'default');
	await expect(page.locator('html')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	await page.goBack();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'about');
	await expect(paragraph).toHaveCSS('transition-duration', '0s');
	expect(await appearance()).toEqual(initial);
});
