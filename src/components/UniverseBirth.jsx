import { Component, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { useTheme } from "../hooks/useTheme";

/**
 * UniverseBirth — a real 3D universe being born for the Discover hero.
 *
 * Narrative arc (timed off the Canvas's clock.elapsedTime):
 *
 *   0.00 → 0.40s : singularity sphere grows at the origin.
 *   0.40 → 0.60s : it pulses, gathering energy.
 *   0.60 → 0.78s : DETONATION. Sphere expands ~10× and fades to nothing.
 *   0.60 → 1.50s : 3500 GPU particles burst outward radially. Shader boosts
 *                   brightness with exp(-bangT) so the flash reads as a
 *                   single intense pulse, not a slow fade.
 *   1.00 → 2.50s : galactic bulge fades in at the center — a warm glowing
 *                   sphere that becomes the heart of the new galaxy.
 *   1.50 → 3.50s : THE KEY MOVE. Particles morph from their radial-explosion
 *                   positions into a 4-arm logarithmic spiral via mix() in
 *                   the vertex shader. The cosmic dust "finds its orbit."
 *   3.50s →      : galaxy is stable. Slow rotation accumulates via a
 *                   uGalaxyRotation uniform whose rate decays with uEnergy
 *                   so the steady state calms into a quiet, near-still glow.
 *
 * Camera arc — cinematic 3-stage:
 *   0.0 → 1.5s : close to the singularity, slight sway for parallax.
 *   1.5 → 4.0s : pulls back and tilts up to reveal the disc from above.
 *   4.0s →     : slow orbit around the galactic core at distance.
 *
 * AdditiveBlending makes overlapping particles brighten the bulge naturally.
 * The Bloom pass amplifies high-luminance pixels — the detonation flash
 * first, then the bulge and the hottest particles. UniverseBoundary swallows
 * WebGL/shader errors so the surrounding DOM hero still renders.
 *
 * Accessibility: prefersReducedMotion() returns null before anything mounts.
 */

const PARTICLE_COUNT = 4000;
const BANG_DELAY = 0.6;
const ARM_COUNT = 4;
const SPIRAL_TIGHTNESS = 0.55;
const GALAXY_R_MIN = 0.6;
const GALAXY_R_MAX = 5.5;

/* ── shaders ─────────────────────────────────────────────────────── */

const VERT = /* glsl */ `
  uniform float uTime;
  // uEnergy decays from 1.0 → ~0.2 as the universe settles. UI/UX Pro Max:
  // "Infinite animations are distracting; use for loading indicators only."
  uniform float uEnergy;
  // Accumulated rotation angle of the galaxy disc. Incremented in JS at a
  // rate proportional to uEnergy, so rotation slows as the universe calms
  // but the disc's orientation persists — never snaps back.
  uniform float uGalaxyRotation;

  attribute vec3 aVelocity;
  attribute vec3 aGalaxyPos;
  attribute float aSeed;
  attribute float aSize;

  varying float vSeed;
  varying float vBrightness;

  void main() {
    vSeed = aSeed;

    float bangT = max(0.0, uTime - ${BANG_DELAY.toFixed(2)});

    // ---- Phase A : radial explosion --------------------------------
    // Particles ease outward from origin toward aVelocity. Exponential
    // ease — fast at first, asymptotically approaching the final offset.
    float expand = 1.0 - exp(-bangT * 1.8);
    vec3 explosionPos = aVelocity * expand;

    // ---- Phase B : galaxy disc -------------------------------------
    // aGalaxyPos is each particle's pre-baked position on a 4-arm spiral.
    // Rotate the whole disc around Y by the accumulated uGalaxyRotation.
    float gca = cos(uGalaxyRotation);
    float gsa = sin(uGalaxyRotation);
    vec3 galaxyPos = vec3(
      aGalaxyPos.x * gca - aGalaxyPos.z * gsa,
      aGalaxyPos.y,
      aGalaxyPos.x * gsa + aGalaxyPos.z * gca
    );

    // ---- Morph A → B between t=1.5s and t=3.5s ---------------------
    // smoothstep makes the transition feel deliberate — the burst slows,
    // then particles glide into their orbits. Both endpoints are still
    // moving during the morph (expansion is asymptoting; galaxy is
    // rotating), which gives the path a natural curve.
    float morphPhase = smoothstep(1.5, 3.5, bangT);
    vec3 pos = mix(explosionPos, galaxyPos, morphPhase);

    // Settled stars read slightly smaller — visual cue that the chaos
    // has resolved into a structured disc.
    float sizeScale = mix(1.0, 0.72, morphPhase);

    // ---- Brightness -------------------------------------------------
    // Steady twinkle (amplitude decays with energy) + huge detonation
    // flash that decays in ~1s. After morph, give the spiral arms an
    // extra brightness boost so they stand out against the bulge.
    float twinkleAmp = 0.45 * uEnergy + 0.05;
    vBrightness = 0.5 + twinkleAmp * sin(uTime * 2.5 + aSeed * 6.2831);
    vBrightness *= 1.0 + 7.0 * exp(-bangT * 3.5);
    vBrightness *= mix(1.0, 1.15, morphPhase);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    // Perspective-correct point size — closer particles read bigger.
    gl_PointSize = aSize * sizeScale * (320.0 / -mvPosition.z);
  }
`;

const FRAG_DARK = /* glsl */ `
  varying float vSeed;
  varying float vBrightness;

  void main() {
    // Soft circular alpha — turns the default square gl_POINTS into a star.
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.0, d);

    // Palette: magenta→cyan gradient, then a band of white sparkles, then
    // a top 8% rose tier. Rose #F43F5E is the MocroVerse CTA accent from
    // the UI/UX Pro Max design system — pulling it into the cosmic dust
    // keeps the universe on-brand.
    vec3 magenta = vec3(0.91, 0.47, 0.98);
    vec3 cyan    = vec3(0.40, 0.81, 0.93);
    vec3 white   = vec3(1.0);
    vec3 rose    = vec3(0.96, 0.25, 0.37);
    vec3 col = mix(magenta, cyan, vSeed);
    col = mix(col, white, smoothstep(0.75, 0.92, vSeed));
    col = mix(col, rose,  smoothstep(0.92, 1.00, vSeed));

    col *= vBrightness;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Light-mode fragment shader — inverts the visual: dark ink particles
// dispersing on a clean white canvas. Colour comes from MocroVerse brand
// hues at their darker shades (violet-800, slate-800, rose-800) so the
// particles tint the bg without blowing it out. Used with NormalBlending
// in light mode (additive blending only brightens; on white it'd erase).
const FRAG_LIGHT = /* glsl */ `
  varying float vSeed;
  varying float vBrightness;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    // Slightly tighter falloff so each dot reads as a crisp ink mark
    // instead of a soft glow (which would lose definition on white).
    float alpha = smoothstep(0.5, 0.05, d);

    // Inverted palette — dark inks that paint visibly on white.
    vec3 violet = vec3(0.36, 0.12, 0.69);   // violet-800 #5b21b6
    vec3 slate  = vec3(0.12, 0.16, 0.26);   // slate-800  #1e293b
    vec3 ink    = vec3(0.06, 0.09, 0.16);   // slate-900  #0f172a (deepest)
    vec3 rose   = vec3(0.62, 0.07, 0.22);   // rose-800   #9f1239
    vec3 col = mix(violet, slate, vSeed);
    col = mix(col, ink,  smoothstep(0.75, 0.92, vSeed));
    col = mix(col, rose, smoothstep(0.92, 1.00, vSeed));

    // Twinkle reduces the alpha (rather than brightness): brighter
    // particles in dark mode become more-opaque particles in light.
    // Clamp to keep them visible even at the trough of the twinkle.
    float a = alpha * (0.55 + 0.45 * clamp(vBrightness, 0.4, 1.5));
    gl_FragColor = vec4(col, a);
  }
`;

/* ── geometry attributes ─────────────────────────────────────────── */

/**
 * Per-particle attributes, built once via useState's lazy initializer
 * (useMemo would re-evaluate Math.random under react-hooks/purity).
 *
 *   position   : (0,0,0) — they all spawn from the singularity
 *   aVelocity  : 3D direction × speed for the radial explosion phase
 *   aGalaxyPos : final position on a 4-arm logarithmic spiral
 *   aSeed      : random [0,1] driving colour + twinkle phase
 *   aSize      : base point size in screen units
 */
function useBangAttributes() {
  return useState(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const galaxyPos = new Float32Array(PARTICLE_COUNT * 3);
    const seeds = new Float32Array(PARTICLE_COUNT);
    const sizes = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // ---- Explosion velocity : uniform direction on a sphere -------
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const r2 = Math.sqrt(1 - u * u);
      const speed = 2.2 + Math.random() * 4.5;
      velocities[i * 3 + 0] = r2 * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = u * speed * 0.45;
      velocities[i * 3 + 2] = r2 * Math.sin(theta) * speed;

      // ---- Galaxy position : 4-arm logarithmic spiral ---------------
      // Bias the radius distribution toward the bulge with pow(r, 1.3)
      // so the center is denser than the outer arms — like a real disc
      // galaxy. Each particle gets an arm index; angle is the arm's
      // base direction plus a spiral twist proportional to radius.
      const radius =
        GALAXY_R_MIN +
        Math.pow(Math.random(), 1.3) * (GALAXY_R_MAX - GALAXY_R_MIN);
      const armIdx = i % ARM_COUNT;
      const armBase = (armIdx / ARM_COUNT) * Math.PI * 2;
      const scatter = (Math.random() - 0.5) * 0.55;
      const angle = armBase + radius * SPIRAL_TIGHTNESS + scatter;
      // Disc thickness — exponentially thinner toward the outer arms,
      // plus a tiny perpendicular jitter so the arms aren't paper-thin.
      const thickness =
        (Math.random() - 0.5) * 0.35 * Math.exp(-radius * 0.35);

      galaxyPos[i * 3 + 0] = radius * Math.cos(angle);
      galaxyPos[i * 3 + 1] = thickness;
      galaxyPos[i * 3 + 2] = radius * Math.sin(angle);

      seeds[i] = Math.random();
      sizes[i] = 1.2 + Math.random() * 3.0;
    }
    return { positions, velocities, galaxyPos, seeds, sizes };
  })[0];
}

/* ── scene pieces ────────────────────────────────────────────────── */

function BigBangParticles({ isLight }) {
  const matRef = useRef();
  const { positions, velocities, galaxyPos, seeds, sizes } =
    useBangAttributes();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEnergy: { value: 1.0 },
      uGalaxyRotation: { value: 0 },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (!matRef.current) return;
    const u = matRef.current.uniforms;
    u.uTime.value += delta;

    // Energy decays from 1.0 toward 0.2 starting ~1.5s after mount.
    // The twinkle amplitude and galaxy rotation rate both scale with
    // energy, so the universe calms into a near-still steady state.
    const t = u.uTime.value;
    const target = 0.2;
    u.uEnergy.value =
      target + (1 - target) * Math.exp(-Math.max(0, t - 1.5) * 0.45);

    // Galaxy rotation accumulates at a rate proportional to energy —
    // fast during formation, asymptotically slow once settled. Never
    // snaps because we accumulate the angle rather than recomputing it.
    u.uGalaxyRotation.value += delta * 0.18 * u.uEnergy.value;
  });

  // Theme-driven shader + blending. In light mode we want NormalBlending
  // because AdditiveBlending against white just sums to white (invisible).
  // The fragment shader uses dark inks so each particle paints visibly on
  // the warm-white canvas underneath. The `key={isLight}` forces a fresh
  // material when the user flips themes — blending mode is fixed at
  // material creation, so we can't toggle it on the same instance.
  return (
    <points key={isLight ? "light" : "dark"}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aVelocity" args={[velocities, 3]} />
        <bufferAttribute attach="attributes-aGalaxyPos" args={[galaxyPos, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={VERT}
        fragmentShader={isLight ? FRAG_LIGHT : FRAG_DARK}
        transparent
        depthWrite={false}
        blending={isLight ? THREE.NormalBlending : THREE.AdditiveBlending}
      />
    </points>
  );
}

/** Singularity at the origin — grows, holds, then detonates and vanishes.
 *  Light mode: a deep-slate "ink drop" that pulls inward then erupts. Dark
 *  mode: the original white-hot core. */
function SingularityCore({ isLight }) {
  const meshRef = useRef();
  const matRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    let scale;
    let opacity;

    if (t < 0.4) {
      // gather — grow from 0 to 0.6 radius
      scale = (t / 0.4) * 0.6;
      opacity = 1;
    } else if (t < BANG_DELAY) {
      // hold with a fast tremor — energy building
      scale = 0.6 + Math.sin((t - 0.4) * 30) * 0.06;
      opacity = 1;
    } else if (t < BANG_DELAY + 0.18) {
      // detonation — expand fast, fade out
      const k = (t - BANG_DELAY) / 0.18;
      scale = 0.6 + k * 10;
      opacity = 1 - k;
    } else {
      scale = 0;
      opacity = 0;
    }

    if (meshRef.current) meshRef.current.scale.setScalar(Math.max(0.001, scale));
    if (matRef.current) matRef.current.opacity = opacity;
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshBasicMaterial
        ref={matRef}
        color={isLight ? "#0f172a" : "#ffffff"}
        transparent
      />
    </mesh>
  );
}

/** Galactic bulge — the dense core of the new galaxy. Fades in after the
 *  singularity vanishes and settles into a stable orb with a gentle pulse
 *  and slow rotation. In dark mode it's a warm glowing star-cluster
 *  (bloom amplifies it). In light mode it's a softer slate cloud that
 *  reads as a dense ink concentration on white — slightly more
 *  translucent so it doesn't look like a solid blob. */
function GalacticBulge({ isLight }) {
  const meshRef = useRef();
  const matRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Fade in from t=1.0 → t=2.5s
    const fadeIn = Math.max(0, Math.min(1, (t - 1.0) / 1.5));
    // Gentle breathing pulse + slow rotation for life
    const pulse = 1.0 + Math.sin(t * 0.9) * 0.05;
    const baseScale = 0.42 * pulse * fadeIn;

    if (meshRef.current) {
      meshRef.current.scale.setScalar(Math.max(0.001, baseScale));
      meshRef.current.rotation.y = t * 0.05;
    }
    if (matRef.current) {
      matRef.current.opacity = (isLight ? 0.55 : 0.92) * fadeIn;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshBasicMaterial
        ref={matRef}
        color={isLight ? "#1e293b" : "#fff4d4"}
        transparent
      />
    </mesh>
  );
}

/** Three-stage cinematic camera:
 *    0.0 → 1.5s : close to the singularity, slight sway for parallax.
 *    1.5 → 4.0s : pulls back and tilts up to reveal the disc from above.
 *    4.0s →     : slow orbit around the galactic core at distance.
 *  The orbit speed decays via the same exponential as uEnergy so the
 *  steady state is nearly still (still has subtle motion, not a freeze). */
function CinematicCamera() {
  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // Phase blend : 0 = close to action, 1 = galaxy reveal angle.
    const reveal = smoothstep01((t - 1.5) / 2.5);
    // Orbit motion gates in on top of reveal, and slows as energy decays.
    const orbitEnergy = 0.2 + 0.8 * Math.exp(-Math.max(0, t - 1.5) * 0.4);

    // Close-up : near origin, parallax sway
    const closeX = Math.sin(t * 0.08) * 0.7;
    const closeY = Math.cos(t * 0.05) * 0.35;
    const closeZ = 6.0;

    // Galaxy view : 10 units out, tilted 3.5 units above the disc plane,
    // slowly orbiting (rate * orbitEnergy → asymptotically slow).
    const orbitAngle = t * 0.06 * orbitEnergy;
    const galaxyR = 10;
    const galaxyX = Math.sin(orbitAngle) * galaxyR;
    const galaxyY = 3.5;
    const galaxyZ = Math.cos(orbitAngle) * galaxyR;

    const cam = state.camera;
    cam.position.x = closeX + (galaxyX - closeX) * reveal;
    cam.position.y = closeY + (galaxyY - closeY) * reveal;
    cam.position.z = closeZ + (galaxyZ - closeZ) * reveal;
    cam.lookAt(0, 0, 0);
  });
  return null;
}

// Tiny smoothstep helper — GLSL has it built in, JS does not.
function smoothstep01(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

/* ── boundary + entry ────────────────────────────────────────────── */

/** Swallow WebGL/shader failures so the rest of the hero still renders. */
class UniverseBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

/** Read prefers-reduced-motion once on mount. UI/UX Pro Max flags this as
 *  HIGH severity (Motion Sensitivity / Reduced Motion). The upstream
 *  Discover route already short-circuits to a static fallback when the
 *  preference is set, but the guard belongs here too — if this component
 *  is ever rendered outside that gate, we still must not run an immersive
 *  3D animation against the user's accessibility setting. */
function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function UniverseBirth() {
  // Read theme via context so the universe re-renders when the user flips
  // light/dark mid-page. The page bg shows through the transparent Canvas,
  // so simply flipping the data-theme on <html> already swaps the backdrop
  // from dark navy to the warm white #FAFAFA palette — the shader changes
  // here handle the particles, singularity, bulge, and bloom on top.
  const { theme } = useTheme();
  const isLight = theme === "light";

  if (prefersReducedMotion()) return null;

  return (
    <UniverseBoundary>
      <div className="pointer-events-none absolute inset-0">
        <Canvas
          camera={{ position: [0, 0, 6.0], fov: 60 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          dpr={[1, 1.5]}
          style={{ background: "transparent" }}
        >
          <CinematicCamera />
          <SingularityCore isLight={isLight} />
          <GalacticBulge isLight={isLight} />
          <BigBangParticles isLight={isLight} />
          {/* Bloom is dark-mode only. On white it'd brighten everything to
              white (additive glow on a white canvas = invisible particles
              + washed-out highlights). The crisp ink-particle look in light
              mode needs no postprocessing — leaving the composer out also
              skips the framebuffer copy entirely, saving GPU. */}
          {!isLight && (
            <EffectComposer>
              <Bloom
                intensity={1.45}
                luminanceThreshold={0.16}
                luminanceSmoothing={0.7}
                mipmapBlur
              />
            </EffectComposer>
          )}
        </Canvas>
      </div>
    </UniverseBoundary>
  );
}
