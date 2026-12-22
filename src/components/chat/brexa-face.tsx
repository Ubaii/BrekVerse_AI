"use client";

import { useEffect, useRef } from "react";

export type BrexaFaceMode = "idle" | "listening" | "thinking" | "speaking";

type BrexaFaceProps = {
  mode: BrexaFaceMode;
  compact?: boolean;
  className?: string;
};

const BASE_W = 420;
const BASE_H = 340;
const COMPACT_BASE = 120;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const COLORS = {
  frameTop: "#1b2734",
  frameBottom: "#0d151e",
  frameStroke: "#455d76",
  frameInner: "#243444",
  pod: "#16212d",
  podStroke: "#3b5067",
  screen: "#04080d",
  screenStroke: "#213242",
  accent: "#8eeaf7",
  accentSoft: "#6fd2e2",
  accentDim: "rgba(142, 234, 247, 0.35)",
  alert: "#f6c177",
  idle: "#5e7b90",
};

function chamferHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  cut: number,
) {
  ctx.beginPath();
  ctx.moveTo(cx - halfW + cut, cy - halfH);
  ctx.lineTo(cx + halfW - cut, cy - halfH);
  ctx.lineTo(cx + halfW, cy - halfH + cut);
  ctx.lineTo(cx + halfW, cy + halfH - cut * 0.7);
  ctx.lineTo(cx + halfW - cut * 0.7, cy + halfH);
  ctx.lineTo(cx - halfW + cut * 0.7, cy + halfH);
  ctx.lineTo(cx - halfW, cy + halfH - cut * 0.7);
  ctx.lineTo(cx - halfW, cy - halfH + cut);
  ctx.closePath();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawMouthBars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseline: number,
  time: number,
  mode: BrexaFaceMode,
  reducedMotion: boolean,
  count: number,
  barWidth: number,
  gap: number,
  maxHeight: number,
) {
  const totalWidth = count * barWidth + (count - 1) * gap;
  const startX = cx - totalWidth / 2;
  const phase = reducedMotion ? 0 : time;

  for (let index = 0; index < count; index += 1) {
    const centered = Math.abs(index - (count - 1) / 2) / ((count - 1) / 2 || 1);
    let amplitude: number;
    if (mode === "speaking") {
      const wave =
        0.35 +
        0.65 *
          Math.abs(
            Math.sin(phase * 12.4 + index * 1.67) *
              Math.cos(phase * 5.1 + index * 0.72),
          );
      amplitude = reducedMotion ? 0.45 : wave * (1 - centered * 0.35);
    } else if (mode === "listening") {
      amplitude = reducedMotion
        ? 0.2
        : 0.18 + 0.22 * Math.abs(Math.sin(phase * 4.2 + index * 0.9));
    } else if (mode === "thinking") {
      amplitude = 0;
    } else {
      amplitude = reducedMotion
        ? 0.16
        : 0.14 + 0.06 * Math.sin(phase * 1.6 + index * 0.5);
    }

    const height = Math.max(barWidth, maxHeight * amplitude);
    const x = startX + index * (barWidth + gap);
    ctx.globalAlpha = mode === "thinking" ? 0 : 1;
    ctx.fillStyle = mode === "listening" ? COLORS.accentSoft : COLORS.accent;
    roundRectPath(ctx, x, baseline - height / 2, barWidth, height, barWidth / 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFullFace(
  ctx: CanvasRenderingContext2D,
  time: number,
  mode: BrexaFaceMode,
  blink: number,
  reducedMotion: boolean,
) {
  const cx = BASE_W / 2;
  const cy = 190;
  const accent =
    mode === "thinking" ? COLORS.accentSoft : mode === "idle" ? "#7ad9ea" : COLORS.accent;

  ctx.clearRect(0, 0, BASE_W, BASE_H);

  // Antena
  const tipPulse =
    mode === "listening"
      ? 0.65 + 0.35 * Math.sin(time * 6)
      : mode === "thinking"
        ? 0.45 + 0.4 * Math.max(0, Math.sin(time * 4.5))
        : mode === "speaking"
          ? 0.7 + 0.3 * Math.sin(time * 9)
          : 0.55 + 0.15 * Math.sin(time * 2);
  ctx.strokeStyle = COLORS.podStroke;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 108);
  ctx.lineTo(cx, cy - 132);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.globalAlpha = reducedMotion ? 0.85 : tipPulse;
  ctx.beginPath();
  ctx.arc(cx, cy - 139, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(cx, cy - 139, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Telinga / pod samping
  for (const side of [-1, 1]) {
    const podX = cx + side * 150 - (side === 1 ? 0 : 20);
    const podY = cy - 34;
    roundRectPath(ctx, podX, podY, 20, 78, 9);
    ctx.fillStyle = COLORS.pod;
    ctx.fill();
    ctx.strokeStyle = COLORS.podStroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.globalAlpha =
      mode === "listening"
        ? 0.55 + 0.45 * Math.abs(Math.sin(time * 5 + (side === 1 ? 0 : 1)))
        : mode === "speaking"
          ? 0.6 + 0.4 * Math.abs(Math.sin(time * 8 + (side === 1 ? 0 : 0.8)))
          : 0.4;
    roundRectPath(ctx, podX + 7, podY + 16, 6, 46, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Kepala / helm
  const headGradient = ctx.createLinearGradient(0, cy - 108, 0, cy + 108);
  headGradient.addColorStop(0, COLORS.frameTop);
  headGradient.addColorStop(1, COLORS.frameBottom);
  chamferHead(ctx, cx, cy, 140, 108, 34);
  ctx.fillStyle = headGradient;
  ctx.fill();
  ctx.strokeStyle = COLORS.frameStroke;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Garis aksen helm
  ctx.strokeStyle = COLORS.frameInner;
  ctx.lineWidth = 1.5;
  chamferHead(ctx, cx, cy, 128, 96, 29);
  ctx.stroke();

  // Layar wajah
  const screenX = cx - 110;
  const screenY = cy - 78;
  const screenW = 220;
  const screenH = 160;
  ctx.save();
  roundRectPath(ctx, screenX, screenY, screenW, screenH, 28);
  ctx.fillStyle = COLORS.screen;
  ctx.fill();
  ctx.strokeStyle = COLORS.screenStroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  // Garis halus layar
  ctx.strokeStyle = "rgba(142, 234, 247, 0.06)";
  ctx.lineWidth = 1;
  for (let y = screenY + 10; y < screenY + screenH; y += 10) {
    ctx.beginPath();
    ctx.moveTo(screenX, y);
    ctx.lineTo(screenX + screenW, y);
    ctx.stroke();
  }

  // Sapuan pindai
  if (!reducedMotion && mode !== "idle") {
    const sweepY =
      screenY + ((time * (mode === "speaking" ? 90 : 55)) % (screenH + 40)) - 20;
    const sweep = ctx.createLinearGradient(0, sweepY - 18, 0, sweepY + 18);
    sweep.addColorStop(0, "rgba(142, 234, 247, 0)");
    sweep.addColorStop(0.5, "rgba(142, 234, 247, 0.12)");
    sweep.addColorStop(1, "rgba(142, 234, 247, 0)");
    ctx.fillStyle = sweep;
    ctx.fillRect(screenX, sweepY - 18, screenW, 36);
  }

  // Posisi pandang
  let lookX = 0;
  let lookY = 0;
  if (mode === "listening") {
    lookX = reducedMotion ? 0 : Math.sin(time * 1.8) * 5;
  } else if (mode === "thinking") {
    lookX = 8;
    lookY = -9 + (reducedMotion ? 0 : Math.sin(time * 2.4) * 2);
  } else if (mode === "idle") {
    lookX = reducedMotion ? 0 : Math.sin(time * 0.8) * 4;
    lookY = reducedMotion ? 0 : Math.sin(time * 0.6) * 2;
  }

  const eyeY = screenY + 56 + lookY;
  const eyeSpacing = 52;
  const eyeWidth = mode === "listening" ? 38 : 36;
  const baseEyeHeight = mode === "thinking" ? 44 : 48;
  const eyeHeight = Math.max(4, baseEyeHeight * (1 - blink * 0.94));

  // Alis
  const browOffsetY = mode === "listening" ? -6 : mode === "thinking" ? -3 : -2;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    const browCx = cx + side * eyeSpacing + lookX * 0.4;
    let tilt = 0;
    if (mode === "listening") tilt = side * -2;
    else if (mode === "thinking") tilt = side === 1 ? 7 : 0;
    else if (mode === "speaking" && !reducedMotion) {
      tilt = Math.sin(time * 10 + (side === 1 ? 0 : 0.6)) * 2;
    }
    const browY =
      eyeY - 36 + browOffsetY - (mode === "thinking" && side === 1 ? 4 : 0);
    ctx.beginPath();
    ctx.moveTo(browCx - 17, browY + tilt);
    ctx.lineTo(browCx + 17, browY - tilt);
    ctx.stroke();
  }

  // Mata
  for (const side of [-1, 1]) {
    const eyeX = cx + side * eyeSpacing + lookX;
    const width = side === 1 && mode === "thinking" ? eyeWidth - 4 : eyeWidth;
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = reducedMotion ? 8 : 18;
    ctx.fillStyle = accent;
    roundRectPath(
      ctx,
      eyeX - width / 2,
      eyeY - eyeHeight / 2,
      width,
      eyeHeight,
      15,
    );
    ctx.fill();
    ctx.restore();

    if (eyeHeight > 16) {
      // Kilau kecil di mata
      ctx.fillStyle = "rgba(5, 12, 18, 0.35)";
      roundRectPath(ctx, eyeX - width / 2 + 8, eyeY - eyeHeight / 2 + 8, 7, 12, 3.5);
      ctx.fill();
      if (mode === "listening") {
        ctx.fillStyle = "rgba(5, 12, 18, 0.5)";
        roundRectPath(
          ctx,
          eyeX - 4 + lookX * 0.6,
          eyeY - 12,
          8,
          24,
          4,
        );
        ctx.fill();
      }
    }
  }

  // Lampu pipi
  for (const side of [-1, 1]) {
    const cheekPulse =
      mode === "listening" || mode === "speaking"
        ? 0.45 + 0.4 * Math.abs(Math.sin(time * 6 + (side === 1 ? 0 : 1)))
        : 0.25;
    ctx.fillStyle = accent;
    ctx.globalAlpha = reducedMotion ? 0.3 : cheekPulse;
    ctx.beginPath();
    ctx.arc(cx + side * 82 + lookX * 0.3, screenY + 86, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Mulut
  const mouthY = screenY + 126;
  if (mode === "thinking") {
    for (let index = 0; index < 3; index += 1) {
      const dotPulse = reducedMotion
        ? 0.6
        : 0.25 + 0.75 * Math.max(0, Math.sin(time * 5 - index * 0.9));
      ctx.globalAlpha = dotPulse;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx + (index - 1) * 18, mouthY, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (mode === "idle") {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    const smileLift = reducedMotion ? 0 : Math.sin(time * 1.6) * 1.5;
    ctx.moveTo(cx - 24, mouthY - smileLift);
    ctx.quadraticCurveTo(cx, mouthY + 10 + smileLift, cx + 24, mouthY - smileLift);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Bingkai LED mulut
    ctx.fillStyle = "rgba(142, 234, 247, 0.08)";
    roundRectPath(ctx, cx - 48, mouthY - 19, 96, 38, 15);
    ctx.fill();
    drawMouthBars(
      ctx,
      cx,
      mouthY,
      time,
      mode,
      reducedMotion,
      7,
      7,
      5,
      30,
    );
  }

  ctx.restore();

  // Indikator status kecil di dagu layar
  ctx.fillStyle = mode === "listening" ? COLORS.alert : COLORS.idle;
  ctx.globalAlpha = reducedMotion
    ? 0.75
    : mode === "listening"
      ? 0.55 + 0.45 * Math.sin(time * 5)
      : 0.55;
  roundRectPath(ctx, cx - 16, cy + 94, 32, 4, 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawCompactFace(
  ctx: CanvasRenderingContext2D,
  time: number,
  mode: BrexaFaceMode,
  blink: number,
  reducedMotion: boolean,
) {
  const size = COMPACT_BASE;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const accent = mode === "thinking" ? COLORS.accentSoft : COLORS.accent;
  ctx.clearRect(0, 0, size, size);

  // Antena
  const tipY = cy - 44;
  const tipPulse =
    mode === "idle"
      ? 0.6
      : reducedMotion
        ? 0.85
        : 0.55 + 0.45 * Math.abs(Math.sin(time * (mode === "speaking" ? 9 : 5)));
  ctx.strokeStyle = COLORS.podStroke;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34);
  ctx.lineTo(cx, tipY + 5);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.globalAlpha = tipPulse;
  ctx.beginPath();
  ctx.arc(cx, tipY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Helm mini
  const gradient = ctx.createLinearGradient(0, cy - 36, 0, cy + 36);
  gradient.addColorStop(0, COLORS.frameTop);
  gradient.addColorStop(1, COLORS.frameBottom);
  chamferHead(ctx, cx, cy, 44, 36, 12);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = COLORS.frameStroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Layar
  const screenX = cx - 33;
  const screenY = cy - 25;
  const screenW = 66;
  const screenH = 50;
  ctx.save();
  roundRectPath(ctx, screenX, screenY, screenW, screenH, 12);
  ctx.fillStyle = COLORS.screen;
  ctx.fill();
  ctx.clip();

  const lookX =
    mode === "idle" && !reducedMotion ? Math.sin(time * 0.9) * 2 : 0;
  const lookY = mode === "thinking" ? -3 : 0;
  const eyeY = screenY + 17 + lookY;
  const eyeHeight = Math.max(3, 16 * (1 - blink * 0.94));
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = reducedMotion ? 3 : 7;
  for (const side of [-1, 1]) {
    roundRectPath(
      ctx,
      cx + side * 15 + lookX - 5.5,
      eyeY - eyeHeight / 2,
      11,
      eyeHeight,
      4.5,
    );
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  const mouthY = screenY + 39;
  if (mode === "thinking") {
    for (let index = 0; index < 3; index += 1) {
      const dot = reducedMotion
        ? 0.65
        : 0.25 + 0.75 * Math.max(0, Math.sin(time * 5 - index * 0.9));
      ctx.globalAlpha = dot;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx + (index - 1) * 8, mouthY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (mode === "idle" || mode === "listening") {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 9, mouthY);
    ctx.quadraticCurveTo(cx, mouthY + 5, cx + 9, mouthY);
    ctx.stroke();
  } else {
    drawMouthBars(ctx, cx, mouthY, time, mode, reducedMotion, 5, 3.4, 3, 13);
  }
  ctx.restore();
}

export default function BrexaFace({ mode, compact = false, className }: BrexaFaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    const onMotionChange = () => {
      reducedMotion = reducedMotionQuery.matches;
    };
    reducedMotionQuery.addEventListener("change", onMotionChange);

    const baseSize = compact ? COMPACT_BASE : BASE_W;
    const baseHeight = compact ? COMPACT_BASE : BASE_H;
    let cssWidth = 0;
    let cssHeight = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssWidth = Math.max(rect.width, 1);
      cssHeight = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = Math.max(1, Math.round(cssWidth * dpr));
      const nextHeight = Math.max(1, Math.round(cssHeight * dpr));
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    let frame = 0;
    const start = performance.now();
    let nextBlink = 2.4;
    let blinkStart = -1;

    const animate = (now: number) => {
      const time = (now - start) / 1000;
      if (time > nextBlink && blinkStart < 0) blinkStart = time;
      let blink = 0;
      if (blinkStart >= 0) {
        blink = clamp(1 - Math.abs((time - blinkStart - 0.1) / 0.1), 0, 1);
        if (time - blinkStart > 0.24) {
          blinkStart = -1;
          blink = 0;
          nextBlink = time + 2.8 + Math.random() * 2.8;
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(cssWidth / baseSize, cssHeight / baseHeight) * dpr;
      const offsetX = (canvas.width - baseSize * scale) / 2;
      const offsetY = (canvas.height - baseHeight * scale) / 2;
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      ctx.lineJoin = "round";

      const currentMode = modeRef.current;
      if (compact) {
        drawCompactFace(ctx, time, currentMode, blink, reducedMotion);
      } else {
        drawFullFace(ctx, time, currentMode, blink, reducedMotion);
      }
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      reducedMotionQuery.removeEventListener("change", onMotionChange);
    };
  }, [compact]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block" }}
      aria-hidden="true"
    />
  );
}
