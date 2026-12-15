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
	const categories = page.getByRole('group', { name: 'Blog categories' });
	const category = categories.getByRole('button').nth(1);
	const labels = page.getByRole('list', { name: 'Latest updates' }).locator('.meta span');
	const name = (await category.innerText()).trim();
	const count = (await labels.allInnerTexts()).filter((label) => label === name).length;
	expect(count).toBeGreaterThan(0);
	await category.press('Enter');
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	await expect(labels).toHaveText(Array(count).fill(name));
	await expect(page).toHaveURL(/tab=blog&category=/);
	await page.reload();
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	await first.click();
	await expect(page).toHaveURL(/\/blog\//);
	await page.goBack();
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	await expect(category).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Studio', exact: true }).click();
	await expect(categories).toHaveCount(0);
	await expect(page).toHaveURL(/\/news\?tab=studio$/);
});

test('Studio shows dated releases, archive records and external work', async ({ page }) => {
	await page.goto('/news?tab=studio&studio=arcade');
	const list = page.getByRole('list', { name: 'Latest updates' });
	await expect(list.getByText('Arcade · In the archive').first()).toBeVisible();
	await expect(list.getByRole('link', { name: /Flow Fields/ })).toHaveAttribute(
		'href',
		'/studio/arcade/flow'
	);
	await page.getByRole('button', { name: 'Jukebox' }).click();
	const track = list.getByRole('link', { name: /Raekm Descends/ });
	await expect(track).toHaveAttribute(
		'href',
		'https://soundcloud.com/tempoimmaterial/raekm-descends'
	);
	await expect(track).toHaveAttribute('target', '_blank');
	await expect(list.getByText(/Flow Fields/)).toHaveCount(0);
});

test('Illustrations opens a painting or falls back to All for an empty gallery', async ({
	page
}) => {
	await page.goto('/news?tab=studio&studio=illustrations');
	const filters = page.getByRole('group', { name: 'Studio collections' });
	await expect(filters).toBeVisible();
	const paintings = filters.getByRole('button', { name: 'Illustrations' });
	if (!(await paintings.count())) {
		await expect(filters.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(page.getByRole('heading', { name: /Flow Fields/ })).toBeVisible();
		return;
	}
	await expect(paintings).toHaveAttribute('aria-pressed', 'true');
	const first = page.getByRole('list', { name: 'Latest updates' }).getByRole('link').first();
	const name = await first.locator('h2').innerText();
	await first.click();
	await expect(page.getByRole('dialog', { name })).toBeVisible();
	const close = page.getByRole('button', { name: 'Close painting' });
	await expect(close).toBeFocused();
	for (const key of ['Tab', 'Shift+Tab']) {
		await page.keyboard.press(key);
		await expect(close).toBeFocused();
	}
	await page.keyboard.press('Escape');
	await expect(page).toHaveURL(/\/studio\/illustrations$/);
	await expect(page.getByRole('button', { name: `Open ${name}`, exact: true })).toBeFocused();
	await page.goBack();
	await expect(paintings).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});

test('shared changelog links open the full history and can return to the summaries', async ({
	page
}) => {
	await page.goto('/news?tab=site&site=full');
	await expect(page.locator('[data-prose]')).toContainText('New studio homepage!');
	await page.getByRole('button', { name: 'Hide full changelog' }).click();
	const diary = page.getByRole('list', { name: 'Site updates' });
	await expect(diary.getByRole('heading', { name: 'Send someone a poem' })).toBeVisible();
	await expect(diary.getByRole('link', { name: 'Find a poem' })).toHaveAttribute(
		'href',
		'/studio/hfc'
	);
});
