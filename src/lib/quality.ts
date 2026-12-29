/** Pure choices about how much the lung scenes may ask of a device. */

/** 0 is the cheapest drawing level. */
export type Level = 0 | 1 | 2;

export interface Settings {
	/** Share of the grains in the anatomy file that are drawn. */
	share: number;
	maxPixelRatio: number;
	/** Dot size factor: fewer grains need bigger dots to read as the same lungs. */
	dot: number;
	/** The slight idle turn and breathing, which keep the scroll scene rendering. */
	sway: boolean;
}

export const SETTINGS: Readonly<Record<Level, Settings>> = {
	0: { share: 0.25, maxPixelRatio: 1, dot: 1.65, sway: false },
	1: { share: 0.5, maxPixelRatio: 1.5, dot: 1.3, sway: false },
	2: { share: 1, maxPixelRatio: 2, dot: 1, sway: true },
};

/** What the browser tells us. A missing value is unknown, never a sign of weakness. */
export interface Signals {
	cores?: number | undefined;
	/** navigator.deviceMemory in GB; only Chromium has it. */
	memory?: number | undefined;
	/** Coarse pointer on a small viewport. */
	phone?: boolean | undefined;
	saveData?: boolean | undefined;
	/** WebGL runs on the CPU, or there is no WebGL at all. */
	software?: boolean | undefined;
}

/** 'text' means: do not even download the anatomy. */
export function pickLevel({ cores, memory, phone, saveData, software }: Signals): Level | 'text' {
	if (saveData) return 'text';
	const known = (v: number | undefined, max: number) => v !== undefined && v > 0 && v <= max;
	if (software || known(memory, 2)) return 0;
	if (phone || known(memory, 4) || known(cores, 4)) return 1;
	return 2;
}

export const isSoftwareRenderer = (name: string) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);

/** One step down. Below the last level the scene stays still; nothing ever goes back up. */
export const stepDown = (level: Level): Level | 'still' => (level === 0 ? 'still' : ((level - 1) as Level));

export const WATCH = {
	/** Frames ignored at the start: shaders, uploads and layout make them slow on any device. */
	warmup: 10,
	/** Frames judged together. */
	window: 30,
	/** A median frame above this, in milliseconds, is under 25 frames per second. */
	slow: 40,
	/** A longer gap is a hidden tab or a stopped loop, not a frame. */
	gap: 1000,
};

export interface Watch {
	skip: number;
	times: readonly number[];
}

export const startWatch = (): Watch => ({ skip: WATCH.warmup, times: [] });

/** Takes one frame time; `slow` is true when a whole window of frames was too slow. */
export function watchFrame({ skip, times }: Watch, ms: number): { watch: Watch; slow: boolean } {
	if (!(ms > 0 && ms < WATCH.gap)) return { watch: { skip, times }, slow: false };
	if (skip > 0) return { watch: { skip: skip - 1, times }, slow: false };
	const next = [...times, ms];
	if (next.length < WATCH.window) return { watch: { skip, times: next }, slow: false };
	const median = [...next].sort((a, b) => a - b)[Math.floor(next.length / 2)] ?? 0;
	return { watch: { skip: 0, times: [] }, slow: median > WATCH.slow };
}
