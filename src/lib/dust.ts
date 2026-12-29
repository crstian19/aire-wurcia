/** Gives each of `total` grains the day it falls on. A day gets grains in proportion to what was measured; days are in order. */
export function shareGrains(values: (number | null)[], total: number): Uint16Array {
	const sum = values.reduce<number>((a, v) => a + (v ?? 0), 0);
	const out = new Uint16Array(sum > 0 ? total : 0);
	let run = 0, at = 0;
	values.forEach((v, day) => {
		run += v ?? 0;
		const end = sum > 0 ? Math.round((run / sum) * total) : 0;
		out.fill(day, at, end);
		at = end;
	});
	return out;
}

/** Mean of the days that have a measurement; days without one are left out. */
export function measuredMean(values: (number | null)[]): number | null {
	let sum = 0, days = 0;
	for (const v of values) {
		if (v !== null && Number.isFinite(v)) {
			sum += v;
			days++;
		}
	}
	return days ? sum / days : null;
}

/**
 * Share of the home city's grains that another city shows: its yearly mean over the home mean.
 * Zero when either city has nothing measured; clamped to 1 when it had more dust than home.
 */
export function grainShare(home: (number | null)[], other: (number | null)[]): number {
	const base = measuredMean(home), value = measuredMean(other);
	if (base === null || value === null || base <= 0 || value <= 0) return 0;
	return Math.min(1, value / base);
}

/** How many of `total` grains a city shows, rounded to whole grains. */
export function grainsShown(total: number, home: (number | null)[], other: (number | null)[]): number {
	return Math.max(0, Math.min(total, Math.round(total * grainShare(home, other))));
}

/** Fixed seed so a city always hides the same grains. */
export const GRAIN_SEED = 0x5eed2025;

/**
 * Deterministic uniform sample of `count` positions among `total`, sorted and spread over
 * the whole array. Never cuts a prefix: the anatomy file is sorted from windpipe to tips.
 */
export function pickGrains(total: number, count: number, seed = GRAIN_SEED): Uint32Array {
	const keep = Math.max(0, Math.min(total, Math.round(count)));
	const pool = new Uint32Array(Math.max(0, Math.floor(total)));
	for (let i = 0; i < pool.length; i++) pool[i] = i;
	let state = seed >>> 0;
	for (let i = 0; i < keep; i++) {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		const j = i + Math.floor(((state >>> 8) / 0x1000000) * (pool.length - i));
		const picked = pool[i] ?? i;
		pool[i] = pool[j] ?? j;
		pool[j] = picked;
	}
	return pool.slice(0, keep).sort();
}

/** The anatomy with only `count` grains: a uniform sample that keeps the order from windpipe to tips. */
export function sampleAnatomy(rest: Int16Array, count: number): Int16Array {
	const total = Math.floor(rest.length / 3);
	if (count >= total) return rest;
	const picks = pickGrains(total, count);
	const out = new Int16Array(picks.length * 3);
	picks.forEach((i, k) => out.set(rest.subarray(i * 3, i * 3 + 3), k * 3));
	return out;
}

/** Marks each grain 1 when the day it falls on went over `limit`, with the same day share as the scene. */
export function badGrains(values: (number | null)[], total: number, limit: number): Uint8Array {
	const days = shareGrains(values, total);
	const out = new Uint8Array(total);
	for (let i = 0; i < total; i++) {
		const day = days[i];
		out[i] = day !== undefined && (values[day] ?? 0) > limit ? 1 : 0;
	}
	return out;
}
