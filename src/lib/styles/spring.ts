// Sample the original elastic.out curve at 120 Hz over two seconds. The browser
// interpolates between samples, so no JavaScript runs on the animation frames.
const samples = Array.from({ length: 241 }, (_, i) => {
	const t = i / 240;
	return i === 240 ? 1 : +(1 - 2 ** (-10 * t) * Math.cos((2 * Math.PI * t) / 0.3)).toFixed(6);
});

export const spring =
	typeof CSS !== 'undefined' && CSS.supports('animation-timing-function', 'linear(0, 1)')
		? `linear(${samples.join(',')})`
		: 'cubic-bezier(0.2, 1.5, 0.4, 1)';
