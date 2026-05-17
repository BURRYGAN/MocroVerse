import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Html, AdaptiveDpr, AdaptiveEvents } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { useScrollProgress } from "../hooks/useScrollProgress";

/* -------------------------------------------------------------------------- */
/*  Math                                                                       */
/* -------------------------------------------------------------------------- */

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

// The eight spaceship pieces, in assembly order. `start`/`end` are scroll
// progress windows (0..1) over the full page.
const PIECES = [
  {
    id: 1,
    geo: "sphere",
    startPos: [0, 15, 0],
    finalPos: [0, 0, 0],
    finalRot: [0, 0, 0],
    scale: [3, 0.8, 1.2],
    color: "#1a1a3e",
    emissive: "#2a0a4a",
    emissiveIntensity: 0.5,
    start: 0.0,
    end: 0.15,
    side: "left",
    icon: "🚀",
    title: "Gaming Universe",
    text: "MocroVerse — the complete gaming universe.",
  },
  {
    id: 2,
    geo: "box",
    startPos: [-15, 2, 0],
    finalPos: [-2, -0.2, 0],
    finalRot: [0, 0, -0.3],
    scale: [2.5, 0.1, 1.5],
    color: "#0f3460",
    emissive: "#0a1f3a",
    emissiveIntensity: 0.35,
    start: 0.15,
    end: 0.28,
    side: "right",
    icon: "📰",
    title: "Social Feed",
    text: "Share your gaming moments with the community.",
  },
  {
    id: 3,
    geo: "box",
    startPos: [15, 2, 0],
    finalPos: [2, -0.2, 0],
    finalRot: [0, 0, 0.3],
    scale: [2.5, 0.1, 1.5],
    color: "#0f3460",
    emissive: "#0a1f3a",
    emissiveIntensity: 0.35,
    start: 0.28,
    end: 0.4,
    side: "left",
    icon: "🎬",
    title: "Clip Sharing",
    text: "Go viral with your best highlights.",
  },
  {
    id: 4,
    geo: "sphere",
    startPos: [0, 0, 15],
    finalPos: [1.2, 0.3, 0.5],
    finalRot: [0, 0, 0],
    scale: [0.6, 0.5, 0.5],
    color: "#06b6d4",
    emissive: "#0891b2",
    emissiveIntensity: 0.7,
    start: 0.4,
    end: 0.52,
    side: "right",
    icon: "💬",
    title: "Real-Time Chat",
    text: "Instant messaging powered by WebSockets.",
  },
  {
    id: 5,
    geo: "cylinder",
    startPos: [-8, -8, 0],
    finalPos: [-1.8, -0.5, -0.4],
    finalRot: [Math.PI / 2, 0, 0],
    scale: [0.25, 0.8, 0.25],
    color: "#7c3aed",
    emissive: "#5b21b6",
    emissiveIntensity: 0.9,
    start: 0.52,
    end: 0.63,
    side: "left",
    icon: "🎯",
    title: "Looking For Group",
    text: "Find your perfect squad instantly.",
  },
  {
    id: 6,
    geo: "cylinder",
    startPos: [8, -8, 0],
    finalPos: [1.8, -0.5, -0.4],
    finalRot: [Math.PI / 2, 0, 0],
    scale: [0.25, 0.8, 0.25],
    color: "#7c3aed",
    emissive: "#5b21b6",
    emissiveIntensity: 0.9,
    start: 0.63,
    end: 0.73,
    side: "right",
    icon: "🏆",
    title: "Tournaments",
    text: "Compete and become a legend.",
  },
  {
    id: 7,
    geo: "cylinder",
    startPos: [0, -15, 0],
    finalPos: [0, 0.6, 0],
    finalRot: [0, 0, 0],
    scale: [0.05, 1.2, 0.05],
    color: "#f59e0b",
    emissive: "#d97706",
    emissiveIntensity: 0.7,
    start: 0.73,
    end: 0.83,
    side: "left",
    icon: "🤖",
    title: "MocroBot AI",
    text: "Your Gemini-powered gaming assistant.",
  },
  {
    id: 8,
    geo: "sphere",
    startPos: [0, 0, -15],
    finalPos: [0, 0, -0.8],
    finalRot: [0, 0, 0],
    scale: [0.45, 0.45, 0.45],
    color: "#a855f7",
    emissive: "#7c3aed",
    emissiveIntensity: 3,
    start: 0.83,
    end: 1.0,
    side: "right",
    icon: "🚀",
    title: "MocroVerse",
    text: "Your universe is complete.",
  },
];

// Ambient asteroids — generated once at module load so Math.random() never
// runs during render (React's purity rule forbids that).
const ASTEROIDS = Array.from({ length: 15 }, () => ({
  position: [
    (Math.random() - 0.5) * 32,
    (Math.random() - 0.5) * 22,
    (Math.random() - 0.5) * 10 - 7,
  ],
  scale: Math.random() * 0.35 + 0.12,
  rot: [
    Math.random() * 0.4 + 0.04,
    Math.random() * 0.4 + 0.04,
    Math.random() * 0.4 + 0.04,
  ],
}));

// A backward-tapering cone of points for the engine exhaust trail.
const TRAIL = (() => {
  const n = 120;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    const t = Math.random();
    const spread = 0.22 * (1 + t * 2.4);
    arr[i * 3] = (Math.random() - 0.5) * spread;
    arr[i * 3 + 1] = (Math.random() - 0.5) * spread;
    arr[i * 3 + 2] = -t * 3.2;
  }
  return arr;
})();

const STYLES = `
.dv-panel { transition: opacity .55s ease; }
.dv-dot { transition: background .3s ease, box-shadow .3s ease, transform .3s ease; }
.dv-dot.dv-on {
  background: #a855f7;
  box-shadow: 0 0 12px rgba(168,85,247,.95);
  transform: scale(1.65);
}
`;

/* -------------------------------------------------------------------------- */
/*  3D — scene pieces                                                           */
/* -------------------------------------------------------------------------- */

function PieceGeometry({ kind }) {
  if (kind === "box") return <boxGeometry args={[1, 1, 1]} />;
  if (kind === "cylinder") return <cylinderGeometry args={[1, 1, 1, 24]} />;
  return <sphereGeometry args={[1, 32, 32]} />;
}

function Asteroids() {
  const refs = useRef([]);
  useFrame((_, delta) => {
    for (let i = 0; i < ASTEROIDS.length; i += 1) {
      const m = refs.current[i];
      if (!m) continue;
      m.rotation.x += delta * ASTEROIDS[i].rot[0];
      m.rotation.y += delta * ASTEROIDS[i].rot[1];
      m.rotation.z += delta * ASTEROIDS[i].rot[2];
    }
  });
  return ASTEROIDS.map((a, i) => (
    <mesh
      key={i}
      ref={(el) => {
        refs.current[i] = el;
      }}
      position={a.position}
      scale={a.scale}
    >
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color="#15151f"
        roughness={1}
        metalness={0.2}
        flatShading
      />
    </mesh>
  ));
}

function EngineTrails({ progressRef }) {
  const left = useRef(null);
  const right = useRef(null);
  useFrame((state) => {
    const p = progressRef.current;
    const base = clamp01((p - 0.6) / 0.14) * 0.85;
    const flicker = 0.7 + Math.sin(state.clock.elapsedTime * 13) * 0.3;
    const op = base * flicker;
    if (left.current) left.current.material.opacity = op;
    if (right.current) right.current.material.opacity = op;
  });
  return (
    <>
      <points ref={left} position={[-1.8, -0.5, -1]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[TRAIL, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.08}
          color="#a855f7"
          transparent
          opacity={0}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <points ref={right} position={[1.8, -0.5, -1]}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[TRAIL, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.08}
          color="#06b6d4"
          transparent
          opacity={0}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </>
  );
}

function SpaceshipAssembly({ progressRef }) {
  const ship = useRef(null);
  const meshes = useRef([]);
  const panels = useRef([]);

  useFrame((state, delta) => {
    const progress = progressRef.current;

    for (let i = 0; i < PIECES.length; i += 1) {
      const piece = PIECES[i];
      const mesh = meshes.current[i];
      if (mesh) {
        const pp = clamp01((progress - piece.start) / (piece.end - piece.start));
        const e = easeOutCubic(pp);
        const tx = piece.finalPos[0] * e + piece.startPos[0] * (1 - e);
        const ty = piece.finalPos[1] * e + piece.startPos[1] * (1 - e);
        const tz = piece.finalPos[2] * e + piece.startPos[2] * (1 - e);
        mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, tx, 0.1);
        mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, ty, 0.1);
        mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, tz, 0.1);
        mesh.material.opacity = THREE.MathUtils.lerp(
          mesh.material.opacity,
          e,
          0.12
        );
        // Brief emissive flash as the piece snaps into place.
        const bump =
          e > 0.78 ? Math.sin(clamp01((e - 0.78) / 0.22) * Math.PI) * 2.4 : 0;
        mesh.material.emissiveIntensity = piece.emissiveIntensity + bump;
      }

      const panel = panels.current[i];
      if (panel) {
        const next = i < PIECES.length - 1 ? PIECES[i + 1].start : 1.01;
        const mid = piece.start + (piece.end - piece.start) * 0.55;
        panel.style.opacity = progress >= mid && progress < next ? "1" : "0";
      }
    }

    if (ship.current && progress > 0.95) {
      ship.current.rotation.y += delta * 0.18;
      ship.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.08;
    }
  });

  return (
    <>
      <group ref={ship}>
        {PIECES.map((p, i) => (
          <mesh
            key={p.id}
            ref={(el) => {
              meshes.current[i] = el;
            }}
            position={p.startPos}
            rotation={p.finalRot}
            scale={p.scale}
          >
            <PieceGeometry kind={p.geo} />
            <meshStandardMaterial
              color={p.color}
              emissive={p.emissive}
              emissiveIntensity={p.emissiveIntensity}
              metalness={0.9}
              roughness={0.15}
              transparent
              opacity={0}
            />
          </mesh>
        ))}
        <EngineTrails progressRef={progressRef} />
      </group>

      {PIECES.map((p, i) => (
        <Html
          key={p.id}
          position={p.side === "left" ? [-4.6, 1.3, 0] : [4.6, 1.3, 0]}
          center
          distanceFactor={9}
        >
          <div
            ref={(el) => {
              panels.current[i] = el;
            }}
            className="dv-panel pointer-events-none"
            style={{ opacity: 0 }}
          >
            <div className="w-64 rounded-xl border border-purple-500/50 bg-black/60 p-4 backdrop-blur-md">
              <div className="text-2xl">{p.icon}</div>
              <h3 className="mt-1 text-lg font-bold text-white">{p.title}</h3>
              <p className="mt-1 text-sm text-gray-300">{p.text}</p>
              <div className="mt-3 h-1 rounded bg-gradient-to-r from-purple-500 to-cyan-500" />
            </div>
          </div>
        </Html>
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Progress indicator (HTML overlay)                                           */
/* -------------------------------------------------------------------------- */

function ProgressIndicator({ progressRef }) {
  const dots = useRef([]);
  const pct = useRef(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = progressRef.current;
      for (let i = 0; i < PIECES.length; i += 1) {
        const d = dots.current[i];
        if (d) d.classList.toggle("dv-on", p >= PIECES[i].start);
      }
      if (pct.current) {
        pct.current.textContent = `${Math.round(p * 100)}% assembled`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progressRef]);

  return (
    <div className="fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
      <div className="flex flex-col items-center gap-3 rounded-full border border-white/10 bg-black/40 px-2 py-3 backdrop-blur-md">
        {PIECES.map((p, i) => (
          <span
            key={p.id}
            ref={(el) => {
              dots.current[i] = el;
            }}
            className="dv-dot h-2.5 w-2.5 rounded-full bg-white/20"
          />
        ))}
      </div>
      <span
        ref={pct}
        className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-widest text-purple-300"
      >
        0% assembled
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                       */
/* -------------------------------------------------------------------------- */

export default function DiscoverScene() {
  const progress = useScrollProgress();

  return (
    <div className="relative -mx-4 -my-6 bg-[#05050f] text-white md:mx-0">
      <style>{STYLES}</style>

      <Canvas
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 0,
          pointerEvents: "none",
        }}
        dpr={[1, 2]}
        camera={{ position: [0, 0, 8], fov: 60 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={["#05050f"]} />
        <ambientLight intensity={0.3} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#7c3aed" />
        <pointLight position={[-10, -10, -10]} intensity={0.8} color="#06b6d4" />
        <pointLight position={[0, 0, 5]} intensity={2} color="#a855f7" />
        <Stars
          radius={100}
          depth={50}
          count={5000}
          factor={4}
          saturation={0}
          fade
          speed={1}
        />
        <Asteroids />
        <SpaceshipAssembly progressRef={progress} />
        <EffectComposer>
          <Bloom
            luminanceThreshold={0.2}
            luminanceSmoothing={0.9}
            intensity={1.25}
            mipmapBlur
          />
        </EffectComposer>
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
      </Canvas>

      <ProgressIndicator progressRef={progress} />

      <div className="relative z-10">
        {/* Hero */}
        <section className="flex h-screen items-center justify-center px-6 text-center">
          <div>
            <h1 className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-6xl font-black text-transparent md:text-8xl">
              MOCROVERSE
            </h1>
            <p className="mt-4 text-lg text-gray-300 md:text-xl">
              Scroll to build your universe 🚀
            </p>
            <div className="mt-8 animate-bounce text-3xl text-purple-400">
              ↓
            </div>
          </div>
        </section>

        {/* Assembly scroll zone — transparent, drives the 3D animation */}
        <section style={{ height: "600vh" }} aria-hidden />

        {/* Complete reveal */}
        <section className="flex min-h-screen items-center justify-center px-6 py-20 text-center">
          <div className="rounded-3xl border border-purple-500/30 bg-black/55 p-10 backdrop-blur-md">
            <h2 className="text-4xl font-black md:text-6xl">
              Your Universe is{" "}
              <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                Complete
              </span>{" "}
              🚀
            </h2>
            <p className="mt-4 text-gray-300">
              Eight systems online. Ready for launch.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to="/"
                className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-7 py-3 font-bold text-white transition hover:scale-105"
                style={{ boxShadow: "0 0 35px rgba(124,58,237,0.6)" }}
              >
                Enter MocroVerse
              </Link>
              <button
                type="button"
                onClick={() =>
                  window.scrollTo({ top: 0, behavior: "smooth" })
                }
                className="rounded-xl border border-purple-400/50 px-7 py-3 font-semibold text-purple-100 transition hover:border-purple-400 hover:bg-purple-500/10"
              >
                Explore Features
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
