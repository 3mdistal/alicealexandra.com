import { expect, test } from '@playwright/test';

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
	const show = page.getByRole('button', { name: /Show .* more from/ }).first();
	await show.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: /Show fewer/ }).first()).toBeVisible();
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

test('Career navigation and pull request arrows fit across screen sizes', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/career');
	await page.evaluate(() => document.fonts.ready);
	for (const width of [320, 390, 700, 768, 1024, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		const links = page.getByRole('navigation', { name: 'Career', exact: true });
		await expect(links).toBeVisible();
		const menu = page.getByRole('navigation', { name: 'Primary' }).locator('.site-chrome__home');
		await expect
			.poll(async () => {
				const a = await links.boundingBox(),
					b = await menu.boundingBox();
				return !!a && !!b && (a.x + a.width <= b.x || a.y >= b.y + b.height);
			})
			.toBe(true);
		const arrows = page.locator('main li a .link-arrow');
		expect(
			await arrows.evaluateAll(
				(icons) =>
					icons.length > 0 &&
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
});
