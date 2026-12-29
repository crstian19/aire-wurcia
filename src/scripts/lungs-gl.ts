/** Shared WebGL scene for the scroll lungs and the two-city lungs: one shader, one loader, one renderer. */

import { runsOnCpu } from './quality';

/** Share of the scroll a grain needs to go from its day in the calendar to its place in the lung. */
export const FLIGHT = 0.15;

const VERT = `precision highp float;
attribute vec3 rest;attribute vec4 birth;attribute float seed;
uniform vec2 size;uniform vec3 lung;uniform float p,t,yaw,pitch,dot_,fade;uniform vec3 ink,clean,fire;
varying vec4 tint;
float w(float x){return sin(x)+.5*sin(x*2.3+1.7);}
vec3 put(vec3 q){
 float cy=cos(yaw),sy=sin(yaw);
 vec3 r=vec3(q.x*cy-q.y*sy,q.x*sy+q.y*cy,q.z);
 float cp=cos(pitch),sp=sin(pitch);
 r=vec3(r.x,r.y*cp-r.z*sp,r.y*sp+r.z*cp);
 float k=1.+r.y*-.0011;
 return vec3(lung.xy+vec2(r.x,-r.z)*lung.z*k,r.y);
}
void main(){
 float f=clamp((p-birth.z)/${FLIGHT.toFixed(2)}+.0,0.,1.);
 float breath=1.+.014*sin(t*1.1)*smoothstep(-.9,.4,-rest.z);
 vec3 end=put(rest*150.*vec3(breath,breath,1.));
 vec2 top=put(vec3(rest.x*18.,0.,146.)).xy,fork=put(vec3(rest.x*22.,0.,42.)).xy;
 float a=smoothstep(0.,.42,f),b=smoothstep(.34,.66,f),c=smoothstep(.52,1.,f);
 vec2 at=mix(mix(mix(birth.xy,top,a),fork,b),end.xy,c);
 float fly=sin(3.14159*f);
 at+=vec2(w(seed*61.+t*.9+f*7.),w(seed*97.-t*.7+f*6.))*fly*mix(26.,5.,b)*min(lung.z,1.);
 gl_Position=vec4(at/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 float near=clamp(.5-end.z/170.,0.,1.);
 gl_PointSize=dot_*(.75+.5*seed+c*(.3+.75*near+1.1*step(.93,seed)*birth.w));
 vec3 col=mix(clean,mix(fire,ink,smoothstep(.8,1.,f)),birth.w);
 float al=mix(.42,.8,birth.w)*mix(1.,.5+.5*near,c);
 tint=vec4(col*al,al)*fade;
}`;
const FRAG = 'precision mediump float;varying vec4 tint;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=tint*smoothstep(.5,.3,length(d));}';

export type Rgb = readonly [number, number, number];
export interface Palette { ink: Rgb; clean: Rgb; fire: Rgb }

/** One drawable set of grains: anatomy, calendar dot at birth, date along the scroll, colour flag and seed. */
export interface GrainSet {
	rest: Int16Array;
	birth: Float32Array;
	seed: Float32Array;
}

export interface DrawState {
	/** CSS pixels of the stage */
	width: number;
	height: number;
	dpr: number;
	/** Lung centre in CSS pixels and its scale */
	center: [number, number];
	scale: number;
	/** Scroll position (0..1), seconds, yaw and pitch in radians */
	p: number;
	time: number;
	yaw: number;
	pitch: number;
	/** Base point size, in device pixels */
	dot: number;
	/** 1 fully visible, 0 gone */
	fade: number;
	palette: Palette;
}

export interface LungsRenderer {
	/** WebGL runs on the CPU. */
	software: boolean;
	setGrains(grains: GrainSet): void;
	draw(state: DrawState): void;
}

const rgb = (css: string): Rgb => {
	const c = (css.match(/[\d.]+/g) ?? []).map(Number);
	return [(c[0] ?? 0) / 255, (c[1] ?? 0) / 255, (c[2] ?? 0) / 255];
};

/** Reads the page colours (-ink, -context, -data) from an element that inherits the tokens. */
export function readPalette(el: HTMLElement): Palette {
	const read = (name: string): Rgb => {
		el.style.color = `var(--${name})`;
		const color = rgb(getComputedStyle(el).color);
		el.style.color = '';
		return color;
	};
	return { ink: read('ink'), clean: read('context'), fire: read('data') };
}

export const pixelRatio = (max: number) => Math.min(window.devicePixelRatio || 1, max);

const loads = new Map<string, Promise<Int16Array>>();

/** Fetches /lungs.bin once for every scene on the page. */
export function loadLungs(url: string): Promise<Int16Array> {
	let pending = loads.get(url);
	if (!pending) {
		pending = fetch(url)
			.then((res) => {
				if (!res.ok) throw new Error(`lungs: ${res.status}`);
				return res.arrayBuffer();
			})
			.then((buffer) => {
				if (buffer.byteLength % 6 !== 0) throw new Error('lungs: bad anatomy file');
				return new Int16Array(buffer);
			});
		loads.set(url, pending);
	}
	return pending;
}

/** Compiles the shaders on a live context and returns how to upload and draw with them. */
function createProgram(gl: WebGLRenderingContext) {
	const prog = gl.createProgram();
	if (!prog) throw new Error('lungs: no program');
	const shader = (type: number, source: string) => {
		const s = gl.createShader(type);
		if (!s) throw new Error('lungs: no shader');
		gl.shaderSource(s, source);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`lungs: ${gl.getShaderInfoLog(s)}`);
		gl.attachShader(prog, s);
		// Freed together with the program.
		gl.deleteShader(s);
	};
	shader(gl.VERTEX_SHADER, VERT);
	shader(gl.FRAGMENT_SHADER, FRAG);
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`lungs: ${gl.getProgramInfoLog(prog)}`);
	gl.useProgram(prog);

	const buffer = () => {
		const b = gl.createBuffer();
		if (!b) throw new Error('lungs: no buffer');
		return b;
	};
	const restBuf = buffer(), seedBuf = buffer(), birthBuf = buffer();
	const restLoc = gl.getAttribLocation(prog, 'rest');
	const seedLoc = gl.getAttribLocation(prog, 'seed');
	const birthLoc = gl.getAttribLocation(prog, 'birth');
	const at: Record<string, WebGLUniformLocation | null> = {};
	for (const k of ['size', 'lung', 'p', 't', 'yaw', 'pitch', 'dot_', 'ink', 'clean', 'fire', 'fade']) at[k] = gl.getUniformLocation(prog, k);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	let count = 0;

	const bind = (loc: number, buf: WebGLBuffer, parts: number, type: number, norm: boolean, data: ArrayBufferView) => {
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, parts, type, norm, 0, 0);
	};

	return {
		upload(grains: GrainSet) {
			count = Math.floor(grains.rest.length / 3);
			bind(restLoc, restBuf, 3, gl.SHORT, true, grains.rest);
			bind(seedLoc, seedBuf, 1, gl.FLOAT, false, grains.seed);
			bind(birthLoc, birthBuf, 4, gl.FLOAT, false, grains.birth);
		},
		draw(state: DrawState) {
			gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.uniform2f(at['size'] ?? null, state.width, state.height);
			gl.uniform3f(at['lung'] ?? null, state.center[0], state.center[1], state.scale);
			gl.uniform1f(at['p'] ?? null, state.p);
			gl.uniform1f(at['t'] ?? null, state.time);
			gl.uniform1f(at['yaw'] ?? null, state.yaw);
			gl.uniform1f(at['pitch'] ?? null, state.pitch);
			gl.uniform1f(at['dot_'] ?? null, state.dot);
			gl.uniform3f(at['ink'] ?? null, ...state.palette.ink);
			gl.uniform3f(at['clean'] ?? null, ...state.palette.clean);
			gl.uniform3f(at['fire'] ?? null, ...state.palette.fire);
			gl.uniform1f(at['fade'] ?? null, state.fade);
			if (count > 0) gl.drawArrays(gl.POINTS, 0, count);
		},
	};
}

/**
 * Builds the WebGL renderer, or returns null when WebGL is not available.
 * While the context is lost (or the shaders fail) the finished lungs show on a 2D canvas laid over it.
 * `onChange` runs when the context is lost or comes back, so the scene can draw again.
 */
export function createLungsRenderer(canvas: HTMLCanvasElement, onChange: () => void): LungsRenderer | null {
	const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
	if (!gl) return null;
	let program: ReturnType<typeof createProgram> | null = null;
	let grains: GrainSet | null = null;
	let spare: HTMLCanvasElement | null = null;
	let drawn = '';

	const start = () => {
		try {
			program = createProgram(gl);
			if (grains) program.upload(grains);
		} catch {
			program = null;
		}
		if (!program) return;
		spare?.remove();
		spare = null;
		canvas.style.opacity = '';
	};
	const flat = (state: DrawState) => {
		if (!grains) return;
		if (!spare) {
			// A canvas that had a WebGL context cannot give a 2D one.
			spare = canvas.cloneNode() as HTMLCanvasElement;
			spare.removeAttribute('role');
			spare.removeAttribute('aria-label');
			spare.setAttribute('aria-hidden', 'true');
			canvas.after(spare);
			canvas.style.opacity = '0';
			drawn = '';
		}
		// The flat picture does not depend on the scroll or the turn: paint it only when it would differ.
		const key = `${canvas.width} ${canvas.height} ${state.center} ${state.scale} ${state.fade}`;
		if (key === drawn) return;
		drawn = key;
		spare.width = canvas.width;
		spare.height = canvas.height;
		drawFlat(spare, state.width, state.height, state.dpr, grains, state.center, state.scale, state.palette, state.fade, state.dot / state.dpr);
	};

	canvas.addEventListener('webglcontextlost', (e) => {
		e.preventDefault(); // without this the browser never restores it
		program = null;
		onChange();
	});
	canvas.addEventListener('webglcontextrestored', () => {
		start();
		onChange();
	});
	const software = runsOnCpu(gl);
	start();

	return {
		software,
		setGrains(next) {
			grains = next;
			drawn = '';
			program?.upload(next);
		},
		draw(state) {
			if (program && !gl.isContextLost()) program.draw(state);
			else flat(state);
		},
	};
}

/** Finished lungs on a plain 2D canvas, for when WebGL is off. */
export function drawFlat(
	canvas: HTMLCanvasElement,
	width: number,
	height: number,
	dpr: number,
	grains: GrainSet,
	center: [number, number],
	scale: number,
	palette: Palette,
	fade = 1,
	/** Side of each grain in CSS pixels */
	size = 1,
): void {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.globalAlpha = Math.max(0, Math.min(1, fade));
	const count = Math.floor(grains.rest.length / 3);
	const paint = (color: Rgb) => `rgb(${color.map((v) => Math.round(v * 255)).join(' ')} / .5)`;
	const ink = paint(palette.ink), clean = paint(palette.clean);
	for (let i = 0; i < count; i++) {
		ctx.fillStyle = grains.birth[i * 4 + 3] === 1 ? ink : clean;
		const x = center[0] + ((grains.rest[i * 3] ?? 0) / 32767) * 150 * scale;
		const y = center[1] - ((grains.rest[i * 3 + 2] ?? 0) / 32767) * 150 * scale;
		ctx.fillRect(x, y, size, size);
	}
	ctx.globalAlpha = 1;
}
