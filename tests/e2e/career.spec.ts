import { expect, test, type Page } from '@playwright/test';

test('From a project to its public changes and back to writing', async ({ page }) => {
	await page.goto('/career');
	await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Agent Native Content');
	await expect(page.getByRole('link', { name: /#10913/ })).toHaveAttribute(
		'href',
		'https://github.com/BuilderIO/agent-native/pull/10913'
	);
	await page.getByRole('link', { name: 'Search PRs for “Content”' }).click();
	const search = page.getByRole('searchbox');
	await expect(search).toHaveValue('Content');
	await search.fill('#10913');
	await expect(page).toHaveURL(/q=%2310913/);
	await page.reload();
	await expect(search).toHaveValue('#10913');
	await expect(page.locator('main li a')).toHaveCount(1);
	await page.getByRole('button', { name: 'Vercel' }).click();
	await expect(page.getByText('No pull requests match this search.')).toBeVisible();
	await page.getByRole('button', { name: 'Clear filters' }).click();
	await expect(search).toHaveValue('');
	const month = page.locator('main section:has(button[aria-expanded])').first();
	const show = month.getByRole('button', { name: /Show .* more from/ });
	const rows = month.getByRole('listitem');
	const shown = await rows.count();
	await show.focus();
	await page.keyboard.press('Enter');
	const fewer = month.getByRole('button', { name: /Show fewer/ });
	await expect(fewer).toBeFocused();
	expect(await rows.count()).toBeGreaterThan(shown);
	await page.keyboard.press('Enter');
	await expect(rows).toHaveCount(shown);
	const nav = page.getByRole('navigation', { name: 'Career', exact: true });
	await nav.getByText('Writing').click();
	await page.getByRole('navigation', { name: 'Publications' }).getByText('Parasail').click();
	await expect(page.getByRole('link', { name: /Reduce coding-agent costs/ })).toHaveAttribute(
		'href',
		'https://www.parasail.io/blog/reduce-coding-agent-costs-with-opencode'
	);
	await page.goto('/career/builderio');
	await expect(page).toHaveURL(/\/career\/builder$/);
	await expect(page.getByRole('heading', { name: 'Builder.io' })).toBeVisible();
});

const sections = (page: Page) => page.getByRole('navigation', { name: 'Career', exact: true });

test('the header lines up with News, and its rabbit clears the title and menu', async ({
	page
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const width of [320, 390, 540, 768, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		const measure = async (path: string) => {
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const header = page.locator('main > header');
			const first =
				path === '/news'
					? page.getByRole('group', { name: 'Filter news' }).getByRole('button').first()
					: sections(page).getByRole('link').first();
			await expect(first).toBeVisible();
			const [wordmark, title, control] = await Promise.all([
				header.getByRole('link').boundingBox(),
				header.getByRole('heading', { level: 1 }).boundingBox(),
				first.boundingBox()
			]);
			return [
				wordmark?.x,
				wordmark?.y,
				wordmark?.width,
				title?.x,
				title?.y,
				control?.x,
				control?.y
			];
		};
		const news = await measure('/news');
		for (const [i, value] of (await measure('/career/pull-requests')).entries())
			expect(Math.abs(value! - news[i]!), `position ${i} at ${width}`).toBeLessThanOrEqual(1);

		for (const path of ['/career/pull-requests', '/career']) {
			await page.goto(path);
			await page.evaluate(() => document.fonts.ready);
			const gaps = await page.evaluate(() => {
				const range = document.createRange();
				range.selectNodeContents(document.querySelector('main h1')!);
				const title = range.getBoundingClientRect();
				const rabbit = document.querySelector('main header img')!.getBoundingClientRect();
				const menu = document.querySelector('.site-chrome__home')!.getBoundingClientRect();
				return {
					title: rabbit.left - title.right,
					// Its ears fill the left two thirds of the picture. The space beside them is clear.
					menu: Math.max(
						menu.left - (rabbit.left + (rabbit.width * 2) / 3),
						rabbit.top - menu.bottom
					)
				};
			});
			expect(gaps.title, `${path} title at ${width}`).toBeGreaterThanOrEqual(0);
			expect(gaps.menu, `${path} menu at ${width}`).toBeGreaterThanOrEqual(0);
		}
	}
});

test('Career lists and section links fit across screen sizes', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const path of ['/career', '/career/writing', '/career/pull-requests']) {
		await page.goto(path);
		await page.evaluate(() => document.fonts.ready);
		for (const width of [320, 390, 540, 541, 768, 1024, 1440]) {
			await page.setViewportSize({ width, height: 900 });
			await expect(sections(page)).toBeVisible();
			if (path === '/career/pull-requests') {
				const fits = await page.getByRole('searchbox').evaluate((el: HTMLInputElement) => {
					const context = document.createElement('canvas').getContext('2d')!;
					context.font = getComputedStyle(el).font;
					return context.measureText(el.placeholder).width <= el.clientWidth;
				});
				expect(fits, `search hint at ${width}px`).toBe(true);
			}
			const arrows = page.locator('main li a .link-arrow');
			await expect(arrows.first()).toBeVisible();
			expect(
				await arrows.evaluateAll((icons) =>
					icons.every((icon) => {
						const bounds = icon.getBoundingClientRect();
						return bounds.width > 0 && bounds.right <= window.innerWidth;
					})
				)
			).toBe(true);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
				width
			);
		}
	}
});
