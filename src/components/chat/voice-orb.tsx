"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type VoiceOrbProps = {
  active: boolean;
  speaking: boolean;
};

export default function VoiceOrb({ active, speaking }: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activityRef = useRef({ active, speaking });

  useEffect(() => {
    activityRef.current = { active, speaking };
  }, [active, speaking]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.z = 5.2;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const orb = new THREE.Group();
    scene.add(orb);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 64, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0x70d9ee,
        metalness: 0.42,
        roughness: 0.18,
        transmission: 0.28,
        thickness: 0.8,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        emissive: 0x075b76,
        emissiveIntensity: 0.42,
      }),
    );
    orb.add(core);

    const innerCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x8ff1ff,
        transparent: true,
        opacity: 0.48,
      }),
    );
    orb.add(innerCore);

    const rings: THREE.Mesh[] = [];
    for (let index = 0; index < 3; index += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.13 + index * 0.12, 0.009, 8, 120),
        new THREE.MeshBasicMaterial({
          color: index === 1 ? 0x93f1ff : 0x318eae,
          transparent: true,
          opacity: 0.62 - index * 0.1,
        }),
      );
      ring.rotation.set(0.8 + index * 0.72, index * 0.52, 0.24);
      orb.add(ring);
      rings.push(ring);
    }

    const light = new THREE.PointLight(0x61dff8, 2.4, 8);
    light.position.set(-1.6, 1.5, 2.4);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x547b9b, 1.4));

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const clock = new THREE.Clock();
    let frame = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = Math.max(bounds.width, 1);
      height = Math.max(bounds.height, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const animate = () => {
      const time = clock.getElapsedTime();
      const { active: isActive, speaking: isSpeaking } = activityRef.current;
      const intensity = isSpeaking ? 1.12 : isActive ? 1.06 : 1;
      const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 2.1) * 0.025;
      orb.scale.setScalar(pulse * intensity);
      orb.rotation.y = reducedMotion ? 0 : time * 0.12;
      orb.rotation.x = reducedMotion ? 0 : Math.sin(time * 0.34) * 0.06;
      rings.forEach((ring, index) => {
        if (!reducedMotion) ring.rotation.z += 0.0015 * (index + 1);
      });
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full"
      aria-hidden="true"
    />
  );
}
