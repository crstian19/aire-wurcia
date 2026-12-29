import { shareGrains } from '../lib/dust';
import { createOrbit } from '../lib/orbit';
import { attachTurn } from './lungs-drag';
import { createLungsRenderer, drawFlat, FLIGHT, loadLungs, pixelRatio, readPalette, type GrainSet, type Palette } from './lungs-gl';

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
	const hint = root.querySelector<HTMLElement>('.hint');
	const count = root.querySelector<HTMLElement>('[data-count]');
	const spanText = root.querySelector<HTMLElement>('[data-span]');
	const month = root.querySelector<HTMLElement>('[data-month-name]');
	if (!stage || !canvas || !turn || !count || !month || !spanText) return;
	const rest = await loadLungs(root.dataset['src'] ?? '/lungs.bin');
	const n = Math.floor(rest.length / 3);
	let day = shareGrains([], n), bad: boolean[] = [];
	const spread = () => {
		day = shareGrains(days.map((d) => d.v), n);
		bad = days.map((d) => (d.v ?? 0) > limit);
		spanText.textContent = span;
		canvas.setAttribute('aria-label', `Unos pulmones que se forman con el polvo de cada día ${span}. Lo más oscuro es de los ${total} días que pasaron de la guía de la OMS.`);
	};
	spread();
	const birth = new Float32Array(n * 4), seed = new Float32Array(n);
	for (let i = 0; i < n; i++) seed[i] = (i * 0.61803398875) % 1;
	const grains: GrainSet = { rest, birth, seed };

	const renderer = createLungsRenderer(canvas);
	const orbit = createOrbit();
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const quiet = () => still.matches || !renderer;
	root.classList.toggle('quiet', quiet());
	let w = 0, h = 0, dpr = 1, lungX = 0, lungY = 0, lungK = 1, now = -1, frame = 0, visible = false;
	let colors: Palette = readPalette(stage);

	const theme = () => { colors = readPalette(stage); };
	/** Every grain starts inside the dot of its day, then falls into its place in the lung. */
	const layout = () => {
		w = stage.clientWidth; h = stage.clientHeight; dpr = pixelRatio();
		canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
		const wide = w > 720;
		const cx = wide ? w * 0.67 : w / 2;
		const k = wide ? Math.min((h * 0.74) / 290, (w * 0.62) / 270) : Math.min(w / 268, (h * 0.55) / 290);
		lungX = cx; lungY = h * 0.6; lungK = k;
		const cols = Math.ceil(days.length / 7), wideCal = wide ? Math.min(w * 0.6, 620) : w, cell = wideCal / cols;
		const left = cx - wideCal / 2, top = wide ? h * 0.05 : 150;
		let state = 1; // fixed seed: a resize must not reshuffle the dots
		const noise = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
		for (let i = 0; i < n; i++) {
			const d = day[i] ?? 0, s = seed[i] ?? 0, a = noise() * Math.PI * 2, r = Math.sqrt(noise()) * cell * 0.4;
			birth[i * 4] = left + (Math.floor(d / 7) + 0.5) * cell + Math.cos(a) * r;
			birth[i * 4 + 1] = top + ((d % 7) + 0.5) * cell + Math.sin(a) * r;
			birth[i * 4 + 2] = ((d + s) / Math.max(1, days.length)) * (1 - FLIGHT);
			birth[i * 4 + 3] = bad[d] ? 1 : 0;
		}
		renderer?.setGrains(grains);
	};

	const words = (p: number) => {
		const passed = Math.round(clamp(p / (1 - FLIGHT)) * days.length);
		count.textContent = String(bad.slice(0, passed).filter(Boolean).length);
		month.textContent = new Date(`${days[Math.max(0, passed - 1)]?.d}T12:00Z`).toLocaleDateString('es', { month: 'long', timeZone: 'UTC' });
	};
	const draw = (p: number, time: number) => {
		words(p);
		if (!renderer) {
			drawFlat(canvas, w, h, dpr, grains, [lungX, lungY], lungK, colors, 1);
			return;
		}
		renderer.draw({
			width: w, height: h, dpr,
			center: [lungX, lungY], scale: lungK,
			p, time,
			// The scroll adds its own slow turn; drags and keys add the reader's offset on top.
			yaw: -0.55 + 0.75 * p + Math.sin(time * 0.35) * 0.05 + orbit.yaw,
			pitch: orbit.pitch,
			dot: dpr * (w > 720 ? 1.7 : 1.2),
			fade: 1,
			palette: colors,
		});
	};

	const target = () => { const r = root.getBoundingClientRect(); return clamp((-r.top / Math.max(1, r.height - innerHeight) - 0.03) / 0.9); };
	const tick = (ms: number) => {
		if (!visible || quiet()) { frame = 0; return; }
		const to = target();
		now = now < 0 ? to : now + (to - now) * 0.12;
		draw(now, ms / 1000);
		frame = requestAnimationFrame(tick);
	};
	const start = () => {
		root.classList.toggle('quiet', quiet());
		if (quiet()) draw(1, 0);
		else if (visible && !frame) frame = requestAnimationFrame(tick);
	};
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
		const next = years.find((y) => String(y.year) === (e as CustomEvent<{ year: string }>).detail.year);
		if (!next) return;
		({ days, bad: total, span } = next);
		spread(); layout(); start();
	});
	theme(); layout(); start();
	new ResizeObserver(() => { layout(); start(); }).observe(stage);
	new IntersectionObserver(([e]) => { visible = Boolean(e?.isIntersecting); start(); }).observe(root);
	const repaint = () => { theme(); start(); };
	new MutationObserver(repaint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
	matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
	still.addEventListener('change', start);
}
