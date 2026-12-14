import { expect, test } from '@playwright/test';

test('Latest collects the dated sections, and a keyboard filter survives reload', async ({
	page
}) => {
	await page.goto('/news');
	const filters = page.getByRole('group', { name: 'Filter news' });
	const list = page.getByRole('list', { name: 'Latest updates' });
	await expect(filters).toBeVisible();
	const dates = await list
		.locator('time')
		.evaluateAll((times) => times.map((t) => t.getAttribute('datetime')));
	expect(dates).toEqual([...dates].sort().reverse());
	let total = 0;
	for (const section of ['Blog', 'Career', 'Studio']) {
		const button = filters.getByRole('button', { name: section });
		await button.press('Enter');
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		total += await list.locator('time').count();
	}
	expect(total).toBe(dates.length);
	await page.getByRole('button', { name: 'Tall Tales' }).press('Space');
	await expect(page).toHaveURL(/tab=studio&studio=tall-tales/);
	await page.reload();
	await expect(page.getByRole('button', { name: 'Tall Tales' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(
		list.getByRole('link', { name: /Tall Tales · Edited The Goat Hunters/ })
	).toBeVisible();
	await expect(list.getByText('pandemonium', { exact: true })).toHaveCount(0);
	await filters.getByText('Latest').click();
	await expect(list.locator('time')).toHaveCount(total);
	await expect(page).toHaveURL(/\/news$/);
});

test('on a phone the newest link clears the controls and Back restores the Blog filter', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/news');
	const button = page.getByRole('button', { name: 'Blog', exact: true });
	await expect(button).toBeVisible();
	const letter = page.locator('main header img');
	await letter.evaluate((img: HTMLImageElement) => img.decode());
	const art = await letter.boundingBox();
	const filter = await button.boundingBox();
	expect(art && filter && art.y + art.height <= filter.y).toBe(true);
	const first = page.getByRole('list', { name: 'Latest updates' }).getByRole('link').first();
	await expect(first).toBeInViewport({ ratio: 1 });
	await button.click();
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	await first.click();
	await expect(page).toHaveURL(/\/blog\//);
	await page.goBack();
	await expect(button).toHaveAttribute('aria-pressed', 'true');
});

test('shared changelog links open the full history and can return to the summaries', async ({
	page
}) => {
	await page.goto('/news?tab=site&site=full');
	await expect(page.locator('[data-prose]')).toBeVisible();
	await page.getByRole('button', { name: 'Hide full changelog' }).click();
	await expect(page.getByRole('list', { name: 'Site updates' })).toBeVisible();
});
