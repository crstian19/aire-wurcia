import { describe, expect, it } from 'vitest';
import data from '../src/data/air.json';
import { sampleAnatomy, shareGrains } from '../src/lib/dust';
import { isSoftwareRenderer, pickLevel, SETTINGS, startWatch, stepDown, WATCH, watchFrame, type Level, type Signals } from '../src/lib/quality';

const cases: [string, Signals, Level | 'text'][] = [
	['nothing known', {}, 2],
	['strong desktop', { cores: 16, memory: 8 }, 2],
	['Safari or Firefox desktop, no deviceMemory', { cores: 8 }, 2],
	['unknown values reported as zero', { cores: 0, memory: 0 }, 2],
	['four cores', { cores: 4 }, 1],
	['4 GB', { cores: 8, memory: 4 }, 1],
	['strong phone', { cores: 8, memory: 8, phone: true }, 1],
	['2 GB', { memory: 2, phone: true }, 0],
	['software renderer', { cores: 32, memory: 8, software: true }, 0],
	['Save-Data wins over everything', { cores: 32, saveData: true, software: true }, 'text'],
];

it.each(cases)('picks a level for: %s', (_, signals, level) => expect(pickLevel(signals)).toBe(level));

it('tells CPU renderers from GPUs', () => {
	for (const name of ['Google SwiftShader', 'llvmpipe (LLVM 19.1, 256 bits)', 'Microsoft Basic Render Driver']) expect(isSoftwareRenderer(name)).toBe(true);
	for (const name of ['Apple GPU', 'Adreno (TM) 610', 'Mali-G57', 'ANGLE (Intel, Mesa Intel UHD)', '']) expect(isSoftwareRenderer(name)).toBe(false);
});

it('steps down once at a time and ends still', () => {
	expect(stepDown(2)).toBe(1);
	expect(stepDown(1)).toBe(0);
	expect(stepDown(0)).toBe('still');
});

it('draws fewer grains, coarser pixels and no sway on lower levels', () => {
	expect(SETTINGS[0].share).toBeLessThan(SETTINGS[1].share);
	expect(SETTINGS[1].share).toBeLessThan(SETTINGS[2].share);
	expect(SETTINGS[0].dot).toBeGreaterThan(SETTINGS[1].dot);
	expect(SETTINGS[0].maxPixelRatio).toBeLessThanOrEqual(SETTINGS[1].maxPixelRatio);
	expect([SETTINGS[0].sway, SETTINGS[1].sway, SETTINGS[2].sway]).toEqual([false, false, true]);
});

describe('frame watch', () => {
	const slowAt = (times: number[]) => {
		let watch = startWatch();
		return times.flatMap((ms, i) => {
			const result = watchFrame(watch, ms);
			watch = result.watch;
			return result.slow ? [i] : [];
		});
	};
	const frames = (n: number, ms: number) => Array<number>(n).fill(ms);
	const full = WATCH.warmup + WATCH.window;

	it('fires once a whole window is slow, then starts a new one', () => {
		expect(slowAt(frames(full - 1, 80))).toEqual([]);
		expect(slowAt(frames(full + WATCH.window, 80))).toEqual([full - 1, full + WATCH.window - 1]);
	});
	it('accepts 60 and 30 frames per second', () => {
		expect(slowAt(frames(200, 16.7))).toEqual([]);
		expect(slowAt(frames(200, 33.4))).toEqual([]);
	});
	it('ignores the slow first frames', () => expect(slowAt([...frames(WATCH.warmup, 500), ...frames(100, 16)])).toEqual([]));
	it('ignores gaps from hidden tabs and stopped loops', () => expect(slowAt(frames(200, 60_000))).toEqual([]));
	it('ignores a few hitches among good frames', () => {
		expect(slowAt(Array.from({ length: 200 }, (_, i) => (i % 3 === 0 ? 300 : 16)))).toEqual([]);
	});
	it('never fires for any run of frames under the limit', () => {
		let state = 7;
		for (let run = 0; run < 200; run++) {
			const times = Array.from({ length: 80 }, () => {
				state = (state * 48271) % 2147483647;
				return (state / 2147483647) * WATCH.slow;
			});
			expect(slowAt(times)).toEqual([]);
		}
	});
});

describe('proportions at every level', () => {
	const total = 60_000;
	const rest = Int16Array.from({ length: total * 3 }, (_, i) => Math.floor(i / 3) % 30_000);
	const year = data.years.find((y) => y.year === data.annualYear)?.values ?? [];
	const sum = year.reduce<number>((a, v) => a + (v ?? 0), 0);

	it.each([0, 1, 2] as const)('level %i samples the whole lung and shares it by measurement', (level) => {
		const count = total * SETTINGS[level].share;
		const sample = sampleAnatomy(rest, count);
		expect(sample).toHaveLength(count * 3);
		// Spread from the windpipe to the tips, not a prefix of the sorted file.
		expect(sample[0]!).toBeLessThan(100);
		expect(sample.at(-1)!).toBeGreaterThan(29_900);
		const perDay = new Map<number, number>();
		for (const day of shareGrains(year, count)) perDay.set(day, (perDay.get(day) ?? 0) + 1);
		year.forEach((v, day) => expect(Math.abs((perDay.get(day) ?? 0) - ((v ?? 0) / sum) * count)).toBeLessThanOrEqual(1));
	});
});
