import { expect, test, type Page } from '@playwright/test';

const SECTIONS = ['about', 'studio', 'career', 'blog', 'news'] as const;

// Desktop, short laptops, tablets, phones in both orientations, and large monitors.
const VIEWPORTS: Array<[number, number]> = [
	[1920, 1080],
	[1440, 900],
	[1280, 720],
	[1280, 600],
	[1280, 500],
	[1024, 600],
	[1000, 600],
	[1024, 1366],
	[768, 1024],
	[430, 932],
	[390, 844],
	[375, 667],
	[360, 740],
	[320, 568],
	[511, 480],
	[512, 480],
	[568, 320],
	[599, 480],
	[600, 480],
	[932, 430],
	[844, 390],
	[740, 360],
	[667, 375],
	[2560, 1440],
	[3440, 1440],
	[5120, 1440]
];

async function settledHomepage(page: Page, width: number, height: number) {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.setViewportSize({ width, height });
	await page.goto('/');
	await expect(page.locator('nav')).toHaveCSS('opacity', '1');
	await page.evaluate(() => document.fonts.ready);
}

/** Where each label's text is drawn, and which band the browser hit-tests there. */
function inspectLayout(page: Page) {
	return page.evaluate((sections) => {
		const bandAt = (x: number, y: number) =>
			document.elementFromPoint(x, y)?.closest('.homepage-section')?.classList[1] ?? 'none';
		const textBox = (el: Element) => {
			const range = document.createRange();
			range.selectNodeContents(el);
			return range.getBoundingClientRect();
		};
		const labels = sections.map((name) => {
			const box = textBox(document.querySelector(`.homepage-section-link.${name}`)!);
			const inset = 3;
			const points: Array<[number, number]> = [
				[box.left + box.width / 2, box.top + box.height / 2],
				[box.left + inset, box.top + inset],
				[box.right - inset, box.top + inset],
				[box.left + inset, box.bottom - inset],
				[box.right - inset, box.bottom - inset]
			];
			const hits = points.map(([x, y]) =>
				y < 0 || y > innerHeight || x < 0 || x > innerWidth ? 'offscreen' : bandAt(x, y)
			);
			return { name, hits };
		});
		const header = ['.logo', '.site-title', '.subtitle'].map((selector) => {
			const el = document.querySelector(selector)!;
			const box = selector === '.logo' ? el.getBoundingClientRect() : textBox(el);
			const covered = [0.1, 0.5, 0.9].some((fx) =>
				[0.2, 0.8].some(
					(fy) => bandAt(box.left + box.width * fx, box.top + box.height * fy) !== 'none'
				)
			);
			return { selector, covered };
		});
		return { labels, header };
	}, SECTIONS);
}

for (const [width, height] of VIEWPORTS) {
	test(`labels sit on their own bands and clear the header at ${width}x${height}`, async ({
		page
	}) => {
		await settledHomepage(page, width, height);
		const { labels, header } = await inspectLayout(page);

		for (const { name, hits } of labels) {
			expect(hits, `${name} label at ${width}x${height}`).toEqual(Array(hits.length).fill(name));
		}
		for (const { selector, covered } of header) {
			expect(covered, `${selector} covered by a band at ${width}x${height}`).toBe(false);
		}
	});
}

test('Career stays on its wave when hovering preloads the page', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await settledHomepage(page, 1280, 720);
	const link = page.locator('.homepage-section-link.career');
	const preload = page.waitForResponse(/\/career\/__data\.json/);
	await link.hover();
	await preload;
	const careerHits = async () =>
		(await inspectLayout(page)).labels.find(({ name }) => name === 'career')?.hits;
	expect(await careerHits()).toEqual(Array(5).fill('career'));
	await page.locator('.homepage-section-link.studio').hover();
	expect(await careerHits()).toEqual(Array(5).fill('career'));
});

test('wave depth adapts to the canvas while the middle aspect ratios stay stable', async ({
	page
}) => {
	await settledHomepage(page, 1024, 1366);
	async function checkDepth(width: number, height: number, expected: number) {
		await page.setViewportSize({ width, height });
		await expect
			.poll(() =>
				page.locator('nav').evaluate((nav) => {
					const studio = nav.querySelector('.homepage-section.studio')!;
					return studio.getBoundingClientRect().height / nav.getBoundingClientRect().height;
				})
			)
			.toBeCloseTo(expected);
	}

	await checkDepth(1024, 1366, 0.68);
	await checkDepth(1440, 900, 1);
	await checkDepth(3440, 1440, 1.165);
	await checkDepth(5120, 1440, 1.17);
	await checkDepth(1920, 1080, 1);
});

test('resizing and enlarged text keep every section reachable on a short screen', async ({
	page
}) => {
	await settledHomepage(page, 1280, 720);
	await page.setViewportSize({ width: 320, height: 280 });
	await page.addStyleTag({ content: 'html { font-size: 200% }' });
	// Reduced motion still transitions lengths for 1ms. Tab after the new layout settles.
	await expect(page.locator('.homepage-section-link.about')).toHaveCSS('font-size', '36px');
	await page.evaluate(async () => {
		await Promise.all(document.getAnimations().map((animation) => animation.finished));
	});
	await page.keyboard.press('Tab');
	for (const name of SECTIONS) {
		await page.keyboard.press('Tab');
		const link = page.locator(`.homepage-section-link.${name}`);
		await expect(link).toBeFocused();
		await expect(link).toBeInViewport();
		await expect
			.poll(async () => {
				const { labels } = await inspectLayout(page);
				return labels.find((label) => label.name === name)?.hits;
			})
			.toEqual(Array(5).fill(name));
	}
	await expect(page.locator('main')).toHaveJSProperty('clientWidth', 320);
});

test('clicking where a label is drawn opens that section on a landscape phone', async ({
	page
}) => {
	await settledHomepage(page, 844, 390);
	const box = await page.locator('.homepage-section-link.about').boundingBox();
	await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
	await expect(page).toHaveURL(/\/about(\?|$)/);
});

test('right and middle clicks do not navigate; modified clicks open a new tab', async ({
	page,
	context
}) => {
	await settledHomepage(page, 1280, 720);
	const about = page.locator('.homepage-section-link.about');

	await about.click({ button: 'right' });
	await page.keyboard.press('Escape');
	await page.waitForTimeout(1500);
	await expect(page).toHaveURL(/\/$/);

	const [popup] = await Promise.all([
		context.waitForEvent('page'),
		about.click({ modifiers: ['ControlOrMeta'] })
	]);
	await expect(popup).toHaveURL(/\/about(\?|$)/);
	await page.waitForTimeout(1500);
	await expect(page).toHaveURL(/\/$/);
});

test('a plain click on a band away from its label navigates', async ({ page }) => {
	await settledHomepage(page, 1280, 720);
	const box = await page.locator('.homepage-section-link.news').boundingBox();
	await page.mouse.click(box!.x + box!.width + 150, box!.y + box!.height / 2);
	await expect(page).toHaveURL(/\/news(\?|$)/);
});

test('reduced motion shows the bands in place without springing', async ({ page }) => {
	await settledHomepage(page, 1280, 720);
	const transforms = await page
		.locator('.homepage-section')
		.evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
	for (const transform of transforms) {
		expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(transform);
	}
	await expect(page.locator('.site-title')).toHaveCSS('opacity', '1');
});

/** Contrast of a label's text against its (possibly translucent) pill over its band. */
function labelContrast(el: Element) {
	const toRgba = (color: string) => {
		const ctx = document.createElement('canvas').getContext('2d')!;
		ctx.fillStyle = color;
		ctx.fillRect(0, 0, 1, 1);
		const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
		return { r, g, b, a: a / 255 };
	};
	type Rgba = ReturnType<typeof toRgba>;
	const over = (fg: Rgba, bg: Rgba): Rgba => ({
		r: fg.r * fg.a + bg.r * (1 - fg.a),
		g: fg.g * fg.a + bg.g * (1 - fg.a),
		b: fg.b * fg.a + bg.b * (1 - fg.a),
		a: 1
	});
	const lum = ({ r, g, b }: Rgba) => {
		const f = (v: number) => {
			v /= 255;
			return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		};
		return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
	};
	const band = toRgba(getComputedStyle(el.parentElement!).backgroundColor);
	const pill = over(toRgba(getComputedStyle(el).backgroundColor), band);
	const text = over(toRgba(getComputedStyle(el).color), pill);
	const [hi = 0, lo = 0] = [lum(text), lum(pill)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

for (const colorScheme of ['light', 'dark'] as const) {
	test(`resting labels meet contrast on a phone in ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		const ratios = await page
			.locator('.homepage-section-link')
			.evaluateAll(
				(links, fn) => links.map((el) => new Function(`return (${fn})`)()(el) as number),
				labelContrast.toString()
			);
		for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
	});

	test(`keyboard focus keeps labels readable in ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
		await page.setViewportSize({ width: 1280, height: 720 });
		await page.goto('/');
		await expect(page.locator('nav')).toHaveCSS('opacity', '1');

		await page.keyboard.press('Tab');
		for (const name of SECTIONS) {
			await page.keyboard.press('Tab');
			const link = page.locator(`.homepage-section-link.${name}`);
			await expect(link).toBeFocused();
			await expect(link).not.toHaveCSS('outline-style', 'none');
			await page.waitForTimeout(250);
			const ratio = await link.evaluate(
				(el, fn) => new Function(`return (${fn})`)()(el) as number,
				labelContrast.toString()
			);
			expect(ratio, `${name} focused contrast`).toBeGreaterThanOrEqual(4.5);
		}
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(/\/news(\?|$)/);
	});
}

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('the title and every section link are visible', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('nav')).toHaveCSS('opacity', '1');
		await expect(page.locator('.site-title')).toBeVisible();
		for (const name of SECTIONS) {
			await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
		}
	});
});

test('homepage has one heading, a main landmark, and plain section links', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('main')).toHaveCount(1);
	await expect(page.getByRole('heading')).toHaveCount(1);
	for (const name of SECTIONS) {
		await expect(page.getByRole('link', { name, exact: true })).not.toHaveAttribute('title');
	}
});

test('fonts are served from this site', async ({ page }) => {
	const thirdParty: string[] = [];
	page.on('request', (request) => {
		if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) thirdParty.push(request.url());
	});
	await page.goto('/');
	await page.evaluate(() => document.fonts.ready);
	expect(thirdParty).toEqual([]);
	expect(await page.evaluate(() => document.fonts.check('300 16px Spectral'))).toBe(true);
});

for (const name of SECTIONS) {
	test(`the ${name} wave dips, fills the viewport and folds back home`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'dark' });
		await page.setViewportSize(
			name === 'about' || name === 'news'
				? { width: 390, height: 844 }
				: { width: 1280, height: 720 }
		);
		await page.goto('/');
		await expect(page.locator('nav')).toHaveCSS('pointer-events', 'auto');
		const band = page.locator('.homepage-section.' + name);
		const color = await band.evaluate((el) => {
			// Sample the outgoing page while it is still painted, even on a quick route swap.
			function sample() {
				if (!el.isConnected) return;
				const box = el.getBoundingClientRect();
				const style = getComputedStyle(el);
				if (el.parentElement!.inert && new DOMMatrix(style.transform).m42 > innerHeight * 0.05) {
					document.documentElement.dataset['dipped'] = 'yes';
				}
				if (
					box.top + box.height * 0.28 < 0 &&
					box.bottom >= innerHeight &&
					Number(style.opacity) > 0.99 &&
					style.filter === 'none' &&
					getComputedStyle(el.parentElement!).opacity === '1'
				) {
					document.documentElement.dataset['covered'] = style.backgroundColor;
				}
				requestAnimationFrame(sample);
			}
			sample();
			return getComputedStyle(el).backgroundColor;
		});
		await band.locator('a').press('Enter');
		await expect(page.locator('.app')).toHaveAttribute('data-theme', name);
		await expect(page.locator('html')).toHaveAttribute('data-dipped', 'yes');
		await expect(page.locator('html')).toHaveAttribute('data-covered', color);
		await expect(page.locator('.app')).toHaveCSS('background-color', color);
		await expect(page.locator('.app > #content')).toHaveCSS('opacity', '1');
		await page.evaluate((section) => {
			function sampleReturn() {
				const wave = document.querySelector('.homepage-section.' + section);
				if (!wave) {
					requestAnimationFrame(sampleReturn);
					return;
				}
				const box = wave.getBoundingClientRect();
				if (
					box.top + box.height * 0.28 < 0 &&
					box.bottom >= innerHeight &&
					getComputedStyle(wave.parentElement!).opacity === '1'
				) {
					document.documentElement.dataset['returnColor'] = getComputedStyle(wave).backgroundColor;
				}
			}
			requestAnimationFrame(sampleReturn);
		}, name);
		await page.goBack();
		await expect(page.locator('html')).toHaveAttribute('data-return-color', color);
		await expect(page.locator('nav')).not.toHaveAttribute('inert', '');
		await expect(band).toHaveCSS('transform', 'none');
		await expect(band.locator('a')).toHaveCSS('opacity', '1');
	});
}

test('native intro and hover preserve the elastic overshoot and recoil', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/');
	const wave = page.locator('.homepage-section.studio');
	await expect(page.locator('nav')).toHaveCSS('opacity', '1');
	const samples = await wave.evaluate((el) => {
		const intro = el.getAnimations()[0]!;
		intro.pause();
		const delay = intro.effect!.getTiming().delay ?? 0;
		el.dispatchEvent(new MouseEvent('mouseenter'));
		const lift = el.getAnimations().find((animation) => animation !== intro)!;
		lift.pause();
		return [300, 600].map((time) => {
			intro.currentTime = delay + time;
			lift.currentTime = time;
			const style = getComputedStyle(el);
			return [new DOMMatrix(style.transform).m22, parseFloat(style.translate.split(' ')[1]!)];
		});
	});
	expect(samples[0]![0]).toBeCloseTo(1.2475, 3);
	expect(samples[0]![1]).toBeCloseTo(-40.61, 1);
	expect(samples[1]![0]).toBeCloseTo(0.9125, 3);
	expect(samples[1]![1]).toBeCloseTo(-26.25, 1);
});

test('returning from Studio stretches each band in sequence', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.setViewportSize({ width: 1280, height: 720 });
	await page.goto('/studio');
	await expect(page.locator('.site-chrome--intro-spin')).toBeVisible();
	await page.getByRole('link', { name: 'Go home' }).click();
	await expect(page.locator('nav[aria-label=Sections]')).toHaveCSS('opacity', '1');
	const frames = await page
		.locator('.homepage-section')
		.first()
		.evaluate((el) => {
			const bands = Array.from(el.parentElement!.children);
			const arrivals = bands.map((band) => band.getAnimations()[0]!);
			return [620, 720, 820].map((time) => {
				for (const arrival of arrivals) {
					arrival.pause();
					arrival.currentTime = time;
				}
				return bands.map((band) => new DOMMatrix(getComputedStyle(band).transform).m22);
			});
		});
	// Peaks travel down the stack at 100 ms intervals. Studio starts full-screen
	// and rebounds from a shallower compression than its neighbors.
	expect(frames[0]![0]).toBeCloseTo(1.2475, 3);
	expect(frames[1]![1]).toBeCloseTo(1.1344, 3);
	expect(frames[2]![2]).toBeCloseTo(1.2475, 3);
	expect(frames[2]![0]).toBeLessThan(1);
});
