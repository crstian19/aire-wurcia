/** Shared WebGL scene for the scroll lungs and the two-city lungs: one shader, one loader, one renderer. */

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
 at+=vec2(w(seed*61.+t*.9+f*7.),w(seed*97.-t*.7+f*6.))*fly*mix(26.,5.,b);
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
	setGrains(grains: GrainSet): void;
	draw(state: DrawState): void;
}

const rgb = (css: string): Rgb => {
	const c = (css.match(/[\d.]+/g) ?? []).map(Number);
	return [(c[0] ?? 0) / 255, (c[1] ?? 0) / 255, (c[2] ?? 0) / 255];
};

/** Reads the theme colours (-ink, -context, -data) from an element that inherits the tokens. */
export function readPalette(el: HTMLElement): Palette {
	const read = (name: string): Rgb => {
		el.style.color = `var(--${name})`;
		const color = rgb(getComputedStyle(el).color);
		el.style.color = '';
		return color;
	};
	return { ink: read('ink'), clean: read('context'), fire: read('data') };
}

export const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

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

/** Builds the WebGL program, or returns null when WebGL is not available. */
export function createLungsRenderer(canvas: HTMLCanvasElement): LungsRenderer | null {
	const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
	if (!gl) return null;
	const prog = gl.createProgram();
	if (!prog) return null;
	const shader = (type: number, source: string) => {
		const s = gl.createShader(type);
		if (!s) throw new Error('lungs: no shader');
		gl.shaderSource(s, source);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`lungs: ${gl.getShaderInfoLog(s)}`);
		return s;
	};
	gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
	gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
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
		setGrains(grains) {
			count = Math.floor(grains.rest.length / 3);
			bind(restLoc, restBuf, 3, gl.SHORT, true, grains.rest);
			bind(seedLoc, seedBuf, 1, gl.FLOAT, false, grains.seed);
			bind(birthLoc, birthBuf, 4, gl.FLOAT, false, grains.birth);
		},
		draw(state) {
			gl.viewport(0, 0, canvas.width, canvas.height);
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
): void {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.globalAlpha = Math.max(0, Math.min(1, fade));
	const count = Math.floor(grains.rest.length / 3);
	for (let i = 0; i < count; i++) {
		const color = grains.birth[i * 4 + 3] === 1 ? palette.ink : palette.clean;
		ctx.fillStyle = `rgb(${Math.round(color[0] * 255)} ${Math.round(color[1] * 255)} ${Math.round(color[2] * 255)} / .5)`;
		const x = center[0] + ((grains.rest[i * 3] ?? 0) / 32767) * 150 * scale;
		const y = center[1] - ((grains.rest[i * 3 + 2] ?? 0) / 32767) * 150 * scale;
		ctx.fillRect(x, y, 1, 1);
	}
	ctx.globalAlpha = 1;
}
