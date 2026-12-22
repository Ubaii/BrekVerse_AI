"use client";

import {
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { RobotMotion, RobotSize } from "../../lib/preferences";
import { useTranslate } from "../../lib/i18n";

export type RobotEmotion =
  | "neutral"
  | "happy"
  | "thinking"
  | "surprised"
  | "sad"
  | "angry";

export type RobotIntent =
  | "roam"
  | "cursor"
  | "composer"
  | "attachment"
  | "explain"
  | "greeting"
  | "drag"
  | "laugh"
  | "pout";

export type ScreenPoint = { x: number; y: number };
export type RobotTapTarget = "head" | "belly";

type Props = {
  emotion: RobotEmotion;
  speaking: boolean;
  intent: RobotIntent;
  target: ScreenPoint | null;
  size: RobotSize;
  motion: RobotMotion;
  onTap: (target: RobotTapTarget) => void;
  onDrag: (target: ScreenPoint | null) => void;
  speechRef: MutableRefObject<HTMLParagraphElement | null>;
};

type Params = {
  sx: number; sy: number; happy: number; sad: number; angry: number;
  lookX: number; lookY: number; think: number; frown: number; mouthBase: number;
  r: number; g: number; b: number;
  armR: number; armL: number; tiltX: number; tiltZ: number; bob: number; shake: number;
};

const CYAN = [143, 246, 255];
const RED = [255, 126, 110];

const BASE: Params = {
  sx: 1, sy: 1, happy: 0, sad: 0, angry: 0, lookX: 0, lookY: 0, think: 0, frown: 0, mouthBase: 0,
  r: CYAN[0], g: CYAN[1], b: CYAN[2],
  armR: 0.12, armL: 0.12, tiltX: 0, tiltZ: 0, bob: 1, shake: 0,
};

const TARGETS: Record<RobotEmotion, Params> = {
  neutral: BASE,
  happy: { ...BASE, happy: 1, armR: 0.8, tiltZ: -0.08, tiltX: -0.05, bob: 1.6 },
  thinking: { ...BASE, sy: 0.92, lookX: 0.7, lookY: -0.7, think: 1, armR: 0.5, tiltZ: 0.12, tiltX: -0.1, bob: 0.8 },
  surprised: { ...BASE, sx: 1.2, sy: 1.3, mouthBase: 0.55, armR: 0.9, armL: 0.9, tiltX: -0.12 },
  sad: { ...BASE, sy: 0.9, sad: 1, lookY: 0.5, frown: 1, armR: 0, armL: 0, tiltX: 0.22, tiltZ: 0.06, bob: 0.5 },
  angry: { ...BASE, sy: 0.85, angry: 1, r: RED[0], g: RED[1], b: RED[2], armR: 0.35, armL: 0.35, tiltX: 0.08, bob: 1.2, shake: 1 },
};

const FW = 512;
const FH = 340;
const BG = "#03060c";
const FACE_SCALE = 3;

const ROBOT_SCALES: Record<RobotSize, number> = {
  small: 0.84,
  medium: 1,
  large: 1.16,
};

function drawFace(ctx: CanvasRenderingContext2D, f: Params, t: number, blink: number, mouth: number) {
  ctx.clearRect(0, 0, FW, FH);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, FW, FH, 64);
  ctx.clip();
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, FW, FH);

  const col = `rgb(${f.r | 0},${f.g | 0},${f.b | 0})`;
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = col;
  ctx.shadowBlur = 26;

  // Kurung sudut ala layar kamera
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 8;
  const m = 34, l = 34;
  for (const [x, y, dx, dy] of [[m, m, 1, 1], [FW - m, m, -1, 1], [m, FH - m, 1, -1], [FW - m, FH - m, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * l, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * l);
    ctx.stroke();
  }

  const eyeY = 150 + f.lookY * 22;
  const rx = 52 * f.sx;
  const ry = Math.max(64 * f.sy * (1 - blink * 0.93), 4);

  for (const side of [-1, 1]) {
    const cx = FW / 2 + side * 118 + f.lookX * 26;

    ctx.globalAlpha = 1 - f.happy;
    if (ctx.globalAlpha > 0.01) {
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = f.happy;
    if (ctx.globalAlpha > 0.01) {
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(cx, eyeY + 28, 50, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Kelopak: sedih (sisi luar turun) & marah (sisi dalam turun)
    ctx.shadowBlur = 0;
    ctx.fillStyle = BG;
    const outerX = cx + side * (rx + 10);
    const innerX = cx - side * (rx + 10);
    const topY = eyeY - ry - 10;
    if (f.sad > 0.02) {
      ctx.beginPath();
      ctx.moveTo(innerX, topY);
      ctx.lineTo(outerX, topY);
      ctx.lineTo(outerX, topY + ry * 1.3 * f.sad);
      ctx.fill();
    }
    if (f.angry > 0.02) {
      ctx.beginPath();
      ctx.moveTo(outerX, topY);
      ctx.lineTo(innerX, topY);
      ctx.lineTo(innerX, topY + ry * 1.45 * f.angry);
      ctx.fill();
    }
    ctx.fillStyle = col;
    ctx.shadowBlur = 26;
  }

  if (f.think > 0.05) {
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = f.think * (0.3 + 0.7 * Math.max(0, Math.sin(t * 4 - i * 0.9)));
      ctx.beginPath();
      ctx.arc(FW / 2 + (i - 1) * 34, 272, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (mouth > 0.04) {
    ctx.beginPath();
    ctx.ellipse(FW / 2, 268, 20 + mouth * 12, 5 + mouth * 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.frown > 0.05) {
    ctx.globalAlpha = f.frown;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(FW / 2, 300, 30, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export default function RobotScene({
  emotion,
  speaking,
  intent,
  target,
  size,
  motion,
  onTap,
  onDrag,
  speechRef,
}: Props) {
  const t = useTranslate();
  const mountRef = useRef<HTMLDivElement>(null);
  const hitTargetRef = useRef<HTMLButtonElement>(null);
  const hitTestRef = useRef<((x: number, y: number) => void) | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const live = useRef({ emotion, speaking, intent, target, size, motion, onTap });

  useEffect(() => {
    live.current = { emotion, speaking, intent, target, size, motion, onTap };
  }, [emotion, speaking, intent, target, size, motion, onTap]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    const screenPixels = window.innerWidth * window.innerHeight;
    const pixelCap = screenPixels > 2_600_000 ? 1.25 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelCap));
    let softwareRenderer = false;
    try {
      const gl = renderer.getContext();
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      const rendererName = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? "")
        : "";
      softwareRenderer = /swiftshader|llvmpipe|software/i.test(rendererName);
    } catch {
      softwareRenderer = false;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText =
      "width:100%;height:100%;display:block;pointer-events:none";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    camera.position.set(0, 0, 38);

    scene.add(new THREE.HemisphereLight(0xdfefff, 0x0a0f18, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 6, 7);
    const rim = new THREE.PointLight(0x4aa3ff, 55, 0, 2);
    rim.position.set(-6, 2, -3);
    const fill = new THREE.PointLight(0xffffff, 16, 0, 2);
    fill.position.set(2, -2, 6);
    scene.add(key, rim, fill);

    // ----- Material -----
    const white = new THREE.MeshPhysicalMaterial({
      color: 0xf7fafd, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, metalness: 0.04,
    });
    const grey = new THREE.MeshPhysicalMaterial({
      color: 0xd5dbe6, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.2, metalness: 0.08,
    });
    const blue = new THREE.MeshPhysicalMaterial({
      color: 0x6aa6ea, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.16,
    });
    const dark = new THREE.MeshPhysicalMaterial({
      color: 0x05070c, roughness: 0.1, clearcoat: 1, metalness: 0.35,
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xa9dcff, roughness: 0.05, metalness: 0, clearcoat: 1,
      transparent: true, opacity: 0.07,
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x8ff6ff });
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xa9f8ff });

    const sphere = (mat: THREE.Material, sx: number, sy: number, sz: number, w = 56, h = 36) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, w, h), mat);
      m.scale.set(sx, sy, sz);
      return m;
    };

    const root = new THREE.Group();
    scene.add(root);
    const raycaster = new THREE.Raycaster();
    const rayPoint = new THREE.Vector2();

    // ----- Kepala -----
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0);
    root.add(head);
    head.add(new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.7, 1.5, 12, 0.55), white));

    const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.3, 0.1, 10, 0.1), dark);
    bezel.position.z = 0.745;
    head.add(bezel);

    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = FW * FACE_SCALE;
    faceCanvas.height = FH * FACE_SCALE;
    const faceCtx = faceCanvas.getContext("2d")!;
    faceCtx.scale(FACE_SCALE, FACE_SCALE);
    const faceTex = new THREE.CanvasTexture(faceCanvas);
    faceTex.colorSpace = THREE.SRGBColorSpace;
    faceTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 1.72 * (FH / FW)),
      new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, toneMapped: false })
    );
    screen.position.z = 0.802;
    head.add(screen);

    const visor = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.18), glass);
    visor.position.z = 0.815;
    head.add(visor);

    for (const s of [-1, 1]) {
      const ear = sphere(blue, 0.3, 0.5, 0.5);
      ear.position.set(s * 1.2, 0, 0);
      head.add(ear);

      const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 14, 48), grey);
      earRing.position.set(s * 1.31, 0, 0);
      earRing.rotation.y = Math.PI / 2;
      head.add(earRing);

      const antenna = new THREE.Group();
      antenna.position.set(s * 0.95, 1.02, 0);
      antenna.rotation.z = s * -0.3;
      antenna.add(sphere(blue, 0.11, 0.48, 0.11, 32, 24));
      const tip = sphere(tipMat, 0.15, 0.15, 0.15, 24, 18);
      tip.position.y = 0.5;
      antenna.add(tip);
      head.add(antenna);
    }

    // ----- Badan -----
    const body = new THREE.Group();
    body.position.set(0, -1.1, 0);
    root.add(body);
    const SY = 1.15, SZ = 0.92, R = 0.86;
    body.add(sphere(grey, R, R * SY, R * SZ, 96, 64));
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 40, 0, Math.PI * 2, 0, 1.25),
      blue
    );
    cap.scale.set(R * 1.012, R * SY * 1.012, R * SZ * 1.012);
    body.add(cap);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.055, 18, 72), blue);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.34;
    body.add(collar);

    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 12, 56), grey);
    seam.rotation.x = Math.PI / 2;
    seam.position.y = -0.78;
    body.add(seam);

    const th = 0.88;
    const chestPos = new THREE.Vector3(0, R * SY * Math.cos(th), R * SZ * Math.sin(th));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 20, 48), blue);
    const chest = new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), glowMat);
    for (const o of [ring, chest]) {
      o.position.copy(chestPos);
      o.rotation.x = th - Math.PI / 2;
    }
    ring.position.z += 0.02;
    chest.position.z += 0.045;
    body.add(ring, chest);

    for (const [i, dx] of [-0.14, 0, 0.14].entries()) {
      const pip = sphere(i === 1 ? tipMat : blue, 0.035, 0.035, 0.035, 16, 12);
      pip.position.copy(chestPos).add(new THREE.Vector3(dx, -0.34, 0.06));
      body.add(pip);
    }

    // Cincin cahaya di bawah badan: memberi kesan Brexa sedang melayang.
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0x8ff6ff,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoverRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.028, 14, 96),
      hoverMat
    );
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.y = -2.16;
    root.add(hoverRing);

    // ----- Tangan -----
    const makeArm = (s: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * 1.12, -0.62, 0);
      const joint = sphere(dark, 0.17, 0.17, 0.17, 28, 20);
      const shoulder = sphere(blue, 0.34, 0.2, 0.3, 48, 32);
      shoulder.rotation.z = s * 0.3;
      const hand = sphere(grey, 0.2, 0.52, 0.2, 48, 32);
      hand.position.set(s * 0.1, -0.46, 0);
      hand.rotation.z = s * 0.22;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 14, 40), blue);
      cuff.position.set(s * 0.08, -0.24, 0);
      cuff.rotation.x = Math.PI / 2;
      pivot.add(joint, shoulder, hand, cuff);
      root.add(pivot);
      return pivot;
    };
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // ----- Interaksi & resize -----
    const pointer = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);

    const view = { width: 1, height: 1 };
    const resize = () => {
      const w = Math.max(mount.clientWidth, 1);
      const h = Math.max(mount.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.set(0, 0, 38);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      view.height = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.position.z;
      view.width = view.height * camera.aspect;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    hitTestRef.current = (clientX, clientY) => {
      const rect = mount.getBoundingClientRect();
      rayPoint.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(rayPoint, camera);
      const hit = raycaster.intersectObjects([head, body], true)[0];
      if (!hit) return;
      live.current.onTap(
        head.getObjectById(hit.object.id) ? "head" : "belly"
      );
    };

    // ----- Animasi -----
    const cur: Params = { ...BASE };
    let t = 0;
    let blink = 0;
    let faceAcc = 1;
    let nextBlink = 2;
    let hopT = 1;
    let hopAmp = 0;
    let pointAmt = 0;
    let laughAmount = 0;
    let poutAmount = 0;
    let currentScale = 1;
    let placed = false;
    let prevEmotion: RobotEmotion = live.current.emotion;
    let prevIntent: RobotIntent = live.current.intent;
    let nextRoamAt = 0;
    const flightPosition = new THREE.Vector3(0, 0, 0);
    const desired = new THREE.Vector3();
    const roam = new THREE.Vector3();
    const speechAnchor = new THREE.Vector3();
    const hitTopLeft = new THREE.Vector3();
    const hitBottomRight = new THREE.Vector3();
    let lastFrameTime = performance.now();
    let raf = 0;

    const toWorld = (point: ScreenPoint, out: THREE.Vector3) => {
      out.set((point.x - 0.5) * view.width, (0.5 - point.y) * view.height, 0);
      return out;
    };

    const chooseRoam = (scale: number) => {
      const bx = Math.max(1.5, view.width / 2 - 2.5 * scale);
      const by = Math.max(1.5, view.height / 2 - 3.0 * scale);
      if (view.width < 14) {
        roam.set(bx, (Math.random() * 2 - 1) * by, 0);
      } else {
        roam.set(
          (Math.random() * 2 - 1) * bx,
          (Math.random() * 2 - 1) * by,
          0
        );
      }
      const calm = live.current.motion === "calm" ? 1.9 : 1;
      nextRoamAt = t + (3.2 + Math.random() * 2.8) * calm;
    };

    const frame = () => {
      // Renderer software (tanpa GPU) memakai ~8 fps agar tidak membebani CPU.
      if (softwareRenderer) {
        raf = window.setTimeout(frame, 125) as unknown as number;
      } else {
        raf = requestAnimationFrame(frame);
      }
      const now = performance.now();
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      t += dt;
      const { emotion: emo, speaking: talk, intent: currentIntent, target: anchor } = live.current;
      const tgt = TARGETS[emo];
      const calmFactor = live.current.motion === "calm" ? 0.52 : 1;
      const viewportScale = clamp(view.width / 18, 0.54, 1);
      const targetScale = ROBOT_SCALES[live.current.size] * viewportScale;
      currentScale += (targetScale - currentScale) * (1 - Math.exp(-dt * 6));

      if (!placed) {
        flightPosition.set(view.width * 0.22, -view.height * 0.2, 0);
        roam.copy(flightPosition);
        nextRoamAt = t + 2.4;
        placed = true;
      }

      if (currentIntent !== prevIntent) {
        prevIntent = currentIntent;
        nextRoamAt = 0;
      }

      const marginX = 2.2 * currentScale;
      const marginY = 2.35 * currentScale;
      const maxX = Math.max(1.5, view.width / 2 - marginX);
      const maxY = Math.max(1.5, view.height / 2 - marginY);

      let speed = 0.9 * calmFactor;
      if (currentIntent === "cursor") {
        if (anchor) {
          toWorld(anchor, desired);
        } else {
          desired.set(
            pointer.x * view.width * 0.5 + 2.6,
            -pointer.y * view.height * 0.5 + 1.0,
            0
          );
        }
        desired.x = clamp(desired.x, -maxX, maxX);
        desired.y = clamp(desired.y, -maxY, maxY);
        speed = 3.2 * calmFactor;
      } else if (
        currentIntent === "composer" ||
        currentIntent === "attachment" ||
        currentIntent === "explain" ||
        currentIntent === "greeting"
      ) {
        if (anchor) {
          toWorld(anchor, desired);
        } else {
          desired.copy(flightPosition);
        }
        desired.x = clamp(desired.x, -maxX, maxX);
        desired.y = clamp(desired.y, -maxY, maxY);
        speed =
          (currentIntent === "explain"
            ? 1.8
            : currentIntent === "greeting"
              ? 2.1
              : 3.3) * calmFactor;
      } else if (currentIntent === "drag") {
        if (anchor) toWorld(anchor, desired);
        else desired.copy(flightPosition);
        desired.x = clamp(desired.x, -maxX, maxX);
        desired.y = clamp(desired.y, -maxY, maxY);
        speed = 7.5;
      } else if (currentIntent === "laugh" || currentIntent === "pout") {
        desired.copy(flightPosition);
        speed = 1.5 * calmFactor;
      } else {
        if (t >= nextRoamAt) chooseRoam(currentScale);
        desired.copy(roam);
        speed = 0.9 * calmFactor;
      }

      flightPosition.lerp(desired, 1 - Math.exp(-dt * speed));

      if (emo !== prevEmotion) {
        if (emo === "surprised" || emo === "happy") {
          hopT = 0;
          hopAmp = emo === "surprised" ? 1 : 0.5;
        }
        prevEmotion = emo;
      }

      const k = 1 - Math.exp(-dt * 9);
      for (const key of Object.keys(cur) as (keyof Params)[]) cur[key] += (tgt[key] - cur[key]) * k;

      const pointGoal = currentIntent === "cursor" ? 1 : 0;
      pointAmt += (pointGoal - pointAmt) * (1 - Math.exp(-dt * 9));
      const laughGoal = currentIntent === "laugh" ? 1 : 0;
      laughAmount += (laughGoal - laughAmount) * (1 - Math.exp(-dt * 5));
      const poutGoal = currentIntent === "pout" ? 1 : 0;
      poutAmount += (poutGoal - poutAmount) * (1 - Math.exp(-dt * 6));

      // Kedip
      nextBlink -= dt;
      if (nextBlink <= 0) {
        blink = 1;
        nextBlink = 2 + Math.random() * 3;
      }
      blink = Math.max(0, blink - dt * 7);
      const blinkAmt = Math.sin(blink * Math.PI);

      const fake = 0.25 + 0.75 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.1 + 1));
      const mouth = Math.max(cur.mouthBase, talk ? fake * 0.8 : 0);

      // Wajah digambar 30 fps; pergerakan badan tetap 60 fps.
      faceAcc += dt;
      if (faceAcc >= 1 / 30) {
        faceAcc = 0;
        drawFace(faceCtx, cur, t, blinkAmt, mouth);
        faceTex.needsUpdate = true;
      }

      // Hop (loncat kecil saat kaget / senang)
      hopT = Math.min(1, hopT + dt * 2.6);
      const hop = Math.sin(hopT * Math.PI) * 0.35 * hopAmp;

      const bob = cur.bob;
      const laugh = laughAmount;
      const pout = poutAmount;
      root.scale.setScalar(currentScale);
      root.position.set(
        flightPosition.x,
        flightPosition.y +
          Math.sin(t * 1.6 * bob) * 0.14 * calmFactor +
          hop +
          laugh * Math.abs(Math.sin(t * 11)) * 0.22 +
          0,
        flightPosition.z
      );

      const hitArea = hitTargetRef.current;
      if (hitArea) {
        hitTopLeft
          .set(
            root.position.x - 1.8 * currentScale,
            root.position.y + 2.4 * currentScale,
            root.position.z
          )
          .project(camera);
        hitBottomRight
          .set(
            root.position.x + 1.8 * currentScale,
            root.position.y - 2.6 * currentScale,
            root.position.z
          )
          .project(camera);
        const width = mount.clientWidth;
        const height = mount.clientHeight;
        const left = (hitTopLeft.x * 0.5 + 0.5) * width;
        const right = (hitBottomRight.x * 0.5 + 0.5) * width;
        const top = (-hitTopLeft.y * 0.5 + 0.5) * height;
        const bottom = (-hitBottomRight.y * 0.5 + 0.5) * height;
        hitArea.style.left = `${clamp(left - 8, 0, width - 1)}px`;
        hitArea.style.top = `${clamp(top - 8, 0, height - 1)}px`;
        hitArea.style.width = `${clamp(right - left + 16, 1, width)}px`;
        hitArea.style.height = `${clamp(bottom - top + 16, 1, height)}px`;
      }

      const robotPointerX = (root.position.x * 2) / view.width;
      const side = pointer.x < robotPointerX ? -1 : 1;
      const greet = currentIntent === "greeting" ? 1 : 0;

      // Saat marah (pout) Brexa menghadap depan, bukan menoleh ke samping.
      root.rotation.y =
        (Math.sin(t * 0.55) * 0.12 + pointer.x * (0.08 + 0.2 * pointAmt)) *
        (1 - pout * 0.88);
      root.rotation.z =
        Math.sin(t * 0.8) * 0.06 +
        Math.sin(t * 40) * 0.015 * cur.shake +
        laugh * Math.sin(t * 11) * 0.055 +
        Math.sin(t * 2.6) * 0.035 * greet +
        pout * Math.sin(t * 24) * 0.012;
      root.rotation.x = -pointer.y * 0.03 * pointAmt * (1 - pout) + pout * 0.035;

      head.position.y = 0.62 + Math.sin(t * 1.3 * bob + 1) * 0.06 * calmFactor;
      head.position.x = Math.sin(t * 38) * 0.02 * cur.shake;
      head.rotation.y =
        (Math.sin(t * 0.7) * 0.12 + pointer.x * (0.35 + 0.25 * pointAmt)) *
        (1 - pout * 0.92);
      head.rotation.x =
        cur.tiltX +
        pointer.y * 0.18 * (1 - pout * 0.75) +
        pout * 0.1 +
        (talk ? Math.sin(t * 5) * 0.035 : 0);
      head.rotation.z =
        cur.tiltZ +
        Math.sin(t * 0.9) * 0.03 +
        Math.sin(t * 2.4) * 0.06 * greet;

      body.rotation.y = head.rotation.y * 0.35;
      body.scale.set(1, 1, 1);

      // Tangan: raise 0..1 -> sudut, plus lambaian / gestur / tunjuk
      const wave =
        Math.sin(t * 9) * 0.28 * Math.max(0, cur.happy) +
        greet * Math.sin(t * 5.2) * 0.4;
      const gest = talk ? Math.sin(t * 4.2) * 0.12 : Math.sin(t * 1.4) * 0.05;
      const gestL = talk ? Math.sin(t * 4.2 + 1.5) * 0.1 : Math.sin(t * 1.4 + 1) * 0.05;
      const laughWiggle = laugh * Math.sin(t * 11) * 0.3;
      const pointLift = pointAmt * 1.85;
      const poutPull = pout * -1.05;
      armR.rotation.z =
        0.25 +
        cur.armR * 2.3 +
        wave +
        gest +
        laughWiggle +
        (side > 0 ? pointLift : 0) +
        poutPull;
      armL.rotation.z = -(
        0.25 +
        Math.max(cur.armL, 0.55 * greet) * 2.3 +
        gestL +
        laughWiggle +
        greet * Math.sin(t * 5.2 + 1.4) * 0.3 +
        (side < 0 ? pointLift : 0) +
        poutPull
      );

      // Cincin bawah ikut berdenyut seperti pendorong anti-gravitasi.
      hoverRing.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06);
      hoverMat.opacity = Math.max(
        0,
        (0.16 + 0.1 * Math.sin(t * 2 + 0.6)) * (1 - pout * 0.45)
      );
      hoverMat.color.setRGB(
        cur.r / 255,
        cur.g / 255,
        cur.b / 255,
        THREE.SRGBColorSpace
      );

      // Tombol dada ikut warna & berdenyut
      glowMat.color.setRGB(cur.r / 255, cur.g / 255, cur.b / 255, THREE.SRGBColorSpace);
      const pulseScale = 1 + Math.sin(t * 3) * 0.08;
      chest.scale.setScalar(pulseScale);

      const speech = speechRef.current;
      if (speech) {
        const width = mount.clientWidth;
        const height = mount.clientHeight;
        speechAnchor
          .set(
            root.position.x + 2 * currentScale,
            root.position.y + 2.3 * currentScale,
            0
          )
          .project(camera);
        const left = (speechAnchor.x * 0.5 + 0.5) * width;
        const top = (-speechAnchor.y * 0.5 + 0.5) * height;
        speech.style.left = `${clamp(left + 16, 10, Math.max(10, width - speech.offsetWidth - 10))}px`;
        speech.style.top = `${clamp(top - 10, speech.offsetHeight + 10, Math.max(10, height - 10))}px`;
      }

      renderer.render(scene, camera);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(raf);
      ro.disconnect();
      hitTestRef.current = null;
      window.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      [white, grey, blue, dark, glass, glowMat, tipMat, hoverMat].forEach((m) => m.dispose());
      faceTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [speechRef]);

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - (rect.left + rect.width / 2),
      offsetY: event.clientY - (rect.top + rect.height / 2),
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (!drag.moved) {
      const distance = Math.hypot(
        event.clientX - drag.startX,
        event.clientY - drag.startY,
      );
      if (distance < 4) return;
      drag.moved = true;
      setIsDragging(true);
    }

    onDrag({
      x: (event.clientX - drag.offsetX) / Math.max(window.innerWidth, 1),
      y: (event.clientY - drag.offsetY) / Math.max(window.innerHeight, 1),
    });
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (drag.moved) {
      onDrag(null);
      setIsDragging(false);
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    dragRef.current = null;
  };

  return (
    <div
      ref={mountRef}
      style={{ width: "100%", height: "100%", position: "relative", pointerEvents: "none" }}
    >
      <button
        ref={hitTargetRef}
        type="button"
        aria-label={t("Geser Brexa dengan mouse, atau sentuh untuk melihat reaksinya")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClick={(event) => {
          event.stopPropagation();
          if (suppressClickRef.current) return;
          hitTestRef.current?.(event.clientX, event.clientY);
        }}
        style={{
          position: "absolute",
          zIndex: 1,
          padding: 0,
          border: 0,
          background: "transparent",
          opacity: 0,
          pointerEvents: "auto",
          cursor: isDragging ? "grabbing" : "grab",
          touchAction: "none",
        }}
      />
    </div>
  );
}
