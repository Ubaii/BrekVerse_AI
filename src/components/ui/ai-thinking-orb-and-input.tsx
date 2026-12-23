"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Orb berpikir yang diambil dari komponen MorphOrb.
 * Hanya bagian animasi berpikir yang dipakai; jawaban tetap dirender sebagai
 * pesan chat biasa di workspace.
 */

export const MORPH_THINKING_LABELS = [
  "Berpikir",
  "Mencari",
  "Menganalisis",
  "Menyusun",
] as const;

const CANVAS = 220;
const ORB_R = 66;
const TAU = Math.PI * 2;

export interface MorphOrbProps {
  /** Tampilkan dan jalankan animasi orb. Saat false, orb memudar lalu berhenti. */
  active?: boolean;
  /** Label tahap berpikir. Default: MORPH_THINKING_LABELS. */
  labels?: readonly string[];
  /** Jeda antar label dalam milidetik. Default 1150. */
  labelIntervalMs?: number;
  /** Pengali kecepatan animasi. Default 1. */
  speed?: number;
  /** Ukuran sisi orb dalam piksel. Default 84. */
  size?: number;
  className?: string;
}

/* ───────────────────────────── math + easing ───────────────────────────── */
type Ease = (t: number) => number;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solve = (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-6) return t;
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 40; i++) {
      const e = sx(t);
      if (Math.abs(e - x) < 1e-6) break;
      if (x > e) lo = t;
      else hi = t;
      t = (hi - lo) / 2 + lo;
    }
    return t;
  };
  return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)));
}

const E = {
  out: cubicBezier(0.22, 1, 0.36, 1),
  io: cubicBezier(0.65, 0, 0.35, 1),
  spring: cubicBezier(0.34, 1.4, 0.64, 1),
};

/* ───────────────────────────── dotted orb ───────────────────────────── */
const RINGS = 16;
const DOT_LIST = (() => {
  const rand = mulberry32(7);
  const out: { x: number; y: number; z: number; u: number; seed: number }[] =
    [];
  for (let k = 0; k < RINGS; k++) {
    const y = 1 - ((k + 0.5) / RINGS) * 2;
    const r = Math.sqrt(1 - y * y);
    const m = Math.max(4, Math.round(30 * r));
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU + k * 0.35;
      out.push({
        x: Math.cos(a) * r,
        y,
        z: Math.sin(a) * r,
        u: (1 - y) / 2,
        seed: rand() * 6.283,
      });
    }
  }
  return out;
})();
const N = DOT_LIST.length;
const DX = Float32Array.from(DOT_LIST, (d) => d.x);
const DY = Float32Array.from(DOT_LIST, (d) => d.y);
const DZ = Float32Array.from(DOT_LIST, (d) => d.z);
const DU = Float32Array.from(DOT_LIST, (d) => d.u);
const DS = Float32Array.from(DOT_LIST, (d) => d.seed);

const G_STEPS = 24;
const A_STEPS = 48;
const COLORS: string[] = (() => {
  const out: string[] = [];
  for (let gi = 0; gi <= G_STEPS; gi++) {
    const g = gi / G_STEPS;
    const r = Math.round(lerp(235, 52, g));
    const gg = Math.round(lerp(235, 211, g));
    const b = Math.round(lerp(235, 153, g));
    for (let ai = 0; ai <= A_STEPS; ai++) {
      out.push(`rgba(${r},${gg},${b},${(ai / A_STEPS).toFixed(3)})`);
    }
  }
  return out;
})();

interface OrbParams {
  k: number;
  alpha: number;
  spin: number;
  rot: number;
  sweep: number;
  pop: number;
  vortex: number;
  gain: number;
  floor: number;
  rad: number;
  prog: number;
}

interface OrbController {
  P: OrbParams;
  reset: () => void;
  ensure: () => void;
  destroy: () => void;
}

function createOrb(
  canvas: HTMLCanvasElement,
  getSpeed: () => number,
  isReduced: () => boolean,
): OrbController {
  const P: OrbParams = {
    k: 0,
    alpha: 0,
    spin: 0,
    rot: 0,
    sweep: 0,
    pop: 1,
    vortex: 0,
    gain: 1,
    floor: 0,
    rad: 0,
    prog: 0,
  };
  const ctx = canvas.getContext("2d");
  const lit = new Float32Array(N);
  const SX = new Float32Array(N);
  const SY = new Float32Array(N);
  const SR = new Float32Array(N);
  const SD = new Float32Array(N);
  const SC = new Int16Array(N);
  const pw = [1, 0, 0, 0];
  let time = 0;
  let raf = 0;
  let last = 0;
  let dead = false;

  const reset = () => {
    P.k = 0;
    P.alpha = 0;
    P.spin = 0;
    P.rot = 0;
    P.sweep = 0;
    P.pop = 1;
    P.vortex = 0;
    P.gain = 1;
    P.floor = 0;
    P.rad = 0;
    P.prog = 0;
    lit.fill(0);
    pw[0] = 1;
    pw[1] = 0;
    pw[2] = 0;
    pw[3] = 0;
    time = isReduced() ? 1.2 : 0;
  };
  reset();

  if (!ctx) return { P, reset, ensure() {}, destroy() {} };

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(CANVAS * dpr);
  canvas.height = Math.round(CANVAS * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const S = 0.6;
  const CP = Math.cos(0.35);
  const SP = Math.sin(0.35);
  const C0 = CANVAS / 2;

  const draw = (dt: number) => {
    ctx.clearRect(0, 0, CANVAS, CANVAS);
    time += dt;
    P.rot += P.spin * dt;
    const yaw = P.rot + P.vortex;
    const cyw = Math.cos(yaw);
    const syw = Math.sin(yaw);
    const stepW = dt / 0.35;
    for (let q = 0; q < 4; q++) {
      const d = (q === P.prog ? 1 : 0) - pw[q];
      pw[q] += Math.abs(d) <= stepW ? d : d > 0 ? stepW : -stepW;
    }
    const decay = Math.exp(-dt / 0.5);
    const h0 = (time * 300) % N;
    const h3 = (time * 480) % N;
    const a1 = time * 0.8;
    const b1 = Math.sin(time * 0.5) * 0.9;
    const f1x = Math.cos(b1) * Math.cos(a1);
    const f1y = Math.sin(b1);
    const f1z = Math.cos(b1) * Math.sin(a1);
    const a2 = time * 0.55 + 2.1;
    const b2 = Math.cos(time * 0.42) * 0.9;
    const f2x = Math.cos(b2) * Math.cos(a2);
    const f2y = Math.sin(b2);
    const f2z = Math.cos(b2) * Math.sin(a2);
    const lat = Math.sin(time * 2.2);
    const swirlK = P.vortex * 1.5;

    for (let n = 0; n < N; n++) {
      const dx = DX[n];
      const dy = DY[n];
      const dz = DZ[n];
      const u = DU[n];

      let pulse = 0;
      if (pw[0] > 0.001) {
        let dd = Math.abs(n - h0);
        if (dd > N - dd) dd = N - dd;
        const v = Math.max(0, 1 - dd / 16);
        pulse = Math.max(pulse, v * v * pw[0]);
      }
      if (pw[1] > 0.001) {
        const v1 = Math.max(0, (dx * f1x + dy * f1y + dz * f1z - 0.72) / 0.28);
        const v2 = Math.max(0, (dx * f2x + dy * f2y + dz * f2z - 0.72) / 0.28);
        const v = Math.max(v1, v2);
        pulse = Math.max(pulse, v * v * pw[1]);
      }
      if (pw[2] > 0.001) {
        const e = dy - lat;
        const v = Math.max(0, 1 - (e * e) / 0.02);
        pulse = Math.max(pulse, v * v * pw[2]);
      }
      if (pw[3] > 0.001) {
        let dd = Math.abs(n - h3);
        if (dd > N - dd) dd = N - dd;
        const v = Math.max(0, 1 - dd / 22);
        pulse = Math.max(pulse, v * v * pw[3]);
      }
      const l = Math.max(lit[n] * decay, pulse * P.gain);
      lit[n] = l;

      const ki = clamp01(P.k * (1 + S) - S * u);
      if (ki <= 0.001) {
        SC[n] = -1;
        continue;
      }
      const eo = E.out(ki);
      const kk = eo * P.pop;

      const x1 = dx * cyw + dz * syw;
      const z1 = -dx * syw + dz * cyw;
      const y2 = dy * CP - z1 * SP;
      const z2 = dy * SP + z1 * CP;
      const f = 2.8 / (2.8 - z2);
      const depth = (z2 + 1) / 2;
      let ox = x1 * ORB_R * kk * f;
      let oy = -y2 * ORB_R * kk * f;
      if (swirlK > 0.001) {
        const sw = (1 - ki) * swirlK;
        const cc = Math.cos(sw);
        const ss = Math.sin(sw);
        const tx = ox * cc - oy * ss;
        oy = ox * ss + oy * cc;
        ox = tx;
      }

      const g = clamp01((P.sweep * 1.4 - u) / 0.4);
      let a =
        0.1 +
        0.035 * Math.sin(DS[n] + time * 1.6) * (1 - g) +
        0.32 * depth * depth +
        0.75 * l * (1 - g) +
        g * (0.55 + 0.4 * depth) +
        2 * g * (1 - g);
      a = Math.max(a, P.floor * (0.7 + 0.3 * depth));
      if (a > 1) a = 1;
      a *= eo * P.alpha;

      SX[n] = C0 + ox;
      SY[n] = C0 + oy;
      SD[n] = depth;
      SR[n] =
        (1.15 * (0.45 + 0.75 * depth) * f + 0.9 * l + g * 0.25) *
        (1 + P.rad) *
        (0.4 + 0.6 * eo);
      const ai = Math.round(a * A_STEPS);
      const gi = Math.round(g * G_STEPS);
      SC[n] = ai <= 0 ? -1 : gi * (A_STEPS + 1) + ai;
    }

    for (let pass = 0; pass < 2; pass++) {
      for (let n = 0; n < N; n++) {
        const c = SC[n];
        if (c < 0) continue;
        if ((SD[n] >= 0.5) !== (pass === 1)) continue;
        ctx.fillStyle = COLORS[c];
        ctx.beginPath();
        ctx.arc(SX[n], SY[n], SR[n], 0, TAU);
        ctx.fill();
      }
    }
  };

  const frame = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = isReduced()
      ? 0
      : Math.max(0, Math.min(0.05, (now - last) / 1000)) * getSpeed();
    last = now;
    draw(dt);
    if (P.alpha > 0.002) raf = requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, CANVAS, CANVAS);
  };

  const ensure = () => {
    if (raf || dead || P.alpha <= 0.002) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const destroy = () => {
    dead = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  return { P, reset, ensure, destroy };
}

/* ───────────────────────────── reduced motion ───────────────────────────── */
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/* ───────────────────────────── component ───────────────────────────── */
export default function MorphOrb({
  active = true,
  labels = MORPH_THINKING_LABELS,
  labelIntervalMs = 1150,
  speed = 1,
  size = 84,
  className,
}: MorphOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbRef = useRef<OrbController | null>(null);
  const rafRef = useRef(0);
  const speedRef = useRef(speed);
  const reducedRef = useRef(false);
  const reduced = useReducedMotion();
  const [labelIndex, setLabelIndex] = useState(0);

  useEffect(() => {
    speedRef.current = Math.max(0.05, speed);
  }, [speed]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useEffect(() => {
    setLabelIndex(0);
  }, [labels]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setLabelIndex((index) => (index + 1) % Math.max(1, labels.length));
    }, Math.max(400, labelIntervalMs));
    return () => window.clearInterval(timer);
  }, [active, labelIntervalMs, labels.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const orb = createOrb(
      canvas,
      () => speedRef.current,
      () => reducedRef.current,
    );
    orbRef.current = orb;
    return () => {
      cancelAnimationFrame(rafRef.current);
      orb.destroy();
      orbRef.current = null;
    };
  }, []);

  useEffect(() => {
    const orb = orbRef.current;
    if (!orb) return;
    cancelAnimationFrame(rafRef.current);
    orb.reset();

    const isReduced = reducedRef.current;
    if (!active) {
      orb.P.alpha = 0;
      orb.P.k = 0;
      orb.ensure();
      return;
    }

    if (isReduced) {
      orb.P.k = 1;
      orb.P.alpha = 1;
      orb.P.spin = 0;
      orb.P.sweep = 0.45;
      orb.P.gain = 0.8;
      orb.P.prog = 0;
      orb.ensure();
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) / 1000) * speedRef.current;
      // Fase assemble: bola muncul dari pusat lalu berputar pelan.
      const assemble = clamp01(t / 0.8);
      const popIn = E.spring(clamp01(t / 0.42));
      orb.P.k = E.out(assemble);
      orb.P.alpha = E.out(clamp01(t / 0.45));
      orb.P.pop = t < 0.42 ? lerp(1, 1.05, popIn) : lerp(1.05, 1, E.io(clamp01((t - 0.42) / 0.38)));
      orb.P.spin = lerp(0, 0.9, E.out(assemble));
      orb.P.sweep = lerp(0, 0.35, E.out(clamp01((t - 0.2) / 0.9)));
      orb.P.gain = 1;
      orb.P.floor = 0;
      orb.P.rad = 0;
      orb.ensure();
      if (t < 1.2) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [active, reduced]);

  useEffect(() => {
    const orb = orbRef.current;
    if (!orb) return;
    orb.P.prog = labelIndex % 4;
    orb.ensure();
  }, [labelIndex]);

  return (
    <div
      className={className ? `morph-orb ${className}` : "morph-orb"}
      data-active={active ? "true" : "false"}
      role="img"
      aria-label="Animasi berpikir Brexa"
      style={{ width: size, height: size }}
    >
      <span className="morph-orb-halo" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="morph-orb-canvas"
        aria-hidden="true"
      />
    </div>
  );
}

/** Label tahap berpikir yang berganti dengan animasi masuk/keluar. */
export function MorphThinkingLabel({
  labels = MORPH_THINKING_LABELS,
  intervalMs = 1150,
  active = true,
}: {
  labels?: readonly string[];
  intervalMs?: number;
  active?: boolean;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [labels]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % Math.max(1, labels.length));
    }, Math.max(400, intervalMs));
    return () => window.clearInterval(timer);
  }, [active, intervalMs, labels.length]);

  const current = labels[index] ?? labels[0] ?? "Berpikir";
  return (
    <span key={current} className="mo-lab mo-in inline-flex items-center gap-2">
      <span className="mo-lab-t">{current}</span>
      <span className="mo-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}
