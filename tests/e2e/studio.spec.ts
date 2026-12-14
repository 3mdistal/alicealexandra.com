import { expect, test, type Locator } from '@playwright/test';
import { loadStudioCards } from '../../src/lib/content/studio.ts';

// Pauses the card's transitions as they start, so a test can step to any moment of the turn.
async function stepTurn(card: Locator) {
	await card.evaluate((el) =>
		el.addEventListener('transitionrun', () => el.getAnimations().forEach((turn) => turn.pause()))
	);
	return {
		async at(ms: number) {
			await expect.poll(() => card.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
			return card.evaluate((el, ms) => {
				for (const turn of el.getAnimations()) {
					turn.pause();
					turn.currentTime = ms;
				}
				const face = (name: string) => Number(getComputedStyle(el.querySelector(name)!).opacity);
				const { rotate, scale } = getComputedStyle(el);
				return {
					angle: parseFloat(rotate.replace('y ', '')),
					scale: Number(scale),
					front: face('.front'),
					back: face('.back')
				};
			}, ms);
		},
		finish: () => card.evaluate((el) => el.getAnimations().forEach((turn) => turn.finish()))
	};
}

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

test('each collection has an accessible description and one direct link', async ({ page }) => {
	const cards = await loadStudioCards();
	await page.goto('/studio');
	const gallery = page.getByRole('list', { name: 'Studio collections' });
	await expect(gallery.getByRole('link')).toHaveCount(cards.length);
	if (!cards.length) await expect(gallery).toContainText('empty');
	for (const card of cards) {
		const link = gallery.getByRole('link', { name: card.title, exact: true });
		await expect(link).toHaveAttribute('href', card.destinationUrl);
		await expect(link).toHaveAccessibleDescription(card.description);
		await expect(
			link.locator(card.destinationUrl.startsWith('/') ? '.forward' : '.external')
		).toBeVisible();
	}
});

test('the card springs past its back, then draws in before it snaps home', async ({ page }) => {
	test.skip(!(await loadStudioCards()).length, 'No cards');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/studio');
	const link = page.getByRole('list', { name: 'Studio collections' }).getByRole('link').first();
	const card = link.locator('.card');
	const turn = await stepTurn(card);

	await link.hover();
	const leaving = await turn.at(150);
	expect(leaving).toMatchObject({ front: 1, back: 0 });
	expect(leaving.scale).toBeLessThan(0.95);
	const swing = await turn.at(400);
	expect(swing).toMatchObject({ front: 0, back: 1 });
	expect(swing.angle).toBeGreaterThan(185);
	await turn.finish();
	await expect(card).toHaveCSS('rotate', 'y 180deg');
	await expect(link.locator('.front')).toHaveCSS('opacity', '0');
	await expect(link.locator('.back')).toHaveCSS('opacity', '1');

	await page.mouse.move(0, 0);
	expect(await turn.at(190)).toEqual({ angle: 180, scale: 1, front: 0, back: 1 });
	const drawnIn = await turn.at(310);
	expect(drawnIn).toMatchObject({ angle: 180, front: 0, back: 1 });
	expect(drawnIn.scale).toBeLessThan(0.95);
	const homeward = await turn.at(450);
	expect(homeward).toMatchObject({ front: 1, back: 0 });

	// Caught on the way home, the card goes back over from where it is.
	await link.hover();
	const caught = await turn.at(0);
	expect(Math.abs(caught.angle - homeward.angle)).toBeLessThan(5);
	expect(Math.abs(caught.scale - homeward.scale)).toBeLessThan(0.02);
	await turn.finish();
	await expect(card).toHaveCSS('rotate', 'y 180deg');

	await page.mouse.move(0, 0);
	await turn.at(0);
	await turn.finish();
	await expect(card).toHaveCSS('rotate', 'y 0deg');
	await expect(link.locator('.front')).toHaveCSS('opacity', '1');
	await expect(link.locator('.back')).toHaveCSS('opacity', '0');
});

test('a sweep shorter than one frame still turns each card over and back', async ({ page }) => {
	test.skip(!(await loadStudioCards()).length, 'No cards');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/studio');
	await page.waitForLoadState('networkidle');
	const cards = page.getByRole('list', { name: 'Studio collections' }).locator('.card');
	const count = Math.min(3, await cards.count());
	expect(count).toBeGreaterThan(0);
	// Dispatch the entire sweep synchronously so transitionrun cannot fire until after exit.
	await cards.evaluateAll((items) => {
		for (const card of items.slice(0, 3)) {
			card.addEventListener('transitionend', (event) => {
				if (event instanceof TransitionEvent && event.propertyName === '--card-turn') {
					const stops = card.getAttribute('data-stops') ?? '';
					card.setAttribute('data-stops', stops + getComputedStyle(card).rotate + '; ');
				}
			});
			const link = card.closest('a')!;
			link.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
			link.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
		}
	});
	for (let i = 0; i < count; i++) {
		await expect(cards.nth(i)).toHaveAttribute('data-stops', 'y 180deg; y 0deg; ');
	}
});

test('hover and keyboard focus reveal the back without motion when requested', async ({ page }) => {
	test.skip(!(await loadStudioCards()).length, 'No cards');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/studio');
	const link = page.getByRole('list', { name: 'Studio collections' }).getByRole('link').first();
	const card = link.locator('.card');
	await expect(card).toHaveCSS('rotate', 'y 0deg');
	await link.hover();
	await expect(card).toHaveCSS('rotate', 'y 180deg');
	expect(await card.evaluate((el) => el.getAnimations().length)).toBe(0);
	await page.mouse.move(0, 0);
	await expect(card).toHaveCSS('rotate', 'y 0deg');
	await page.getByRole('link', { name: 'tempo immaterial', exact: true }).focus();
	await page.keyboard.press('Tab');
	await expect(link).toBeFocused();
	await expect(link).toHaveCSS('outline-style', 'solid');
	await expect(link).not.toHaveCSS('outline-width', '0px');
	await expect(card).toHaveCSS('rotate', 'y 180deg');
});

test.describe('touch', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test('the description sits below the photo without a tap', async ({ page }) => {
		test.skip(!(await loadStudioCards()).length, 'No cards');
		await page.goto('/studio');
		const link = page.getByRole('list', { name: 'Studio collections' }).getByRole('link').first();
		const front = await link.locator('.front').boundingBox();
		const back = await link.locator('.back').boundingBox();
		expect(front && back && back.y >= front.y + front.height).toBe(true);
		await page.getByRole('link', { name: 'tempo immaterial', exact: true }).focus();
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
		await expect(link).toHaveCSS('outline-style', 'solid');
		await expect(link).not.toHaveCSS('outline-width', '0px');
	});
});

test('the cinema card keeps anthropotpourri together at each column change', async ({ page }) => {
	const cards = await loadStudioCards();
	test.skip(!cards.some((card) => /^anthro-?potpourri$/.test(card.title)), 'No cinema card');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/studio');
	const link = page.getByRole('link', { name: 'anthropotpourri', exact: true });
	const heading = link.getByRole('heading');
	await expect(heading).toHaveText('anthropotpourri');
	await page.evaluate(() => document.fonts.ready);
	for (const width of [320, 390, 619, 620, 959, 960, 1440]) {
		await page.setViewportSize({ width, height: 840 });
		const fits = await heading.evaluate((title) => {
			const range = document.createRange();
			range.selectNodeContents(title);
			const text = range.getBoundingClientRect();
			const card = title.closest('a')!.getBoundingClientRect();
			const oneLine = range.getClientRects().length === 1;
			return oneLine && text.left >= card.left && text.right <= card.right;
		});
		expect(fits, `cinema title at ${width}px`).toBe(true);
	}
});
