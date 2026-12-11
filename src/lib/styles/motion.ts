/**
 * Tempo Immaterial motion language. Times are milliseconds.
 *
 * Give painted objects weight. Compress them, release them quickly, then leave
 * time for recoil. Stagger neighbors in reading order so the peak travels.
 * Keep text readable and use tokens/motion.css for quiet fades and controls.
 *
 * These recipes are arguments for the native Web Animations API. The caller
 * owns visibility, focus, cancellation and the reduced-motion preference.
 * Render the resting pose in CSS so content works without JS.
 *
 * @example
 * if (!$prefersReducedMotion) item.animate(...illustrationEntrance(index));
 */
import { spring } from './spring.ts';

type Motion = [frames: Keyframe[], timing: KeyframeAnimationOptions];
const settle = { duration: 2000, easing: spring } as const;

/** Start small drawings when they enter view. Stagger the art, never the prose. */
export function illustrationEntrance(index: number): Motion {
	return [
		[
			{ transform: 'translateY(48px) scale(0.8)', opacity: 0 },
			{ transform: 'none', opacity: 1 }
		],
		{ easing: spring, duration: 1200, delay: index * 90, fill: 'backwards' }
	];
}

/** Read the current translation before cancelling a hover or keyboard lift.
 * Keeping translate separate from transform lets the surface stretch under it. */
export function springLift(current: string, target: string): Motion {
	return [
		[{ translate: current }, { translate: target }],
		{ ...settle, fill: target === 'none' ? 'none' : 'forwards' }
	];
}

/** Let the wordmark lead a cold load. Returning visitors already see the section color. */
export const waveTiming = { intro: 1000, return: 320, stagger: 100, label: 250 } as const;

/** Each wave gets a full two seconds to settle, even when it joins late.
 * The returning section starts opaque and full-screen. Compress it less than
 * its neighbors so the page keeps its identity as it folds back into the stack. */
export function waveArrival(start: number, fullScreen?: string): Motion {
	if (fullScreen) {
		const duration = start + settle.duration;
		return [
			[
				{ transform: fullScreen, easing: 'cubic-bezier(0.52, 0, 0.45, 1)' },
				{ transform: 'translateY(0px) scaleY(0.62)', offset: start / duration, easing: spring },
				{ transform: 'translateY(0px) scaleY(1)' }
			],
			{ duration }
		];
	}
	return [
		[
			{ transform: 'scaleY(0.3)', opacity: 0 },
			{ transform: 'scaleY(1)', opacity: 1 }
		],
		{ ...settle, delay: start, fill: 'backwards' }
	];
}

/** Sink together while the logo rolls away. Spend just over half the beat
 * on anticipation, then accelerate the selected color into the next page. */
export const waveDip = 'translateY(10vh)';
export function waveDeparture(
	{ transform, opacity }: Pick<CSSStyleDeclaration, 'transform' | 'opacity'>,
	end: string
): Motion {
	return [
		[
			{ transform, opacity, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
			{ transform: waveDip, opacity: 1, offset: 0.54, easing: 'cubic-bezier(0.68, 0, 0.66, 0.95)' },
			{ transform: end, opacity: 1 }
		],
		{ duration: 940, fill: 'forwards' }
	];
}
