import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "../hooks/useTheme";

/**
 * Spiral-galaxy particle field for /auth.
 *
 * 2 500 particles laid out across 4 spiral branches, with the radius
 * biased toward the centre (Math.pow(rand, 2.4)) so the bulge is dense
 * and the outer arms are sparse. Per-particle colours lerp through
 *
 *     #ffffff  →  #7c3aed  →  #a855f7  →  #06b6d4
 *
 * with 5 % pure-colour "star" sparkles picked at random from the same
 * palette. AdditiveBlending makes overlapping particles brighten the
 * core naturally, and a soft circular sprite texture turns the default
 * square gl_POINTS into round stars.
 *
 * The whole thing spins slowly on Y; cursor X smoothly leans the disc
 * on Z. A window-level pointermove listener is used (not R3F's
 * state.mouse) because the wrapping LoginBackground div is
 * pointer-events:none — the form on top still needs to receive events.
 */

/** Soft-glow circular sprite — built once on the client via a 64×64
 *  canvas radial gradient. */
function createSpriteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0.0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.5)");
  grad.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function Galaxy({ isLight }) {
  const groupRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  // ─ Geometry seed (lazy useState so react-hooks/purity is happy) ─
  // Theme-driven palette so the same galaxy reads correctly on either
  // canvas: bright magenta→cyan additive on near-black for dark mode,
  // dark slate→violet with normal blending on near-white for light mode.
  const [{ positions, colors }] = useState(() => {
    const COUNT = 2500;
    const BRANCHES = 4;
    const MAX_RADIUS = 5;
    const SPIN = 1.15;

    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);

    // Two palettes — dark mode original, light mode dark inks.
    const cIn = new THREE.Color(isLight ? "#1e293b" : "#ffffff");
    const cMid1 = new THREE.Color(isLight ? "#5b21b6" : "#7c3aed");
    const cMid2 = new THREE.Color(isLight ? "#7c3aed" : "#a855f7");
    const cOut = new THREE.Color(isLight ? "#0e7490" : "#06b6d4");
    const tmp = new THREE.Color();
    const palette = [cIn, cMid1, cMid2, cOut];

    for (let i = 0; i < COUNT; i += 1) {
      const i3 = i * 3;

      // Centre-biased radius → dense bulge, sparse outer arms.
      const radius = Math.pow(Math.random(), 2.4) * MAX_RADIUS;
      const branchAngle = ((i % BRANCHES) / BRANCHES) * Math.PI * 2;
      const spinAngle = radius * SPIN;

      // Random offset perpendicular to the arm. The offset grows a
      // little with radius so the outer arms scatter wider than the bulge.
      const radial = 0.18 + radius * 0.04;
      const rxSign = Math.random() < 0.5 ? -1 : 1;
      const rzSign = Math.random() < 0.5 ? -1 : 1;
      const rx = Math.pow(Math.random(), 3) * radial * rxSign;
      const rz = Math.pow(Math.random(), 3) * radial * rzSign;

      // Y bulge — fat near the centre, near-flat at the rim.
      const yScale = (1 - radius / MAX_RADIUS) * 0.7 + 0.04;
      const ry =
        (Math.random() * 2 - 1) * Math.pow(Math.random(), 2) * yScale;

      positions[i3] = Math.cos(branchAngle + spinAngle) * radius + rx;
      positions[i3 + 1] = ry;
      positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + rz;

      // Three-stop colour ramp across radius.
      const t = radius / MAX_RADIUS;
      if (t < 0.3) tmp.copy(cIn).lerp(cMid1, t / 0.3);
      else if (t < 0.7) tmp.copy(cMid1).lerp(cMid2, (t - 0.3) / 0.4);
      else tmp.copy(cMid2).lerp(cOut, (t - 0.7) / 0.3);

      // 5 % pure-colour sparkles drawn from the palette.
      if (Math.random() < 0.05) {
        tmp.copy(palette[Math.floor(Math.random() * palette.length)]);
      }

      colors[i3] = tmp.r;
      colors[i3 + 1] = tmp.g;
      colors[i3 + 2] = tmp.b;
    }

    return { positions, colors };
  });

  const [sprite] = useState(createSpriteTexture);

  // Window-level cursor tracking — R3F's state.mouse is dead when the
  // wrapping div has pointer-events:none (and it must, so the form on
  // top still receives clicks). Window pointermove fires regardless.
  useEffect(() => {
    const handle = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", handle);
    return () => window.removeEventListener("pointermove", handle);
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const { x: mx, y: my } = mouseRef.current;

    // Slow continuous spin around Y.
    groupRef.current.rotation.y = t * 0.055;

    // Smooth lean — cursor X tilts the disc on Z. A whisper of cursor-Y
    // tilt on X for subtle depth; spec only asks for left/right, but a
    // small vertical response keeps the parallax alive without fighting
    // the lean.
    const targetZ = mx * 0.32;
    const targetX = -my * 0.12;
    groupRef.current.rotation.z +=
      (targetZ - groupRef.current.rotation.z) * 0.05;
    groupRef.current.rotation.x +=
      (targetX - groupRef.current.rotation.x) * 0.05;
  });

  return (
    <group ref={groupRef}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          // Light mode uses NormalBlending so dark particles paint visibly
          // over the white canvas (additive blending on white just stays
          // white — particles vanish). Slightly higher opacity in light
          // because normal blend doesn't accumulate like additive does.
          size={0.08}
          sizeAttenuation
          vertexColors
          map={sprite}
          alphaMap={sprite}
          opacity={isLight ? 0.72 : 0.6}
          depthWrite={false}
          transparent
          blending={isLight ? THREE.NormalBlending : THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

export default function LoginScene3D() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  // Transparent Canvas in light so the underlying bg-app shows through;
  // opaque black in dark. `key={isLight}` forces a fresh Canvas + material
  // when the user flips themes — blending mode is fixed at creation, and
  // Canvas gl options likewise can't be hot-swapped.
  return (
    <Canvas
      key={isLight ? "light" : "dark"}
      camera={{ position: [0, 2, 8], fov: 60 }}
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        alpha: isLight,
        powerPreference: "low-power",
      }}
      style={{ background: "transparent" }}
    >
      {!isLight && <color attach="background" args={["#000000"]} />}
      <Galaxy isLight={isLight} />
    </Canvas>
  );
}
