import { expect, test } from '@playwright/test';
import { loadStudioCards } from '../../src/lib/content/studio.ts';

test('the inkwell clears the collection list from phone to desktop', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/studio');
	const art = page.getByRole('img', { name: /watercolor magpie/ });
	await art.evaluate((img: HTMLImageElement) => img.decode());
	const gallery = page.getByRole('list', { name: 'Studio collections' });
	for (const width of [320, 390, 619, 620, 960, 1440]) {
		await page.setViewportSize({ width, height: 840 });
		const box = await art.boundingBox();
		const first = await gallery.boundingBox();
		expect(
			box && first && box.y + box.height <= first.y && box.x >= 0 && box.x + box.width <= width
		).toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			width
		);
	}
});

test('each collection has a visible description and one direct link', async ({ page }) => {
	const cards = await loadStudioCards();
	await page.goto('/studio');
	const gallery = page.getByRole('list', { name: 'Studio collections' });
	await expect(gallery.getByRole('link')).toHaveCount(cards.length);
	if (!cards.length) await expect(gallery).toContainText('empty');
	for (const card of cards) {
		const link = gallery.getByRole('link', { name: card.title, exact: true });
		await expect(link).toHaveAttribute('href', card.destinationUrl);
		await expect(link.getByText(card.description, { exact: true })).toBeVisible();
		await expect(
			link.locator(card.destinationUrl.startsWith('/') ? '.forward' : '.external')
		).toBeVisible();
	}
});
