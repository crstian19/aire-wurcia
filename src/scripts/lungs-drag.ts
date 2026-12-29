/** One drag, inertia and keyboard handler for every turnable lung scene. */

import { clampSpin, DRAG_SENS, dragOrbit, inertiaStep, turnKey, type Orbit } from '../lib/orbit';

export interface TurnOptions {
	orbit: Orbit;
	reducedMotion: () => boolean;
	/** Called whenever the orbit changed; the scene redraws if it can. */
	onChange: () => void;
	/** Called on the first real turn, to hide the hint. */
	onTurn?: () => void;
}

export function attachTurn(el: HTMLElement, { orbit, reducedMotion, onChange, onTurn }: TurnOptions): () => void {
	let active: { id: number; touch: boolean; x: number; y: number; t: number; vx: number; vy: number } | null = null;
	let spinning = 0;
	let inertia = false;
	let last = 0;
	let lastMove = 0;

	const stopInertia = () => {
		if (spinning) cancelAnimationFrame(spinning);
		spinning = 0;
		inertia = false;
	};
	const stopSpin = () => {
		orbit.vYaw = 0;
		orbit.vPitch = 0;
		stopInertia();
	};
	const spin = (now: number) => {
		spinning = 0;
		if (!inertia) return;
		if (reducedMotion()) {
			orbit.vYaw = 0;
			orbit.vPitch = 0;
			inertia = false;
			onChange();
			return;
		}
		const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
		last = now;
		const moving = inertiaStep(orbit, dt);
		onChange();
		if (moving) spinning = requestAnimationFrame(spin);
		else inertia = false;
	};

	const down = (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		stopSpin();
		active = { id: e.pointerId, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0 };
		lastMove = e.timeStamp;
		try { el.setPointerCapture(e.pointerId); } catch { /* no capture, drag still works */ }
		el.classList.add('dragging');
		if (document.activeElement !== el) el.focus({ preventScroll: true });
	};
	const move = (e: PointerEvent) => {
		if (!active || e.pointerId !== active.id) return;
		const dx = e.clientX - active.x, dy = e.clientY - active.y;
		if (dx === 0 && dy === 0) return;
		const dt = Math.max(0.001, (e.timeStamp - active.t) / 1000);
		active.x = e.clientX;
		active.y = e.clientY;
		active.t = e.timeStamp;
		const useDy = active.touch ? 0 : dy;
		dragOrbit(orbit, dx, useDy, active.touch);
		const svx = (dx * DRAG_SENS) / dt, svy = (useDy * DRAG_SENS) / dt;
		active.vx = active.vx * 0.6 + svx * 0.4;
		active.vy = active.vy * 0.6 + svy * 0.4;
		lastMove = e.timeStamp;
		onTurn?.();
		onChange();
	};
	const end = (e: PointerEvent, fling: boolean) => {
		if (!active || e.pointerId !== active.id) return;
		const { vx, vy, t } = active;
		active = null;
		el.classList.remove('dragging');
		try { el.releasePointerCapture(e.pointerId); } catch { /* already released */ }
		const stale = e.timeStamp - Math.max(lastMove, t) > 80;
		if (!fling || stale || reducedMotion()) {
			stopSpin();
			onChange();
			return;
		}
		orbit.vYaw = clampSpin(vx);
		orbit.vPitch = clampSpin(vy);
		if (orbit.vYaw === 0 && orbit.vPitch === 0) {
			onChange();
			return;
		}
		inertia = true;
		last = performance.now();
		spinning = requestAnimationFrame(spin);
	};

	const pointerDown = (e: PointerEvent) => down(e);
	const pointerMove = (e: PointerEvent) => move(e);
	const pointerUp = (e: PointerEvent) => end(e, true);
	const pointerCancel = (e: PointerEvent) => end(e, false);
	const key = (e: KeyboardEvent) => {
		if (!turnKey(orbit, e.key)) return;
		e.preventDefault();
		stopInertia();
		onTurn?.();
		onChange();
	};

	el.addEventListener('pointerdown', pointerDown);
	el.addEventListener('pointermove', pointerMove);
	el.addEventListener('pointerup', pointerUp);
	el.addEventListener('pointercancel', pointerCancel);
	el.addEventListener('keydown', key);

	return () => {
		stopInertia();
		el.removeEventListener('pointerdown', pointerDown);
		el.removeEventListener('pointermove', pointerMove);
		el.removeEventListener('pointerup', pointerUp);
		el.removeEventListener('pointercancel', pointerCancel);
		el.removeEventListener('keydown', key);
	};
}
