import { badGrains, GRAIN_SEED, grainsShown, pickGrains, sampleAnatomy } from '../lib/dust';
import { createOrbit } from '../lib/orbit';
import { SETTINGS } from '../lib/quality';
import { attachTurn } from './lungs-drag';
import { createLungsRenderer, drawFlat, loadLungs, pixelRatio, readPalette, type GrainSet, type LungsRenderer, type Palette } from './lungs-gl';
import { currentLevel, onLevelChange, savingData } from './quality';

/** Finished lungs keep the slight turn of the end of the scroll scene. */
const BASE_YAW = 0.2;
const FADE_MS = 600;

interface Side {
	turn: HTMLElement;
	canvas: HTMLCanvasElement;
	name: HTMLElement;
	city: string;
	renderer: LungsRenderer | null;
	grains: GrainSet | null;
	w: number;
	h: number;
	dpr: number;
	cx: number;
	cy: number;
	scale: number;
	dot: number;
	fade: number;
}

export function mountCityLungs(root: HTMLElement) {
	// Without the anatomy there is nothing to show: the figures are in the calendars below.
	if (savingData()) return root.classList.add('nodata');
	const calendars = JSON.parse(root.dataset['days'] ?? '{}') as Record<string, (number | null)[]>;
	const home = root.dataset['home'] ?? '';
	const peer = root.dataset['peer'] ?? '';
	const year = Number(root.dataset['year']);
	const limit = Number(root.dataset['limit']);
	const src = root.dataset['src'] ?? '/lungs.bin';
	const homeValues = calendars[home] ?? [];
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const orbit = createOrbit();
	const colors: Palette = readPalette(root);

	const sides: Side[] = [];
	for (const role of ['home', 'peer'] as const) {
		const figure = root.querySelector<HTMLElement>(`[data-side="${role}"]`);
		const turn = figure?.querySelector<HTMLElement>('.turn');
		const canvas = figure?.querySelector<HTMLCanvasElement>('canvas');
		const name = figure?.querySelector<HTMLElement>('[data-name]');
		if (!figure || !turn || !canvas || !name) continue;
		sides.push({
			turn, canvas, name,
			city: role === 'home' ? home : peer,
			renderer: null,
			grains: null,
			w: 0, h: 0, dpr: 1, cx: 0.5, cy: 0.5, scale: 1, dot: 1, fade: 1,
		});
	}
	const homeSide = sides[0], peerSide = sides[1];
	if (!homeSide || !peerSide) return;

	const overDays = (values: (number | null)[]) => values.filter((v) => (v ?? 0) > limit).length;
	const imageLabel = (city: string, days: number) => `Pulmones de ${city} en ${year}: ${days} días por encima de ${limit} µg/m³.`;
	const groupLabel = (city: string) => `Pulmones de ${city} en ${year}. Usa las flechas para girarlos; también puedes arrastrar.`;
	const setText = (side: Side, city: string, days: number) => {
		side.name.textContent = city;
		side.canvas.setAttribute('aria-label', imageLabel(city, days));
		if (side.turn.hasAttribute('tabindex')) side.turn.setAttribute('aria-label', groupLabel(city));
	};

	let anatomy: Int16Array | null = null;
	let rest: Int16Array | null = null;
	let settings = SETTINGS[2];
	let software = true;
	let seedAll: Float32Array | null = null;
	let loaded = false, visible = false, frame = 0;
	let shownCity = peer, targetCity = peer;
	let anim: { t0: number; from: number } | null = null;

	const buildGrains = (base: Int16Array, seeds: Float32Array, bad: Uint8Array, indices: Uint32Array | null): GrainSet => {
		const total = indices ? indices.length : bad.length;
		const r = new Int16Array(total * 3);
		const birth = new Float32Array(total * 4);
		const seed = new Float32Array(total);
		for (let k = 0; k < total; k++) {
			const i = indices ? (indices[k] ?? k) : k;
			r[k * 3] = base[i * 3] ?? 0;
			r[k * 3 + 1] = base[i * 3 + 1] ?? 0;
			r[k * 3 + 2] = base[i * 3 + 2] ?? 0;
			birth[k * 4 + 3] = bad[i] ?? 0;
			seed[k] = seeds[i] ?? 0;
		}
		return { rest: r, birth, seed };
	};

	const applyGrains = (side: Side, city: string, all: boolean) => {
		if (!rest || !seedAll) return;
		const values = calendars[city] ?? [];
		const n = seedAll.length;
		const bad = badGrains(values, n, limit);
		const indices = all ? null : pickGrains(n, grainsShown(n, homeValues, values), GRAIN_SEED);
		const grains = buildGrains(rest, seedAll, bad, indices);
		side.grains = grains;
		side.renderer?.setGrains(grains);
		side.city = city;
		setText(side, city, overDays(values));
	};
	const showPeer = (city: string, fade: number) => {
		shownCity = city;
		applyGrains(peerSide, city, false);
		peerSide.fade = fade;
	};

	const layoutFor = (side: Side) => {
		const w = Math.max(1, side.turn.clientWidth);
		const h = Math.max(1, side.turn.clientHeight);
		const dpr = pixelRatio(settings.maxPixelRatio);
		// A new canvas size clears it, so leave an unchanged one alone.
		if (w === side.w && h === side.h && dpr === side.dpr) return false;
		side.w = w; side.h = h; side.dpr = dpr;
		side.canvas.width = Math.round(w * dpr);
		side.canvas.height = Math.round(h * dpr);
		side.cx = w / 2; side.cy = h / 2;
		side.scale = Math.min(w / 340, h / 360);
		// Grains shrink with the lung: at a fixed size a small lung fills up and looks dirtier than it is.
		side.dot = dpr * Math.max(0.6, Math.min(1.7, side.scale * 1.2)) * settings.dot;
		return true;
	};
	const paint = (only?: Side) => {
		if (!loaded || !visible) return;
		for (const side of only ? [only] : sides) {
			if (!side.grains) continue;
			if (side.renderer) {
				side.renderer.draw({
					width: side.w, height: side.h, dpr: side.dpr,
					center: [side.cx, side.cy], scale: side.scale,
					p: 1, time: 0,
					yaw: BASE_YAW + orbit.yaw, pitch: orbit.pitch,
					dot: side.dot, fade: side.fade, palette: colors,
				});
			} else {
				drawFlat(side.canvas, side.w, side.h, side.dpr, side.grains, [side.cx, side.cy], side.scale, colors, side.fade, side.dot / side.dpr);
			}
		}
	};
	const layoutAll = () => {
		if (sides.map(layoutFor).includes(true)) paint();
	};

	const ease = (t: number) => t * t * (3 - 2 * t);
	const stopAnim = () => {
		if (frame) cancelAnimationFrame(frame);
		frame = 0;
		anim = null;
	};
	const stepAnim = (now: number) => {
		frame = 0;
		if (!anim) return;
		const p = Math.max(0, Math.min(1, (now - anim.t0) / FADE_MS));
		if (p < 0.5) {
			peerSide.fade = anim.from * (1 - ease(p / 0.5));
		} else {
			if (shownCity !== targetCity) showPeer(targetCity, 0);
			peerSide.fade = Math.max(0, ease((p - 0.5) / 0.5));
		}
		paint(peerSide);
		if (p < 1) frame = requestAnimationFrame(stepAnim);
		else {
			anim = null;
			peerSide.fade = 1;
			paint(peerSide);
		}
	};
	const startAnim = (now: number) => {
		anim = { t0: now, from: peerSide.fade };
		if (!frame) frame = requestAnimationFrame(stepAnim);
	};

	const onCity = (e: Event) => {
		const city = (e as CustomEvent<{ city?: unknown }>).detail?.city;
		if (typeof city !== 'string' || !Object.prototype.hasOwnProperty.call(calendars, city) || !Array.isArray(calendars[city])) return;
		if (city === targetCity) return;
		targetCity = city;
		if (!loaded) {
			setText(peerSide, city, overDays(calendars[city] ?? []));
			return;
		}
		if (still.matches) {
			stopAnim();
			showPeer(city, 1);
			paint(peerSide);
			return;
		}
		const now = performance.now();
		if (anim) {
			if ((now - anim.t0) / FADE_MS >= 0.5) startAnim(now);
		} else startAnim(now);
	};

	/** The grains of the current level, for both cities. */
	const resample = () => {
		if (!anatomy) return;
		settings = SETTINGS[currentLevel(software)];
		rest = sampleAnatomy(anatomy, Math.round((anatomy.length / 3) * settings.share));
		seedAll = Float32Array.from({ length: rest.length / 3 }, (_, i) => (i * 0.61803398875) % 1);
		applyGrains(homeSide, homeSide.city, true);
		applyGrains(peerSide, shownCity, false);
		for (const side of sides) side.w = 0; // the dot size and pixel ratio changed too
		layoutAll();
	};

	const begin = async () => {
		anatomy = await loadLungs(src);
		for (const side of sides) side.renderer = createLungsRenderer(side.canvas, () => paint(side));
		// Without WebGL the CPU draws every grain, like a software renderer.
		software = homeSide.renderer?.software ?? true;
		if (sides.every((side) => side.renderer !== null)) {
			for (const side of sides) attachTurn(side.turn, { orbit, reducedMotion: () => still.matches, onChange: () => paint() });
		} else {
			root.classList.add('still');
			for (const side of sides) {
				side.turn.removeAttribute('tabindex');
				side.turn.removeAttribute('role');
				side.turn.removeAttribute('aria-label');
			}
		}
		loaded = true;
		shownCity = targetCity;
		resample();
		onLevelChange(resample);
	};

	document.addEventListener('citychange', onCity);
	new ResizeObserver(layoutAll).observe(root);
	window.addEventListener('resize', layoutAll);
	new IntersectionObserver(([e]) => {
		visible = Boolean(e?.isIntersecting);
		if (visible) paint();
	}).observe(root);
	new IntersectionObserver(([e], io) => {
		if (!e?.isIntersecting) return;
		io.disconnect();
		void begin().catch(() => { root.classList.add('nodata'); });
	}, { rootMargin: '120% 0px' }).observe(root);

	still.addEventListener('change', () => {
		if (still.matches) {
			stopAnim();
			if (loaded && shownCity !== targetCity) showPeer(targetCity, 1);
			peerSide.fade = 1;
		}
		paint();
	});
}
