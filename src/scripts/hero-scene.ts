/**
 * The hero scene — plain WebGL2, one full-screen pass.
 *
 * Bottom up: animated contour lines of an analytic four-sine field; the grey
 * half of the cursor reveal, banded by the field's parity; and the "FS"
 * monogram. The monogram arrives solid, burns away crown-to-chin behind a
 * cyan front, and from then on exists as a faint outline, a wireframe wave
 * that scans it every 1.2s, and — only where the cursor has just been — a
 * liquid-edged ink-and-cyan shell.
 */
import { CAP_60 } from "./ticker";

export type TierName = "mobile" | "tablet" | "desktop";
export interface SceneTier {
  name: TierName;
  coarsePointer: boolean;
  reducedMotion: boolean;
  maxDpr: number;
  frameInterval: number;
  pointerEnabled: boolean;
  trailSamples: number;
  reveal: boolean;
  freeze: boolean;
}

const isEnergySaver = () => {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return Boolean(nav.connection?.saveData) || (nav.deviceMemory ?? 8) <= 2;
};

export const getSceneTier = (): SceneTier => {
  const coarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  const width = window.innerWidth;
  const name: TierName =
    width < 768 || (coarse && width < 1024) ? "mobile" : coarse || width < 1280 ? "tablet" : "desktop";
  const mobile = name === "mobile";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    name,
    coarsePointer: coarse,
    reducedMotion,
    maxDpr: mobile ? 1 : name === "tablet" ? 1.25 : 1.5,
    frameInterval: name === "desktop" ? 0 : CAP_60,
    pointerEnabled: !coarse && !reducedMotion,
    trailSamples: mobile ? 28 : name === "tablet" ? 44 : 72,
    reveal: !mobile,
    freeze: reducedMotion || (mobile && isEnergySaver()),
  };
};

export const PARAMS = {
  riseDistance: 200,
  riseDuration: 2,
  subjectParallax: 10, // px the monogram slides across a full cursor sweep
  outlineDepth: 6, // extra px the outline layer slides — the fake depth
  trailRadius: 0.46,
  trailIdleScale: 0.28,
  trailTaper: 1.9,
  trailTaperIdle: 1.6,
  trailTaperFast: 1.25,
  trailLength: 0.64,
  revealThreshold: 0.08,
  revealEdge: 0.005,
  revealWarp: 1.29,
  revealWarpScale: 2.9,
  pointerLerp: 0.17,
  pacePeak: 0.029,
  paceAttack: 0.09,
  paceRelease: 0.205,
  paceThreshold: 0.06,
  paceRamp: 0.15,
  outlinePeriod: 3.1,
  outlineStagger: 1.2,
  outlineOpacity: 0.32,
  outlineWidth: 0.15,
  outlineBase: 0.14,
  bgLineScale: 3.8,
  bgLineCount: 2.5,
  bgLineThickness: 1.4,
  bgLineOpacity: 0.85,
  bgWaveAmount: 0.37,
  bgWaveSpeed: 1.66,
  introDuration: 4,
  burnStart: 0.14,
  burnSoftness: 0.02,
  burnGlow: 4,
};

/** Where the cursor is assumed to be when there is none. Screen space, y down. */
const STATIC_POSE = { x: 0.3, y: 0.1 };

const readToken = (token: string): [number, number, number] => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;color:var(${token})`;
  document.body.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  const m = c.match(/[\d.]+/g) ?? ["0", "0", "0"];
  return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
};

const vertex = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const fragment = (samples: number) => /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uAspect;
uniform vec3 uBg, uLine, uFg, uAccent, uGreyA, uGreyB, uStroke;
uniform float uIntro;
uniform sampler2D uGlyph;
uniform vec4 uGlyphRect;   // device px, y down: x, y, w, h
uniform vec2 uOutlineShift; // device px

uniform vec2 uTrail[${samples}];
uniform vec2 uTrailMin, uTrailMax;
uniform float uPace, uRadius, uIdleScale, uTaper, uTaperIdle, uTaperFast, uLength;
uniform float uGateStart, uGateWidth, uWarp, uWarpScale, uThreshold, uEdge;
uniform float uRevealOn, uBgRevealOpacity;

uniform float uLineScale, uLineCount, uLineThickness, uLineOpacity, uWaveAmount, uWaveSpeed;
uniform float uPeriod, uStagger, uOutlineOpacity, uOutlineWidth, uOutlineBase;
uniform float uBurnStart, uBurnSoft, uBurnGlow;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float revealTrail(vec2 ndc) {
  float gate = smoothstep(uGateStart, uGateStart + uGateWidth, uPace);
  if (gate <= 0.0) return 0.0;
  vec2 point = vec2(ndc.x * uAspect, ndc.y);
  if (any(lessThan(point, uTrailMin)) || any(greaterThan(point, uTrailMax))) return 0.0;
  // Displace the point being measured, not the result — the edge crawls.
  vec2 nuv = ndc * 0.5 + 0.5;
  float nx = vnoise(nuv * uWarpScale * 4.0 + vec2(uTime * 0.28, uTime * 0.2));
  float ny = vnoise(nuv * uWarpScale * 5.6 - vec2(uTime * 0.24, uTime * 0.36));
  point += (vec2(nx, ny) - 0.5) * uWarp * 0.22;

  float radius = uRadius * mix(uIdleScale, 1.0, uPace);
  float taper = uTaper * mix(uTaperIdle, uTaperFast, uPace);
  float span = max(uLength * float(${samples} - 1), 1.0);
  float ceiling = uThreshold + uEdge;
  float trail = 0.0;
  for (int i = 0; i < ${samples} - 1; i++) {
    if (float(i) >= span) break;
    float weight = pow(1.0 - float(i) / span, taper);
    if (weight <= trail) break;
    vec2 a = vec2(uTrail[i].x * uAspect, uTrail[i].y);
    vec2 b = vec2(uTrail[i + 1].x * uAspect, uTrail[i + 1].y);
    float r = radius * weight;
    trail = max(trail, weight * smoothstep(r, r * 0.35, segment(point, a, b)));
    if (trail >= ceiling) break;
  }
  return smoothstep(uThreshold - uEdge, uThreshold + uEdge, trail) * gate;
}

float field(vec2 p, float t) {
  float f = sin(p.x * 1.00 + t * 0.60) * 0.50;
  f += sin(p.y * 0.85 - t * 0.45) * 0.45;
  f += sin((p.x + p.y) * 0.65 + t * 0.35) * 0.35;
  f += sin((p.x - p.y) * 0.95 - t * 0.55) * 0.25;
  return f * 0.5 + 0.5;
}

float glyphAlpha(vec2 px) {
  // No branch around the fetch: derivatives must stay defined at the box edge,
  // or the mip selection there draws the box's outline.
  vec2 uv = (px - uGlyphRect.xy) / uGlyphRect.zw;
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(uGlyph, clamp(uv, 0.0, 1.0), 0.0).a * inside.x * inside.y;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 ndc = frag / uRes * 2.0 - 1.0;
  vec2 px = vec2(frag.x, uRes.y - frag.y);

  // Backdrop contours, rolled by two crossed displacements.
  vec2 p = vec2(ndc.x * uAspect, ndc.y) * uLineScale;
  float t = uTime * uWaveSpeed * 0.25;
  vec2 q = p;
  q.x += sin(p.y * 0.8 + t * 0.7) * uWaveAmount;
  q.y += cos(p.x * 0.7 - t * 0.6) * uWaveAmount;
  float scaled = field(q, t) * uLineCount;
  float w = max(fwidth(scaled) * uLineThickness, 1e-5);
  float line = 1.0 - smoothstep(0.0, w, abs(fract(scaled) - 0.5));
  float settled = smoothstep(uBurnStart, 1.0, uIntro);
  vec3 color = mix(uBg, uLine, line * uLineOpacity);

  float parity = mod(floor(scaled + 0.5), 2.0);
  float reveal = uRevealOn > 0.5 ? revealTrail(ndc) : 0.0;
  color = mix(color, mix(uGreyA, uGreyB, parity), reveal * uBgRevealOpacity * settled);

  // The monogram.
  vec2 uv = (px - uGlyphRect.xy) / uGlyphRect.zw;
  float a = glyphAlpha(px);
  float ao = glyphAlpha(px - uOutlineShift);

  // Burn: screen height (55%) mixed with noise (45%), swept by the entrance.
  float h = 0.55 * clamp(uv.y, 0.0, 1.0) + 0.45 * vnoise(uv * 7.0);
  float front = settled * 1.06;
  float intact = smoothstep(front - uBurnSoft, front + uBurnSoft, h);
  float glow = 4.0 * intact * (1.0 - intact) * uBurnGlow;
  color = mix(color, uFg, a * intact);
  color += uAccent * glow * a * 0.25;

  // Outline: the alpha edge, plus a hatch that only the wave lights.
  float ew = max(fwidth(ao) * 1.5, 1e-4);
  float edge = 1.0 - smoothstep(0.0, ew, abs(ao - 0.5));
  vec2 guv = (px - uOutlineShift - uGlyphRect.xy) / uGlyphRect.zw;
  float hw = fwidth(guv.y * 70.0);
  float hatch = (1.0 - smoothstep(0.0, hw * 1.2, abs(fract(guv.y * 70.0) - 0.5)))
              + (1.0 - smoothstep(0.0, hw * 1.2, abs(fract((guv.x * 0.7 + guv.y) * 42.0) - 0.5)));
  hatch = clamp(hatch, 0.0, 1.0) * step(0.5, ao);
  float width = max(uOutlineWidth, 1e-4);
  float start = 1.0 + width * 3.0;
  float travel = 1.0 + width * 6.0;
  float wave = 0.0;
  for (int i = 0; i < 8; i++) {
    float age = mod(uTime, uStagger) + float(i) * uStagger;
    if (age > uPeriod) break;
    float centre = start - (age / uPeriod) * travel;
    float d = ((1.0 - guv.y) - centre) / width;
    wave = max(wave, exp(-d * d));
  }
  float outline = (edge * (uOutlineBase + wave * uOutlineOpacity * 1.6) + hatch * wave * uOutlineOpacity) * (1.0 - intact);
  color = mix(color, uStroke, clamp(outline, 0.0, 1.0));

  // The shell: only where the cursor has just been.
  float shellStripes = mod(floor(uv.y * 26.0 + scaled * 2.0), 2.0);
  vec3 shell = mix(uFg, uAccent, shellStripes * 0.85);
  color = mix(color, shell, reveal * a * (1.0 - intact) * settled);

  outColor = vec4(color, 1.0);
}
`;

export class HeroScene {
  readonly ok: boolean;
  tier: SceneTier;
  ready = false;
  onReady: (() => void) | null = null;

  private gl: WebGL2RenderingContext | null;
  private prog: WebGLProgram | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private samples: number;
  private trail: Float32Array;
  private pointer = { ...STATIC_POSE };
  private smoothed = { ...STATIC_POSE };
  private last = { ...STATIC_POSE };
  private pointerSeen = false;
  private pace = 0;
  private startTime: number | null = null;
  private readyAt: number | null = null;
  private riseAt: number | null = null;
  private riseStarted = false;
  private intro = 0;
  private settled = false;
  private glyphAspect = 1;
  private box = { x: 0, y: 0, w: 1, h: 1 };
  private dpr = 1;
  private width = 1;
  private height = 1;
  bgRevealOpacity = 1;

  constructor(private canvas: HTMLCanvasElement) {
    this.tier = getSceneTier();
    this.samples = this.tier.trailSamples;
    this.trail = new Float32Array(this.samples * 2);
    for (let i = 0; i < this.samples; i++) {
      this.trail[i * 2] = STATIC_POSE.x;
      this.trail[i * 2 + 1] = -STATIC_POSE.y;
    }
    this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      stencil: false,
      depth: false,
      powerPreference: this.tier.name === "mobile" ? "default" : "high-performance",
    });
    this.ok = Boolean(this.gl);
    if (this.ok) void this.load();
  }

  retune() {
    const fresh = getSceneTier();
    const previous = this.tier;
    this.tier = { ...fresh, trailSamples: previous.trailSamples };
    if (!this.tier.pointerEnabled) this.park();
    else if (!previous.pointerEnabled) this.pointerSeen = false;
    if (!this.tier.freeze) this.settled = false;
    return this.tier;
  }

  private park() {
    this.pointer = { ...STATIC_POSE };
    this.smoothed = { ...STATIC_POSE };
    this.last = { ...STATIC_POSE };
    this.pointerSeen = false;
  }

  beginRise() {
    this.riseStarted = true;
  }

  setPointer(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
    // The first event is a discovery, not a movement: snap the whole chain.
    if (!this.pointerSeen) {
      this.pointerSeen = true;
      this.smoothed = { x, y };
      this.last = { x, y };
    }
  }

  /** The layout's figure box, in CSS px relative to the canvas. */
  setBox(x: number, y: number, w: number, h: number) {
    this.box = { x, y, w: Math.max(w, 1), h: Math.max(h, 1) };
    this.settled = false;
  }

  resize(width: number, height: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.tier.maxDpr);
    this.width = Math.max(width, 1);
    this.height = Math.max(height, 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.settled = false;
  }

  /** Re-reads every colour from the tokens — called on theme change. */
  recolor() {
    const gl = this.gl;
    if (!gl || !this.prog) return;
    gl.useProgram(this.prog);
    const bg = readToken("--background");
    const fg = readToken("--foreground");
    const dark = bg[0] + bg[1] + bg[2] < 1.5;
    const mix = (k: number) => bg.map((c, i) => c + (fg[i] - c) * k) as [number, number, number];
    gl.uniform3fv(this.u.uBg, bg);
    gl.uniform3fv(this.u.uFg, fg);
    gl.uniform3fv(this.u.uLine, readToken("--surface-soft"));
    gl.uniform3fv(this.u.uAccent, readToken("--accent"));
    gl.uniform3fv(this.u.uGreyA, mix(dark ? 0.16 : 0.2));
    gl.uniform3fv(this.u.uGreyB, mix(dark ? 0.26 : 0.32));
    gl.uniform3fv(this.u.uStroke, mix(0.62));
    this.settled = false;
  }

  private async load() {
    const gl = this.gl!;
    await document.fonts.load('700 400px "Oswald"').catch(() => undefined);

    // The monogram, rendered once into a texture.
    const glyph = document.createElement("canvas");
    const H = 1024;
    const ctx = glyph.getContext("2d")!;
    ctx.font = `700 ${H * 1.02}px Oswald, Impact, sans-serif`;
    const metrics = ctx.measureText("FS");
    const W = Math.ceil(metrics.width + H * 0.06);
    glyph.width = W;
    glyph.height = H;
    ctx.font = `700 ${H * 1.02}px Oswald, Impact, sans-serif`;
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    const asc = metrics.actualBoundingBoxAscent;
    const desc = metrics.actualBoundingBoxDescent;
    ctx.fillText("FS", (W - metrics.width) / 2, H / 2 + (asc - desc) / 2);
    this.glyphAspect = W / H;

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyph);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragment(this.samples)));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(prog));
      this.markReady();
      return;
    }
    this.prog = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(prog, i)!;
      const name = info.name.replace(/\[0\]$/, "");
      this.u[name] = gl.getUniformLocation(prog, info.name);
    }
    const P = PARAMS;
    const f = (k: string, v: number) => gl.uniform1f(this.u[k], v);
    gl.uniform1i(this.u.uGlyph, 0);
    f("uRadius", P.trailRadius);
    f("uIdleScale", P.trailIdleScale);
    f("uTaper", P.trailTaper);
    f("uTaperIdle", P.trailTaperIdle);
    f("uTaperFast", P.trailTaperFast);
    f("uLength", P.trailLength);
    f("uGateStart", P.paceThreshold);
    f("uGateWidth", P.paceRamp);
    f("uWarp", P.revealWarp);
    f("uWarpScale", P.revealWarpScale);
    f("uThreshold", P.revealThreshold);
    f("uEdge", P.revealEdge);
    f("uLineScale", P.bgLineScale);
    f("uLineCount", P.bgLineCount);
    f("uLineThickness", P.bgLineThickness);
    f("uLineOpacity", P.bgLineOpacity);
    f("uWaveAmount", P.bgWaveAmount);
    f("uWaveSpeed", P.bgWaveSpeed);
    f("uPeriod", P.outlinePeriod);
    f("uStagger", P.outlineStagger);
    f("uOutlineOpacity", P.outlineOpacity);
    f("uOutlineWidth", P.outlineWidth);
    f("uOutlineBase", P.outlineBase);
    f("uBurnStart", P.burnStart);
    f("uBurnSoft", P.burnSoftness);
    f("uBurnGlow", P.burnGlow);
    this.recolor();

    // Prewarm: one throwaway frame so the first real one is not a compile.
    this.draw(0);
    gl.finish();
    this.markReady();
  }

  private markReady() {
    this.ready = true;
    this.onReady?.();
  }

  /** The figure, contain-fitted into the layout's box. */
  private glyphRect(riseOffset: number) {
    const b = this.box;
    let w = b.w;
    let h = w / this.glyphAspect;
    if (h > b.h) {
      h = b.h;
      w = h * this.glyphAspect;
    }
    const x = b.x + (b.w - w) / 2 + this.smoothed.x * PARAMS.subjectParallax * 0.5;
    const y = b.y + (b.h - h) / 2 + this.smoothed.y * PARAMS.subjectParallax * 0.5 + riseOffset;
    return [x, y, w, h].map((v) => v * this.dpr);
  }

  private riseOffset(t: number) {
    if (!this.riseStarted) return PARAMS.riseDistance;
    if (this.riseAt === null) this.riseAt = t;
    const k = Math.min(1, (t - this.riseAt) / PARAMS.riseDuration);
    return PARAMS.riseDistance * (1 - (1 - (1 - k) * (1 - k)));
  }

  update(time: number) {
    if (!this.gl || !this.prog || this.settled) return;
    if (this.startTime === null) this.startTime = time;
    const t = (time - this.startTime) / 1000;
    const P = PARAMS;

    this.smoothed.x += (this.pointer.x - this.smoothed.x) * P.pointerLerp;
    this.smoothed.y += (this.pointer.y - this.smoothed.y) * P.pointerLerp;

    if (this.ready) {
      if (this.readyAt === null) this.readyAt = t;
      this.intro = Math.min(1, (t - this.readyAt) / P.introDuration);
      if (this.tier.freeze) this.intro = 1;
    }

    // Pace: rises fast, drains slowly, gates the whole reveal.
    const step = Math.hypot(this.smoothed.x - this.last.x, this.smoothed.y - this.last.y);
    this.last = { ...this.smoothed };
    const target = this.tier.pointerEnabled ? Math.min(1, step / P.pacePeak) : 0;
    this.pace += (target - this.pace) * (target > this.pace ? P.paceAttack : P.paceRelease);

    // Newest first.
    this.trail.copyWithin(2, 0, this.trail.length - 2);
    this.trail[0] = this.smoothed.x;
    this.trail[1] = -this.smoothed.y;

    this.draw(t);

    const riseDone = this.riseAt !== null && t - this.riseAt > P.riseDuration;
    if (this.tier.freeze && this.intro >= 1 && riseDone) this.settled = true;
  }

  private draw(t: number) {
    const gl = this.gl!;
    const u = this.u;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const aspect = this.width / this.height;
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uAspect, aspect);
    gl.uniform1f(u.uIntro, this.intro);
    gl.uniform1f(u.uPace, this.pace);
    gl.uniform1f(u.uRevealOn, this.tier.reveal && this.intro > PARAMS.burnStart ? 1 : 0);
    gl.uniform1f(u.uBgRevealOpacity, this.bgRevealOpacity);
    gl.uniform4fv(u.uGlyphRect, this.glyphRect(this.riseOffset(t)));
    gl.uniform2f(
      u.uOutlineShift,
      this.smoothed.x * PARAMS.outlineDepth * this.dpr,
      this.smoothed.y * PARAMS.outlineDepth * this.dpr,
    );
    gl.uniform2fv(u.uTrail, this.trail);

    // Bounds of the live trail, inflated by the brush and the warp's reach.
    const span = Math.max(1, Math.floor(PARAMS.trailLength * (this.samples - 1)));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i <= span && i < this.samples; i++) {
      const x = this.trail[i * 2] * aspect;
      const y = this.trail[i * 2 + 1];
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const m = PARAMS.trailRadius + PARAMS.revealWarp * 0.11 + 0.02;
    gl.uniform2f(u.uTrailMin, x0 - m, y0 - m);
    gl.uniform2f(u.uTrailMax, x1 + m, y1 + m);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
