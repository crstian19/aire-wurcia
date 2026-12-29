/** The level shared by every lung scene on the page: chosen once, only ever lowered. */

import { isSoftwareRenderer, pickLevel, stepDown, type Level, type Signals } from '../lib/quality';

interface Hints extends Navigator {
	deviceMemory?: number;
	connection?: { saveData?: boolean };
}

const signals = (): Signals => {
	const nav = navigator as Hints;
	return {
		cores: nav.hardwareConcurrency,
		memory: nav.deviceMemory,
		phone: matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600,
		saveData: nav.connection?.saveData,
	};
};

export const savingData = () => pickLevel(signals()) === 'text';

const listeners: (() => void)[] = [];
let level: Level | undefined;

/** The first caller has a WebGL context at hand and says whether it runs on the CPU. */
export function currentLevel(software: boolean): Level {
	if (level === undefined) {
		const picked = pickLevel({ ...signals(), software });
		level = picked === 'text' ? 0 : picked;
	}
	return level;
}

/** Steps down after slow frames. False when there is nothing cheaper left to draw. */
export function lowerLevel(): boolean {
	if (level === undefined) return false;
	const next = stepDown(level);
	if (next === 'still') return false;
	level = next;
	for (const listener of listeners) listener();
	return true;
}

export const onLevelChange = (listener: () => void) => { listeners.push(listener); };

export const rendererName = (gl: WebGLRenderingContext) => {
	const name = String(gl.getParameter(gl.RENDERER));
	// Chromium hides the real name behind an extension; Firefox answers directly and warns about it.
	const real = name === 'WebKit WebGL' ? gl.getExtension('WEBGL_debug_renderer_info') : null;
	return real ? String(gl.getParameter(real.UNMASKED_RENDERER_WEBGL)) : name;
};

export const runsOnCpu = (gl: WebGLRenderingContext) => isSoftwareRenderer(rendererName(gl));
