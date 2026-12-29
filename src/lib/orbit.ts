/** Pure state of the reader's turn of the lungs: yaw and pitch, with release inertia. */

/** How far up or down the lungs can tilt, in radians. */
export const PITCH_LIMIT = 0.6;
/** Radians turned by one arrow key press. */
export const TURN_STEP = 0.22;
/** Radians per CSS pixel of drag. */
export const DRAG_SENS = 0.008;
/** Fastest spin a release can keep, in radians per second. */
export const MAX_SPIN = 5;
/** Below this angular speed the inertia stops, in radians per second. */
export const REST_SPIN = 0.02;
/** Exponential decay rate of the inertia, per second. */
export const SPIN_DAMPING = 4.5;

export interface Orbit {
	/** User yaw offset in radians; unbounded, a full turn is 2 * PI. */
	yaw: number;
	/** User pitch offset in radians, within +-PITCH_LIMIT. */
	pitch: number;
	/** Angular speed in radians per second, kept after the pointer lets go. */
	vYaw: number;
	vPitch: number;
}

export const createOrbit = (): Orbit => ({ yaw: 0, pitch: 0, vYaw: 0, vPitch: 0 });

export const clampPitch = (v: number) => Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, v));

export const clampSpin = (v: number) => Math.max(-MAX_SPIN, Math.min(MAX_SPIN, v));

/** Turns the lungs by a drag of `dx`, `dy` pixels. Touch drags only turn horizontally. */
export function dragOrbit(orbit: Orbit, dx: number, dy: number, horizontalOnly = false): void {
	orbit.yaw += dx * DRAG_SENS;
	if (!horizontalOnly) orbit.pitch = clampPitch(orbit.pitch + dy * DRAG_SENS);
}

/** One frame of release inertia. Returns false when the spin has come to rest. */
export function inertiaStep(orbit: Orbit, dt: number, damping = SPIN_DAMPING, rest = REST_SPIN): boolean {
	if (!(dt > 0)) return orbit.vYaw !== 0 || orbit.vPitch !== 0;
	orbit.yaw += orbit.vYaw * dt;
	orbit.pitch = clampPitch(orbit.pitch + orbit.vPitch * dt);
	const decay = Math.exp(-damping * dt);
	orbit.vYaw *= decay;
	orbit.vPitch *= decay;
	if (Math.abs(orbit.vYaw) < rest && Math.abs(orbit.vPitch) < rest) {
		orbit.vYaw = 0;
		orbit.vPitch = 0;
		return false;
	}
	return true;
}

/** Arrow keys turn the lungs. Returns false for every other key. */
export function turnKey(orbit: Orbit, key: string): boolean {
	if (key === 'ArrowLeft') orbit.yaw -= TURN_STEP;
	else if (key === 'ArrowRight') orbit.yaw += TURN_STEP;
	else if (key === 'ArrowUp') orbit.pitch = clampPitch(orbit.pitch + TURN_STEP);
	else if (key === 'ArrowDown') orbit.pitch = clampPitch(orbit.pitch - TURN_STEP);
	else return false;
	orbit.vYaw = 0;
	orbit.vPitch = 0;
	return true;
}
