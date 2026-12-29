import { sampleAnatomy, shareGrains } from '../lib/dust';
import { createOrbit } from '../lib/orbit';
import { SETTINGS, startWatch, watchFrame } from '../lib/quality';
import { fitStage, NARROW } from '../lib/stage';
import { attachTurn } from './lungs-drag';
import { createLungsRenderer, drawFlat, FLIGHT, loadLungs, pixelRatio, readPalette, type GrainSet, type Palette } from './lungs-gl';
import { currentLevel, lowerLevel, onLevelChange, savingData } from './quality';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

interface Year { year: number; bad: number; span: string; days: { d: string; v: number | null }[] }

export async function mountLungs(root: HTMLElement) {
	const years: Year[] = JSON.parse(root.dataset['years'] ?? '[]');
	const picked = document.querySelector<HTMLElement>('[data-pick-year][aria-pressed=true]')?.dataset['pickYear'];
	let { days, bad: total, span } = years.find((y) => String(y.year) === picked) ?? years[0] ?? { days: [], bad: 0, span: '' };
	const limit = Number(root.dataset['limit']);
	const stage = root.querySelector<HTMLElement>('.stage');
	const canvas = root.querySelector<HTMLCanvasElement>('canvas');
	const turn = root.querySelector<HTMLElement>('.turn');
	const over = root.querySelector<HTMLElement>('.over');
	const note = root.querySelector<HTMLElement>('.note');
	const hint = root.querySelector<HTMLElement>('.hint');
	const count = root.querySelector<HTMLElement>('[data-count]');
	const spanText = root.querySelector<HTMLElement>('[data-span]');
	const month = root.querySelector<HTMLElement>('[data-month-name]');
	if (!stage || !canvas || !turn || !over || !note || !count || !month || !spanText) return;
	const yearOf = (e: Event) => years.find((y) => String(y.year) === (e as CustomEvent<{ year: string }>).detail.year);
	const monthName = (d: string | undefined) => new Date(`${d}T12:00Z`).toLocaleDateString('es', { month: 'long', timeZone: 'UTC' });

	// Words only: nothing is downloaded or drawn, and the figures still follow the year.
	const textOnly = () => {
		const show = () => {
			count.textContent = String(total);
			spanText.textContent = span;
			month.textContent = monthName(days.at(-1)?.d);
		};
		root.classList.add('nodata');
		document.addEventListener('yearchange', (e) => {
			const next = yearOf(e);
			if (!next) return;
			({ days, bad: total, span } = next);
			show();
		});
		show();
	};
	if (savingData()) return textOnly();
	const anatomy = await loadLungs(root.dataset['src'] ?? '/lungs.bin').catch(() => null);
	if (!anatomy) return textOnly();

	// Set by resample: the grains of the current level.
	let rest = anatomy, n = 0;
	let day = shareGrains([], 0), bad: boolean[] = [], passedShown = -1;
	const spread = () => {
		day = shareGrains(days.map((d) => d.v), n);
		bad = days.map((d) => (d.v ?? 0) > limit);
		passedShown = -1;
		spanText.textContent = span;
		canvas.setAttribute('aria-label', `Unos pulmones que se forman con el polvo de cada día ${span}. Lo más oscuro es de los ${total} días que pasaron de la guía de la OMS.`);
	};
	const grains: GrainSet = { rest, birth: new Float32Array(0), seed: new Float32Array(0) };

	let wake = () => {};
	const renderer = createLungsRenderer(canvas, () => wake());
	// Without WebGL the CPU draws every grain, like a software renderer.
	const software = renderer?.software ?? true;
	let settings = SETTINGS[currentLevel(software)];
	const resample = () => {
		settings = SETTINGS[currentLevel(software)];
		rest = sampleAnatomy(anatomy, Math.round((anatomy.length / 3) * settings.share));
		n = rest.length / 3;
		grains.rest = rest;
		grains.birth = new Float32Array(n * 4);
		grains.seed = Float32Array.from({ length: n }, (_, i) => (i * 0.61803398875) % 1);
		spread();
	};
	resample();
	const orbit = createOrbit();
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const quiet = () => still.matches || !renderer;
	root.classList.toggle('quiet', quiet());
	let w = 0, h = 0, dpr = 1, lungX = 0, lungY = 0, lungK = 1, now = -1, frame = 0, visible = false;
	// `stopped` is the last resort on a slow device: the finished lungs, drawn only when turned or resized.
	let stopped = false, dirty = true, last = 0, watch = startWatch();
	const colors: Palette = readPalette(stage);
	/** Every grain starts inside the dot of its day, then falls into its place in the lung. */
	const layout = () => {
		w = stage.clientWidth; h = stage.clientHeight; dpr = pixelRatio(settings.maxPixelRatio);
		canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
		const fit = fitStage({
			width: w, height: h,
			textBottom: over.offsetTop + over.offsetHeight,
			noteTop: note.offsetTop,
			textRight: Math.max(over.offsetLeft + over.offsetWidth, note.offsetLeft + note.offsetWidth),
		});
		({ lungX, lungY, lungK } = fit);
		const { calLeft: left, calTop: top } = fit;
		const cell = fit.calWidth / Math.ceil(days.length / 7);
		let state = 1; // fixed seed: a resize must not reshuffle the dots
		const noise = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
		const { birth, seed } = grains;
		for (let i = 0; i < n; i++) {
			const d = day[i] ?? 0, s = seed[i] ?? 0, a = noise() * Math.PI * 2, r = Math.sqrt(noise()) * cell * 0.4;
			birth[i * 4] = left + (Math.floor(d / 7) + 0.5) * cell + Math.cos(a) * r;
			birth[i * 4 + 1] = top + ((d % 7) + 0.5) * cell + Math.sin(a) * r;
			birth[i * 4 + 2] = ((d + s) / Math.max(1, days.length)) * (1 - FLIGHT);
			birth[i * 4 + 3] = bad[d] ? 1 : 0;
		}
		renderer?.setGrains(grains);
	};

	// Grains shrink with a small lung: at a fixed size it fills up and looks dirtier than it is.
	const dotSize = () => (w > NARROW ? 1.7 : 1.2) * settings.dot * clamp(lungK * 1.2, 0.6);
	const words = (p: number) => {
		const passed = Math.round(clamp(p / (1 - FLIGHT)) * days.length);
		if (passed === passedShown) return;
		passedShown = passed;
		count.textContent = String(bad.slice(0, passed).filter(Boolean).length);
		month.textContent = monthName(days[Math.max(0, passed - 1)]?.d);
	};
	const draw = (p: number, time: number) => {
		words(p);
		if (!renderer) {
			drawFlat(canvas, w, h, dpr, grains, [lungX, lungY], lungK, colors, 1, dotSize());
			return;
		}
		renderer.draw({
			width: w, height: h, dpr,
			center: [lungX, lungY], scale: lungK,
			p, time,
			// The scroll adds its own slow turn; drags and keys add the reader's offset on top.
			yaw: -0.55 + 0.75 * p + Math.sin(time * 0.35) * 0.05 + orbit.yaw,
			pitch: orbit.pitch,
			dot: dpr * dotSize(),
			fade: 1,
			palette: colors,
		});
	};

	const target = () => { const r = root.getBoundingClientRect(); return clamp((-r.top / Math.max(1, r.height - innerHeight) - 0.03) / 0.9); };
	/** Draws only while something moves; a frame with nothing new stops the loop. */
	const tick = (ms: number) => {
		frame = 0;
		if (!visible || document.hidden || quiet()) return;
		const to = stopped ? 1 : target();
		const sway = settings.sway && !stopped;
		const moving = now !== to;
		if (!dirty && !moving && !sway) { last = 0; return; }
		dirty = false;
		if (last && !stopped) {
			const result = watchFrame(watch, ms - last);
			watch = result.watch;
			if (result.slow) slower();
		}
		last = ms;
		now = now < 0 || stopped || Math.abs(to - now) < 0.0005 ? to : now + (to - now) * 0.12;
		draw(now, sway ? ms / 1000 : 0);
		frame ||= requestAnimationFrame(tick); // a level change above may have asked already
	};
	const start = () => {
		root.classList.toggle('quiet', quiet());
		dirty = true;
		if (quiet()) draw(1, 0);
		else if (visible && !document.hidden && !frame) {
			last = 0;
			frame = requestAnimationFrame(tick);
		}
	};
	const slower = () => {
		watch = startWatch();
		if (!lowerLevel()) stopped = true;
		dirty = true;
	};
	/** The scroll only matters while the scene follows it. */
	const follow = () => {
		if (visible && !frame && !stopped && !quiet() && target() !== now) frame = requestAnimationFrame(tick);
	};
	wake = start;
	if (renderer) {
		if (hint) hint.hidden = false;
		attachTurn(turn, { orbit, reducedMotion: () => still.matches, onChange: start, onTurn: () => { if (hint) hint.hidden = true; } });
	} else {
		turn.removeAttribute('tabindex');
		turn.removeAttribute('role');
		turn.removeAttribute('aria-label');
		root.classList.add('still');
	}

	document.addEventListener('yearchange', (e) => {
		const next = yearOf(e);
		if (!next) return;
		({ days, bad: total, span } = next);
		spread(); layout(); start();
	});
	onLevelChange(() => { resample(); layout(); start(); });
	layout(); start();
	// The text is measured, and the web fonts change its size.
	void document.fonts.ready.then(() => { layout(); start(); });
	new ResizeObserver(() => {
		if (stage.clientWidth === w && stage.clientHeight === h && pixelRatio(settings.maxPixelRatio) === dpr) return;
		layout(); start();
	}).observe(stage);
	new IntersectionObserver(([e]) => {
		visible = Boolean(e?.isIntersecting);
		if (!quiet()) start(); // the quiet picture stays on its canvas
	}).observe(root);
	addEventListener('scroll', follow, { passive: true });
	document.addEventListener('visibilitychange', () => {
		watch = startWatch();
		if (!document.hidden) start();
	});
	still.addEventListener('change', start);
}
