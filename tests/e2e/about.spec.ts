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

for (const width of [320, 390, 540, 541, 600, 620, 820, 1440, 1920]) {
	test(`the About opening lines up with News at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		const masthead = async (path: string) => {
			await page.goto(path);
			return page.evaluate(() => {
				const wordmark = document.querySelector('main a[href="/"]')!;
				const { x, y, width } = wordmark.getBoundingClientRect();
				const heading = document.querySelector('h1')!;
				const { fontSize, fontStyle } = getComputedStyle(heading);
				return { x, y, width, left: heading.getBoundingClientRect().x, fontSize, fontStyle };
			});
		};
		const news = await masthead('/news');
		const about = await masthead('/about');
		for (const key of ['x', 'y', 'width', 'left'] as const)
			expect(Math.abs(about[key] - news[key]), key).toBeLessThan(1);
		expect(about.fontStyle).toBe(news.fontStyle);
		expect(parseFloat(about.fontSize)).toBeCloseTo(parseFloat(news.fontSize), 1);

		const layout = await page.evaluate(() => {
			const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
			const text = document.createRange();
			text.selectNodeContents(document.querySelector('h1')!);
			const hand = box('.hand');
			return {
				clear: text.getBoundingClientRect().right <= hand.left || box('h1').bottom <= hand.top,
				handToEdge: document.documentElement.clientWidth - hand.right,
				essayFollowsOpening: box('article h2').top - box('.opening').bottom,
				overflow: document.documentElement.scrollWidth - innerWidth
			};
		});
		expect(layout.clear, 'the heading clears the hand').toBe(true);
		expect(Math.abs(layout.handToEdge), 'the arm reaches the page edge').toBeLessThan(1);
		expect(layout.essayFollowsOpening).toBeGreaterThan(0);
		expect(layout.overflow).toBeLessThanOrEqual(0);
	});
}

test('enlarged About text clears the floating menu and flowers', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/about');
	const size = () => page.locator('h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
	for (const width of [320, 390, 600, 620, 820, 960]) {
		await page.setViewportSize({ width, height: 900 });
		const normal = await size();
		const zoom = await page.addStyleTag({ content: 'html { font-size: 200% }' });
		expect(await size(), `heading at ${width}px`).toBeGreaterThanOrEqual(normal);
		const clear = await page.evaluate(async () => {
			await document.fonts.ready;
			const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
			const text = document.createRange();
			text.selectNodeContents(document.querySelector('.wordmark')!);
			const menu = box('.site-chrome__home');
			const wordmark = text.getBoundingClientRect().right <= menu.left;
			text.selectNodeContents(document.querySelector('h1')!);
			const hand = box('.hand');
			return {
				wordmark,
				heading: box('h1').bottom <= hand.top || text.getBoundingClientRect().right <= hand.left
			};
		});
		expect(clear, `${width}px`).toEqual({ wordmark: true, heading: true });
		await zoom.evaluate((style) => style.parentNode?.removeChild(style));
	}
});

test('the hand rises and the wave gathers only when motion is welcome', async ({ page }) => {
	const animations = () =>
		page
			.locator('.hand, .veins')
			.evaluateAll((items) => items.map((item) => getComputedStyle(item).animationName));
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/about');
	for (const name of await animations()) expect(name).not.toBe('none');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	expect(await animations()).toEqual(['none', 'none']);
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

test('About leaves equal space on both sides of the social drawings', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/about');
	const drawings = page.locator('#connect #container > div');
	await expect(drawings).toHaveCount(4);
	for (const width of [390, 768, 1440, 1920]) {
		await page.setViewportSize({ width, height: 900 });
		const difference = await drawings.evaluateAll((items) => {
			const first = items[0]!.getBoundingClientRect();
			const last = items[3]!.getBoundingClientRect();
			return first.left - (document.documentElement.clientWidth - last.right);
		});
		expect(Math.abs(difference), `social margins at ${width}px`).toBeLessThan(1);
	}
});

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
