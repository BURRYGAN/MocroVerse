import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, AdaptiveDpr, AdaptiveEvents } from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
} from "@react-three/postprocessing";
import * as THREE from "three";
import { useScrollProgress } from "../hooks/useScrollProgress";

useGLTF.preload("/models/spaceship.glb");

/* -------------------------------------------------------------------------- */
/*  Math                                                                       */
/* -------------------------------------------------------------------------- */

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

// Material theme per part role (the spec's MocroVerse palette).
const ROLE_MAT = {
  hull: { color: "#7c3aed", emissive: "#4c1d95", emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.2 },
  panel: { color: "#0f172a", emissive: "#1e1b4b", emissiveIntensity: 0.12, metalness: 0.95, roughness: 0.05 },
  glass: { color: "#0e7490", emissive: "#06b6d4", emissiveIntensity: 0.6, metalness: 0.9, roughness: 0, transparent: true, opacity: 0.75 },
  engineCyan: { color: "#06b6d4", emissive: "#06b6d4", emissiveIntensity: 3, metalness: 0, roughness: 0 },
  enginePurple: { color: "#a855f7", emissive: "#7c3aed", emissiveIntensity: 3, metalness: 0, roughness: 0 },
  fence: { color: "#1e1b4b", emissive: "#312e81", emissiveIntensity: 0.2, metalness: 1, roughness: 0.1 },
};

// The 11 mesh parts, in GLB traversal order. `dir` is the world-space
// offset each part flies in from; `range` is its scroll-progress window.
const PARTS = [
  { role: "hull", dir: [-12, 3, 0], range: [0.0, 0.1] },
  { role: "panel", dir: [0, 15, 0], range: [0.1, 0.19] },
  { role: "panel", dir: [12, -3, 0], range: [0.19, 0.28] },
  { role: "panel", dir: [0, -15, 0], range: [0.28, 0.37] },
  { role: "panel", dir: [-12, -3, 5], range: [0.37, 0.46] },
  { role: "panel", dir: [8, 8, -8], range: [0.46, 0.55] },
  { role: "panel", dir: [-8, 8, 8], range: [0.55, 0.64] },
  { role: "glass", dir: [0, 0, 15], range: [0.64, 0.72] },
  { role: "engineCyan", dir: [0, -12, -8], range: [0.72, 0.78] },
  { role: "enginePurple", dir: [-8, -8, -8], range: [0.78, 0.83] },
  { role: "fence", dir: [8, -8, -8], range: [0.83, 0.88] },
];

const CARDS = [
  { icon: "🚀", num: 1, title: "Gaming Universe", desc: "The ultimate platform built for Moroccan gamers. All in one place.", stat: "Est. 2025", side: "left", range: [0.02, 0.1] },
  { icon: "📰", num: 2, title: "Social Feed", desc: "Share clips, posts and your best moments with 10,000+ players.", stat: "50K+ posts", side: "right", range: [0.1, 0.19] },
  { icon: "💬", num: 3, title: "Real-Time Chat", desc: "WebSocket powered instant messaging. Talk to your squad in under 50ms.", stat: "<50ms latency", side: "left", range: [0.19, 0.28] },
  { icon: "🎯", num: 4, title: "Looking For Group", desc: "Find perfect teammates for ranked. Filter by game, rank and availability.", stat: "1K+ active squads", side: "right", range: [0.28, 0.37] },
  { icon: "🏆", num: 5, title: "Tournaments", desc: "Compete in organized tournaments. Prove you are the best in Morocco.", stat: "500+ tournaments", side: "left", range: [0.37, 0.46] },
  { icon: "👥", num: 6, title: "Friend System", desc: "Build your squad. Send requests, chat privately and game together.", stat: "25K+ friendships", side: "right", range: [0.46, 0.55] },
  { icon: "🤖", num: 7, title: "MocroBot AI", desc: "Gemini-powered gaming assistant. Get strategies and tips instantly.", stat: "Powered by Gemini", side: "left", range: [0.55, 0.64] },
  { icon: "🎮", num: 8, title: "Join the Community", desc: "10,000+ Moroccan gamers already playing. Your universe awaits.", stat: "10K+ players", side: "right", range: [0.64, 0.88] },
];

// Star + trail point pools — built once so Math.random() stays out of render.
function makeStars(n, spread) {
  const a = new Float32Array(n * 3);
  for (let i = 0; i < a.length; i += 1) a[i] = (Math.random() - 0.5) * spread;
  return a;
}
const STARS_FAR = makeStars(3500, 150);
const STARS_NEAR = makeStars(1500, 110);

const TRAIL_COUNT = 280;
const TRAIL_SEED = (() => {
  const a = new Float32Array(TRAIL_COUNT * 3);
  for (let i = 0; i < TRAIL_COUNT; i += 1) {
    a[i * 3] = (Math.random() - 0.5) * 0.4;
    a[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
    a[i * 3 + 2] = -Math.random() * 4;
  }
  return a;
})();

const STYLES = `
.dv-card { transition: opacity .7s ease, transform .7s ease; }
.dv-dot { transition: all .35s ease; }
`;

/* -------------------------------------------------------------------------- */
/*  3D — spaceship                                                              */
/* -------------------------------------------------------------------------- */

function EngineTrail({ progressRef, position }) {
  const ref = useRef(null);
  const positions = useMemo(() => TRAIL_SEED.slice(), []);

  useFrame((_, delta) => {
    const pts = ref.current;
    if (!pts) return;
    const arr = pts.geometry.attributes.position.array;
    const step = delta * 3.2;
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      arr[i * 3 + 2] -= step;
      if (arr[i * 3 + 2] < -5) {
        arr[i * 3] = (Math.random() - 0.5) * 0.4;
        arr[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
        arr[i * 3 + 2] = 0;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;
    const p = progressRef.current;
    pts.material.opacity = clamp01((p - 0.5) / 0.12) * 0.7;
  });

  return (
    <points ref={ref} position={position}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.09}
        color="#a855f7"
        transparent
        opacity={0}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function SpaceshipModel({ progressRef }) {
  const { scene } = useGLTF("/models/spaceship.glb");
  const shipGroup = useRef(null);
  const meshes = useRef([]);

  // Centre + scale the model to ~7 units (computed from the assembled scene).
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = 7 / Math.max(size.x, size.y, size.z);
    return { scale: s, offset: [-center.x * s, -center.y * s, -center.z * s] };
  }, [scene]);

  // Collect the 11 meshes and recolour each by its part role.
  useEffect(() => {
    const list = [];
    scene.traverse((o) => {
      if (o.isMesh) list.push(o);
    });
    meshes.current = list;
    const created = [];
    list.forEach((mesh, i) => {
      const part = PARTS[i];
      if (!part) return;
      const cfg = ROLE_MAT[part.role];
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(cfg.color),
        emissive: new THREE.Color(cfg.emissive),
        emissiveIntensity: cfg.emissiveIntensity,
        metalness: cfg.metalness,
        roughness: cfg.roughness,
        transparent: !!cfg.transparent,
        opacity: cfg.opacity ?? 1,
      });
      const old = mesh.material;
      mesh.material = mat;
      if (old && old.dispose) old.dispose();
      mesh.position.set(0, 0, 0);
      created.push(mat);
    });
    return () => {
      // Leave the cached scene assembled for any future remount.
      list.forEach((m) => m.position.set(0, 0, 0));
      created.forEach((m) => m.dispose());
    };
  }, [scene]);

  useFrame((state, delta) => {
    const progress = progressRef.current;
    const t = state.clock.elapsedTime;
    const inv = 1 / fit.scale;
    const list = meshes.current;

    for (let i = 0; i < list.length && i < PARTS.length; i += 1) {
      const mesh = list[i];
      const part = PARTS[i];
      const [ps, pe] = part.range;
      const raw = clamp01((progress - ps) / (pe - ps));
      const eased = easeOutBack(raw);
      const k = 1 - eased;
      mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, part.dir[0] * inv * k, 0.12);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, part.dir[1] * inv * k, 0.12);
      mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, part.dir[2] * inv * k, 0.12);

      const base = ROLE_MAT[part.role].emissiveIntensity;
      let e = base;
      // Snap flash as the part locks in.
      if (raw > 0.85) {
        e += Math.sin(clamp01((raw - 0.85) / 0.15) * Math.PI) * 2.4;
      }
      // Engine pulse once assembled.
      if (progress > 0.88 && (part.role === "engineCyan" || part.role === "enginePurple")) {
        e = 3 + Math.sin(t * 4) * 1;
      }
      if (mesh.material) mesh.material.emissiveIntensity = e;
    }

    if (shipGroup.current && progress > 0.88) {
      shipGroup.current.position.y = Math.sin(t * 0.8) * 0.05;
      shipGroup.current.rotation.y += delta * 0.3;
      shipGroup.current.rotation.x = Math.sin(t * 0.4) * 0.05;
    }
  });

  return (
    <group ref={shipGroup}>
      <group scale={fit.scale} position={fit.offset}>
        <primitive object={scene} />
      </group>
      <EngineTrail progressRef={progressRef} position={[-1.3, -1.5, -2.4]} />
      <EngineTrail progressRef={progressRef} position={[1.3, -1.5, -2.4]} />
    </group>
  );
}

function StarField() {
  const ref = useRef(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.02;
  });
  return (
    <group ref={ref}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[STARS_FAR, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.08} color="#ffffff" transparent opacity={0.6} sizeAttenuation />
      </points>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[STARS_NEAR, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.13} color="#cdd6ff" transparent opacity={0.9} sizeAttenuation />
      </points>
    </group>
  );
}

function OrbitLight() {
  const ref = useRef(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.x = Math.sin(state.clock.elapsedTime * 0.5) * 8;
    ref.current.position.z = Math.cos(state.clock.elapsedTime * 0.5) * 8;
  });
  return <pointLight ref={ref} position={[8, 4, 0]} intensity={2} color="#a855f7" />;
}

function CameraRig({ progressRef }) {
  const camera = useThree((s) => s.camera);
  const target = useRef(new THREE.Vector3(0, 2, 10));
  useFrame(() => {
    const p = progressRef.current;
    const tg = target.current;
    if (p < 0.3) {
      tg.set(0, 2, 10);
    } else if (p < 0.6) {
      tg.set(Math.sin(p * Math.PI * 2) * 3, 2 + Math.sin(p * Math.PI) * 1, 10);
    } else if (p < 0.85) {
      tg.set(0, 2, 10 - ((p - 0.6) / 0.25) * 5);
    } else {
      const k = clamp01((p - 0.85) / 0.15);
      tg.set(0, 2 + k * 3, 5 + k * 10);
    }
    camera.position.lerp(tg, 0.02);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/* -------------------------------------------------------------------------- */
/*  HTML overlay                                                                */
/* -------------------------------------------------------------------------- */

function Overlay({ progressRef }) {
  const cardRefs = useRef([]);
  const dotRefs = useRef([]);
  const lineRef = useRef(null);
  const pctRef = useRef(null);
  const launchRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = progressRef.current;
      for (let i = 0; i < CARDS.length; i += 1) {
        const c = CARDS[i];
        const card = cardRefs.current[i];
        if (card) {
          const on = p >= c.range[0] && p < c.range[1];
          card.style.opacity = on ? "1" : "0";
          card.style.transform = on
            ? "translateY(-50%) translateX(0)"
            : `translateY(-50%) translateX(${c.side === "left" ? -60 : 60}px)`;
        }
        const dot = dotRefs.current[i];
        if (dot) dot.classList.toggle("dv-dot-on", p >= c.range[0]);
      }
      const assembled = Math.min(1, p / 0.88);
      if (lineRef.current) {
        lineRef.current.style.height = `${assembled * 100}%`;
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${Math.round(assembled * 100)}% assembled 🔧`;
      }
      if (launchRef.current) {
        launchRef.current.style.width = `${clamp01((p - 0.88) / 0.12) * 100}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progressRef]);

  return (
    <div className="relative z-10">
      {/* Hero */}
      <section className="flex h-screen flex-col items-center justify-center px-6 text-center">
        <div className="bg-gradient-to-r from-purple-400 via-fuchsia-300 to-cyan-400 bg-clip-text text-7xl font-black leading-none tracking-tighter text-transparent sm:text-8xl md:text-[120px]">
          MOCRO
        </div>
        <div className="bg-gradient-to-r from-cyan-400 via-blue-300 to-purple-400 bg-clip-text text-7xl font-black leading-none tracking-tighter text-transparent sm:text-8xl md:text-[120px]">
          VERSE
        </div>
        <p className="mt-8 text-xl uppercase tracking-widest text-gray-400 md:text-2xl">
          ✦ Scroll to assemble your universe ✦
        </p>
        <div className="mt-12 flex animate-bounce flex-col items-center gap-2">
          <div className="h-16 w-px bg-gradient-to-b from-purple-500 to-transparent" />
          <div className="text-sm tracking-widest text-purple-400">SCROLL</div>
        </div>
      </section>

      {/* Assembly scroll zone — transparent, drives the 3D animation */}
      <section style={{ height: "600vh" }} aria-hidden />

      {/* Reveal */}
      <section className="flex h-[50vh] items-center justify-center px-6 text-center">
        <h2
          className="animate-pulse text-4xl font-black md:text-6xl"
          style={{ textShadow: "0 0 40px rgba(168,85,247,0.8)" }}
        >
          ⚡ ASSEMBLY COMPLETE
        </h2>
      </section>

      {/* Launch */}
      <section className="flex h-[50vh] items-center justify-center px-6 text-center">
        <div className="rounded-3xl border border-purple-500/30 bg-black/55 p-10 backdrop-blur-md">
          <h2 className="text-3xl font-black md:text-5xl">
            🚀 LAUNCHING INTO THE{" "}
            <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
              VERSE
            </span>
          </h2>
          <div className="mx-auto mt-6 h-2 w-72 overflow-hidden rounded-full bg-gray-800">
            <div
              ref={launchRef}
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-500"
              style={{ width: "0%" }}
            />
          </div>
          <Link
            to="/"
            className="mt-8 inline-block rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 text-lg font-bold text-white transition hover:scale-105"
            style={{ boxShadow: "0 0 40px rgba(124,58,237,0.6)" }}
          >
            Enter MocroVerse →
          </Link>
        </div>
      </section>

      {/* Feature cards — fixed to viewport edges, shown by scroll */}
      {CARDS.map((c, i) => (
        <div
          key={c.num}
          ref={(el) => {
            cardRefs.current[i] = el;
          }}
          className="dv-card pointer-events-none fixed top-1/2 z-10 w-80 rounded-3xl border border-purple-500/30 bg-black/40 p-8 backdrop-blur-2xl xl:w-96"
          style={{
            opacity: 0,
            transform: `translateY(-50%) translateX(${c.side === "left" ? -60 : 60}px)`,
            boxShadow: "0 0 60px rgba(124,58,237,0.15)",
            ...(c.side === "left" ? { left: "3rem" } : { right: "3rem" }),
          }}
        >
          <div className="flex items-center gap-3">
            <span className="text-4xl">{c.icon}</span>
            <span className="text-xs font-bold uppercase tracking-widest text-purple-400">
              0{c.num} / 08
            </span>
          </div>
          <h3 className="mt-4 text-2xl font-bold text-white">{c.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-300">{c.desc}</p>
          <div className="mt-4 inline-block rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            {c.stat}
          </div>
        </div>
      ))}

      {/* Progress sidebar */}
      <div className="fixed right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        <div className="relative flex flex-col items-center gap-3">
          <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-gray-700" />
          <div
            ref={lineRef}
            className="absolute left-1/2 top-0 w-0.5 -translate-x-1/2 bg-gradient-to-b from-purple-500 to-cyan-400"
            style={{ height: "0%" }}
          />
          {CARDS.map((c, i) => (
            <span
              key={c.num}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              className="dv-dot relative z-10 h-2 w-2 rounded-full bg-gray-700"
            />
          ))}
        </div>
        <span
          ref={pctRef}
          className="mt-2 whitespace-nowrap text-[10px] font-bold tracking-widest text-purple-300"
        >
          0% assembled 🔧
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                       */
/* -------------------------------------------------------------------------- */

export default function DiscoverScene() {
  const progress = useScrollProgress();
  const caOffset = useMemo(() => new THREE.Vector2(0.0008, 0.0008), []);

  return (
    <div className="relative -mx-4 -my-6 overflow-x-hidden bg-[#05050f] text-white md:mx-0">
      <style>{`${STYLES}\n.dv-dot-on { width: 1rem; height: 1rem; background: #a855f7; box-shadow: 0 0 15px #a855f7; }`}</style>

      <Canvas
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 0,
          pointerEvents: "none",
        }}
        camera={{ position: [0, 2, 10], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 2]}
      >
        <color attach="background" args={["#05050f"]} />

        <ambientLight intensity={0.15} />
        <pointLight position={[8, 8, 8]} intensity={3} color="#ffffff" />
        <pointLight position={[0, -5, 3]} intensity={2} color="#7c3aed" />
        <pointLight position={[0, 2, -8]} intensity={2.5} color="#06b6d4" />
        <spotLight position={[0, 15, 5]} angle={0.3} penumbra={0.8} intensity={4} color="#a855f7" />
        <OrbitLight />

        <StarField />
        <SpaceshipModel progressRef={progress} />
        <CameraRig progressRef={progress} />

        <EffectComposer>
          <Bloom luminanceThreshold={0.15} luminanceSmoothing={0.85} intensity={2.2} mipmapBlur />
          <ChromaticAberration offset={caOffset} radialModulation={false} modulationOffset={0} />
          <Vignette eskil={false} offset={0.1} darkness={0.8} />
        </EffectComposer>

        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
      </Canvas>

      <Overlay progressRef={progress} />
    </div>
  );
}
