import { expect, it } from 'vitest';
import { createOrbit, DRAG_SENS, dragOrbit, inertiaStep, MAX_SPIN, clampSpin, PITCH_LIMIT, TURN_STEP, turnKey } from '../src/lib/orbit';

it('starts centred and still', () => {
	expect(createOrbit()).toEqual({ yaw: 0, pitch: 0, vYaw: 0, vPitch: 0 });
});
it('turns yaw by the drag and clamps pitch to the limit', () => {
	const o = createOrbit();
	dragOrbit(o, 100, 0);
	expect(o.yaw).toBeCloseTo(100 * DRAG_SENS);
	dragOrbit(o, 0, 50);
	expect(o.pitch).toBeCloseTo(50 * DRAG_SENS);
	dragOrbit(o, 0, 10_000);
	expect(o.pitch).toBe(PITCH_LIMIT);
	dragOrbit(o, 0, -10_000);
	expect(o.pitch).toBe(-PITCH_LIMIT);
});
it('lets yaw turn a full circle and further', () => {
	const o = createOrbit();
	dragOrbit(o, Math.ceil((Math.PI * 2) / DRAG_SENS), 0);
	expect(o.yaw).toBeGreaterThanOrEqual(Math.PI * 2);
	dragOrbit(o, -Math.ceil((Math.PI * 4) / DRAG_SENS), 0);
	expect(o.yaw).toBeLessThan(-Math.PI);
});
it('touch drags only turn horizontally', () => {
	const o = createOrbit();
	dragOrbit(o, 40, 90, true);
	expect(o.yaw).toBeCloseTo(40 * DRAG_SENS);
	expect(o.pitch).toBe(0);
});
it('fades inertia out to a complete stop, keeping the turn', () => {
	const o = createOrbit();
	o.vYaw = clampSpin(4);
	o.vPitch = clampSpin(2);
	expect(Math.abs(o.vYaw)).toBeLessThanOrEqual(MAX_SPIN);
	let frames = 0;
	while (inertiaStep(o, 1 / 60) && frames < 10_000) frames++;
	expect(frames).toBeGreaterThan(0);
	expect(frames).toBeLessThan(1_000);
	expect(o.vYaw).toBe(0);
	expect(o.vPitch).toBe(0);
	expect(o.yaw).toBeGreaterThan(0);
	const yaw = o.yaw, pitch = o.pitch;
	expect(inertiaStep(o, 1 / 60)).toBe(false);
	expect(o.yaw).toBe(yaw);
	expect(o.pitch).toBe(pitch);
});
it('inertia never pushes pitch past the limit', () => {
	const o = createOrbit();
	o.vPitch = MAX_SPIN;
	for (let i = 0; i < 20; i++) inertiaStep(o, 1 / 60);
	expect(o.pitch).toBe(PITCH_LIMIT);
});
it('arrow keys turn yaw and pitch, and nothing else does', () => {
	const o = createOrbit();
	expect(turnKey(o, 'ArrowRight')).toBe(true);
	expect(o.yaw).toBeCloseTo(TURN_STEP);
	expect(turnKey(o, 'ArrowLeft')).toBe(true);
	expect(o.yaw).toBeCloseTo(0);
	expect(turnKey(o, 'ArrowUp')).toBe(true);
	expect(o.pitch).toBeCloseTo(TURN_STEP);
	expect(turnKey(o, 'ArrowDown')).toBe(true);
	expect(o.pitch).toBeCloseTo(0);
	for (const key of ['Enter', ' ', 'a', 'Tab', 'Escape', 'ArrowUpLeft']) expect(turnKey(o, key)).toBe(false);
	expect(o).toMatchObject({ yaw: 0, pitch: 0 });
});
it('holds pitch at the limit on repeated arrow presses', () => {
	const o = createOrbit();
	for (let i = 0; i < 10; i++) turnKey(o, 'ArrowUp');
	expect(o.pitch).toBe(PITCH_LIMIT);
	for (let i = 0; i < 20; i++) turnKey(o, 'ArrowDown');
	expect(o.pitch).toBe(-PITCH_LIMIT);
});
it('a key stops any inertia in flight', () => {
	const o = createOrbit();
	o.vYaw = 2;
	o.vPitch = 1;
	turnKey(o, 'ArrowRight');
	expect(o.vYaw).toBe(0);
	expect(o.vPitch).toBe(0);
});
