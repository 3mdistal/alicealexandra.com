import { expect, test } from '@playwright/test';

test('link arrows follow the destination on hover and keyboard focus', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/blog');
	const post = page.getByRole('list', { name: 'Blog posts' }).getByRole('link').first();
	const arrow = post.locator('svg');
	await post.hover();
	await expect(arrow).toHaveCSS('translate', '6px');
	await expect(arrow).toHaveCSS('opacity', '1');
	await expect(arrow).toHaveAttribute('aria-hidden', 'true');

	await page.goto('/career');
	const pull = page.getByRole('link', { name: /#10913/ });
	await pull.hover();
	await expect(pull.locator('svg')).toHaveCSS('rotate', '-45deg');
	await expect(pull.locator('svg')).toHaveCSS('translate', '4px -4px');
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(pull.locator('svg')).toHaveCSS('translate', 'none');

	await page.goto('/career/writing');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const footer = page.locator('footer');
	const back = footer.getByRole('link', { name: 'Career', exact: true });
	await back.focus();
	await page.keyboard.press('Tab');
	await expect(footer.getByRole('link', { name: 'Pull requests' }).locator('svg')).toHaveCSS(
		'translate',
		'4px'
	);
	await page.keyboard.press('Shift+Tab');
	await expect(back).toBeFocused();
	await expect(back.locator('svg')).toHaveCSS('translate', '-4px');
});

test('filters and section links keep the active wave when hovered', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const [path, label] of [
		['/blog', 'Filter posts by category'],
		['/career/pull-requests', 'Filter by organization']
	] as const) {
		await page.goto(path);
		const group = page.getByRole('group', { name: label });
		const all = group.getByRole('button', { name: 'All', exact: true });
		const choice = group.getByRole('button').nth(1);
		await all.hover();
		await expect(all.locator('svg')).toHaveCSS('opacity', '1');
		await choice.hover();
		await expect(choice.locator('svg')).toHaveCSS('opacity', '0.5');
		await choice.click();
		await expect(choice.locator('svg')).toHaveCSS('opacity', '1');
		await expect(all.locator('svg')).toHaveCSS('opacity', '0');
	}
	await page.goto('/career/parasail');
	for (const name of ['Career', 'Publications']) {
		const selected = page
			.getByRole('navigation', { name, exact: true })
			.locator('[aria-current="page"]');
		await selected.hover();
		await expect(selected.locator('svg')).toHaveCSS('opacity', '1');
	}
});
