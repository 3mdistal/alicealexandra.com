import { describe, expect, it } from 'vitest';
import {
	illustrationEntrance,
	springLift,
	waveArrival,
	waveDeparture,
	waveTiming
} from './motion.ts';
import { spring } from './spring.ts';

describe('Tempo Immaterial motion', () => {
	it('leaves the whole spring after compression for both the first and last wave', () => {
		for (const index of [0, 4]) {
			const start = waveTiming.return + index * waveTiming.stagger;
			const [, neighbor] = waveArrival(start);
			const [frames, returning] = waveArrival(start, 'scaleY(2)');
			const release = Number(frames[1]!.offset) * Number(returning.duration);
			expect(release).toBeCloseTo(neighbor.delay!);
			expect(Number(returning.duration) - release).toBeCloseTo(2000);
			expect(frames[1]!.easing).toBe(spring);
			expect(neighbor.easing).toBe(spring);
		}
	});

	it('takes over a moving wave without snapping and holds the destination color', () => {
		const pose = { transform: 'scaleY(1.12)', opacity: '0.8' };
		const [frames, timing] = waveDeparture(pose, 'scaleY(2)');
		expect(frames[0]).toMatchObject(pose);
		expect(frames[1]).toMatchObject({ transform: 'translateY(10vh)', offset: 0.54 });
		expect(frames.at(-1)).toMatchObject({ transform: 'scaleY(2)', opacity: 1 });
		expect(timing.fill).toBe('forwards');
	});

	it('lets hover and illustration entrances share the spring without competing for transform', () => {
		const [lift, hover] = springLift('0px -7px', '0px -30px');
		const [drawing, entrance] = illustrationEntrance(2);
		expect(lift[0]).toEqual({ translate: '0px -7px' });
		expect(hover.easing).toBe(entrance.easing);
		expect(entrance.delay).toBe(180);
		expect(drawing.at(-1)).toEqual({ transform: 'none', opacity: 1 });
	});
});
