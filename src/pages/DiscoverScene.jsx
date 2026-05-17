import { useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, Stars, AdaptiveDpr, AdaptiveEvents } from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
} from "@react-three/postprocessing";
import * as THREE from "three";
import { useScrollProgress } from "../hooks/useScrollProgress";

useGLTF.preload("/models/rocket.glb");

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

// Bright MocroVerse recolour, keyed by the rocket's 7 material names.
const MAT_THEME = {
  jupiterc_blinn4S: { color: "#6d28d9", emissive: "#4c1d95", emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.1 },
  jupiterc_blinn1S: { color: "#e2e8f0", emissive: "#818cf8", emissiveIntensity: 0.3, metalness: 0.95, roughness: 0.05 },
  jupiterc_blinn5S: { color: "#bae6fd", emissive: "#0ea5e9", emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.1 },
  initialShadingGr: { color: "#cbd5e1", emissive: "#6366f1", emissiveIntensity: 0.2, metalness: 0.85, roughness: 0.15 },
  jupiterc_blinn2S: { color: "#22d3ee", emissive: "#06b6d4", emissiveIntensity: 3, metalness: 0.5, roughness: 0 },
  jupiterc_blinn6S: { color: "#a78bfa", emissive: "#7c3aed", emissiveIntensity: 0.5, metalness: 0.9, roughness: 0.1 },
  jupiterc_blinn7S: { color: "#a78bfa", emissive: "#7c3aed", emissiveIntensity: 0.5, metalness: 0.9, roughness: 0.1 },
};

// Scatter offset (scene-local units) for each of the 23 meshes.
const SCATTER = [
  [-12, 8, -3], [11, 9, -2], [-10, -7, 2], [13, -6, -1], [-8, 12, 1],
  [9, -11, 3], [-14, 2, -2], [0, 14, -3], [0, -13, 2], [-11, 5, 4],
  [12, 4, -4], [-7, -9, -3], [8, 10, 2], [-13, -3, 1], [10, -8, -2],
  [5, 13, 3], [-9, 7, -4], [14, 1, 2], [-6, -12, -1], [7, -10, 4],
  [-12, -5, 3], [11, 6, -3], [0, 11, -4],
];

const ASSEMBLY_SPAN = 0.8; // parts assembled by 80% scroll

const CARDS = [
  { icon: "🚀", n: 1, title: "MocroVerse", desc: "The ultimate gaming platform built for Moroccan players. One universe, infinite possibilities.", stat: "Est. 2025", side: "left" },
  { icon: "📰", n: 2, title: "Social Feed", desc: "Share your clips, posts and gaming moments with 10,000+ players across the platform.", stat: "50K+ posts", side: "right" },
  { icon: "💬", n: 3, title: "Real-Time Chat", desc: "Instant messaging powered by WebSockets. Talk to your squad with under 50ms latency.", stat: "<50ms", side: "left" },
  { icon: "🎯", n: 4, title: "Looking For Group", desc: "Find perfect teammates for ranked matches. Filter by game, rank and availability instantly.", stat: "1K+ active squads", side: "right" },
  { icon: "🏆", n: 5, title: "Tournaments", desc: "Compete in organized gaming tournaments. Prove you are the best player in Morocco.", stat: "500+ tournaments", side: "left" },
  { icon: "👥", n: 6, title: "Friend System", desc: "Build your gaming squad. Send requests, chat privately and dominate together.", stat: "25K+ friendships", side: "right" },
  { icon: "🤖", n: 7, title: "MocroBot AI", desc: "Your personal AI gaming assistant powered by Google Gemini. Get strategies and tips instantly.", stat: "Powered by Gemini", side: "left" },
  { icon: "🎮", n: 8, title: "Community", desc: "Join thousands of Moroccan gamers. The biggest gaming community in North Africa.", stat: "10K+ players", side: "right" },
];

const GLOW_COUNT = 500;
const GLOW_SEED = (() => {
  const a = new Float32Array(GLOW_COUNT * 3);
  for (let i = 0; i < GLOW_COUNT; i += 1) {
    a[i * 3] = (Math.random() - 0.5) * 0.3;
    a[i * 3 + 1] = -Math.random() * 3;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
  }
  return a;
})();

const STYLES = `
.dv-card { transition: opacity .7s ease, transform .7s ease; }
`;

/* -------------------------------------------------------------------------- */
/*  3D                                                                          */
/* -------------------------------------------------------------------------- */

function EngineGlow({ progressRef }) {
  const grp = useRef(null);
  const core = useRef(null);
  const pts = useRef(null);
  const positions = useMemo(() => GLOW_SEED.slice(), []);

  useFrame(() => {
    const p = progressRef.current;
    const visible = p > 0.4;
    if (grp.current) grp.current.visible = visible;
    if (!visible || !pts.current) return;

    const arr = pts.current.geometry.attributes.position.array;
    const speed = p > 0.9 ? 0.15 : 0.05;
    for (let i = 0; i < GLOW_COUNT; i += 1) {
      arr[i * 3 + 1] -= speed;
      if (arr[i * 3 + 1] < -4) {
        arr[i * 3] = (Math.random() - 0.5) * 0.3;
        arr[i * 3 + 1] = 0;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      }
    }
    pts.current.geometry.attributes.position.needsUpdate = true;
    if (core.current) core.current.material.emissiveIntensity = p > 0.9 ? 10 : 4;
  });

  return (
    <group ref={grp} position={[0, -1.85, 0]} visible={false}>
      <mesh ref={core}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={4} transparent opacity={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.04, 8, 24]} />
        <meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={3} />
      </mesh>
      <points ref={pts}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.05} color="#a855f7" transparent opacity={0.7} depthWrite={false} sizeAttenuation />
      </points>
    </group>
  );
}

function RocketAssembly({ progressRef }) {
  const { scene } = useGLTF("/models/rocket.glb");
  const outer = useRef(null);
  const meshes = useRef([]);
  const accent = useRef([]);

  // Centre + scale the rocket to ~3.5 units (from the assembled bounds).
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = 3.5 / Math.max(size.x, size.y, size.z);
    return { scale: s, offset: [-center.x * s, -center.y * s, -center.z * s] };
  }, [scene]);

  // Collect meshes, recolour, store assembled transform, scatter into space.
  useEffect(() => {
    const list = [];
    scene.traverse((o) => {
      if (o.isMesh) list.push(o);
    });
    meshes.current = list;
    accent.current = [];

    const box = new THREE.Box3().setFromObject(scene);
    console.log(
      "[Discover] rocket center:",
      box.getCenter(new THREE.Vector3()),
      "size:",
      box.getSize(new THREE.Vector3()),
      "scale:",
      fit.scale
    );

    const created = [];
    list.forEach((mesh, i) => {
      const cfg = MAT_THEME[mesh.material && mesh.material.name];
      if (cfg) {
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(cfg.color),
          emissive: new THREE.Color(cfg.emissive),
          emissiveIntensity: cfg.emissiveIntensity,
          metalness: cfg.metalness,
          roughness: cfg.roughness,
        });
        mat.userData.baseEmissive = cfg.emissiveIntensity;
        const old = mesh.material;
        if (old && old.name === "jupiterc_blinn2S") accent.current.push(mat);
        mesh.material = mat;
        if (old && old.dispose) old.dispose();
        created.push(mat);
      }
      mesh.userData.finalPos = mesh.position.clone();
      mesh.userData.finalRot = mesh.rotation.clone();
      const dir = SCATTER[i % SCATTER.length];
      mesh.position.set(
        mesh.userData.finalPos.x + dir[0],
        mesh.userData.finalPos.y + dir[1],
        mesh.userData.finalPos.z + dir[2]
      );
    });

    return () => {
      list.forEach((m) => {
        if (m.userData.finalPos) m.position.copy(m.userData.finalPos);
        if (m.userData.finalRot) m.rotation.copy(m.userData.finalRot);
      });
      created.forEach((m) => m.dispose());
    };
  }, [scene, fit]);

  useFrame((state, delta) => {
    const progress = progressRef.current;
    const t = state.clock.elapsedTime;
    const list = meshes.current;
    const n = list.length;

    for (let i = 0; i < n; i += 1) {
      const mesh = list[i];
      const fp = mesh.userData.finalPos;
      const fr = mesh.userData.finalRot;
      if (!fp) continue;
      const dir = SCATTER[i % SCATTER.length];

      const pStart = (i / n) * (ASSEMBLY_SPAN - 0.16);
      const raw = clamp01((progress - pStart) / 0.16);
      const k = 1 - easeOutBack(raw); // small overshoot near the end = snap

      mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, fp.x + dir[0] * k, 0.14);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, fp.y + dir[1] * k, 0.14);
      mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, fp.z + dir[2] * k, 0.14);
      // Spin while flying in, unwinding exactly to the assembled rotation.
      mesh.rotation.y = fr.y + k * 5;
      mesh.rotation.x = fr.x + k * 2;
    }

    // Engine accent flare during the launch phase.
    const flare = progress > 0.9 ? ((progress - 0.9) / 0.1) * 6 : 0;
    for (let i = 0; i < accent.current.length; i += 1) {
      accent.current[i].emissiveIntensity =
        accent.current[i].userData.baseEmissive + flare;
    }

    const og = outer.current;
    if (og) {
      if (progress < ASSEMBLY_SPAN) {
        og.position.y = Math.sin(t * 0.6) * 0.08;
        og.rotation.y += delta * 0.15;
        og.rotation.x = THREE.MathUtils.lerp(og.rotation.x, 0, 0.1);
        og.scale.setScalar(THREE.MathUtils.lerp(og.scale.x, 1, 0.1));
      } else if (progress < 0.9) {
        og.position.y = Math.sin(t * 1.2) * 0.15;
        og.rotation.y += delta * 0.5;
        og.rotation.x = THREE.MathUtils.lerp(og.rotation.x, 0, 0.1);
        og.scale.setScalar(THREE.MathUtils.lerp(og.scale.x, 1, 0.1));
      } else {
        const le = Math.pow((progress - 0.9) / 0.1, 2);
        og.position.y = le * 25;
        og.rotation.y += delta * 0.5;
        og.rotation.x = THREE.MathUtils.lerp(og.rotation.x, -0.3, 0.05);
        og.scale.setScalar(1 + le * 0.5);
      }
    }
  });

  return (
    <group ref={outer}>
      <group scale={fit.scale} position={fit.offset}>
        <primitive object={scene} />
      </group>
      <EngineGlow progressRef={progressRef} />
    </group>
  );
}

function CameraLook() {
  const camera = useThree((s) => s.camera);
  useFrame(() => camera.lookAt(0, 0, 0));
  return null;
}

/* -------------------------------------------------------------------------- */
/*  HTML overlay                                                                */
/* -------------------------------------------------------------------------- */

function Overlay({ progressRef }) {
  const navigate = useNavigate();
  const cardRefs = useRef([]);
  const dotRefs = useRef([]);
  const lineRef = useRef(null);
  const pctRef = useRef(null);
  const launchRef = useRef(null);
  const redirected = useRef(false);

  useEffect(() => {
    let raf = 0;
    const cardSpan = ASSEMBLY_SPAN / CARDS.length;
    const tick = () => {
      const p = progressRef.current;
      for (let i = 0; i < CARDS.length; i += 1) {
        const start = i * cardSpan;
        const on = p >= start && p < start + cardSpan;
        const card = cardRefs.current[i];
        if (card) {
          card.style.opacity = on ? "1" : "0";
          card.style.transform = on
            ? "translateY(-50%) translateX(0)"
            : `translateY(-50%) translateX(${CARDS[i].side === "left" ? -40 : 40}px)`;
        }
        const dot = dotRefs.current[i];
        if (dot) {
          const lit = p > (i / 8) * ASSEMBLY_SPAN;
          dot.style.width = lit ? "10px" : "6px";
          dot.style.height = lit ? "10px" : "6px";
          dot.style.background = lit ? "#a855f7" : "#374151";
          dot.style.boxShadow = lit ? "0 0 12px #a855f7" : "none";
        }
      }
      const asm = Math.min(1, p / ASSEMBLY_SPAN);
      if (lineRef.current) lineRef.current.style.height = `${asm * 100}%`;
      if (pctRef.current) pctRef.current.textContent = `${Math.round(asm * 100)}%`;
      if (launchRef.current) {
        launchRef.current.style.width = `${clamp01((p - 0.9) / 0.1) * 100}%`;
      }
      if (p >= 0.99 && !redirected.current) {
        redirected.current = true;
        setTimeout(() => navigate("/"), 1500);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progressRef, navigate]);

  return (
    <div className="relative z-10">
      {/* Hero */}
      <section className="flex h-screen flex-col items-center justify-center px-4 text-center">
        <div className="bg-gradient-to-r from-violet-400 via-purple-300 to-cyan-400 bg-clip-text text-[80px] font-black leading-none tracking-tighter text-transparent drop-shadow-[0_0_30px_rgba(168,85,247,0.5)] md:text-[120px]">
          MOCRO
        </div>
        <div className="bg-gradient-to-r from-cyan-400 via-blue-300 to-violet-400 bg-clip-text text-[80px] font-black leading-none tracking-tighter text-transparent drop-shadow-[0_0_30px_rgba(6,182,212,0.5)] md:text-[120px]">
          VERSE
        </div>
        <p className="mt-6 text-xl uppercase tracking-[0.3em] text-gray-400 md:text-2xl">
          ✦ Scroll to assemble the universe ✦
        </p>
        <div className="mt-12 flex animate-bounce flex-col items-center gap-3">
          <div className="h-20 w-px bg-gradient-to-b from-purple-500 to-transparent" />
          <div className="text-xs uppercase tracking-[0.5em] text-purple-400">Scroll</div>
        </div>
      </section>

      {/* Assembly scroll zone */}
      <section style={{ height: "460vh" }} aria-hidden />

      {/* Reveal */}
      <section className="flex h-[70vh] items-center justify-center px-6 text-center">
        <div>
          <div className="mb-6 text-6xl">⚡</div>
          <h2 className="mb-4 text-4xl font-black text-white md:text-5xl">
            Assembly Complete
          </h2>
          <p className="text-xl text-gray-400">Your universe is ready to launch</p>
        </div>
      </section>

      {/* Launch */}
      <section className="flex h-[70vh] items-center justify-center px-6 text-center">
        <div>
          <div className="mb-8 animate-pulse bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-5xl font-black tracking-widest text-transparent md:text-7xl">
            🚀 LAUNCHING
          </div>
          <div className="mx-auto mb-8 h-1.5 w-64 overflow-hidden rounded-full bg-gray-800">
            <div
              ref={launchRef}
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-500"
              style={{ width: "0%" }}
            />
          </div>
          <Link
            to="/"
            className="inline-block rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 text-lg font-bold text-white transition hover:scale-105"
            style={{ boxShadow: "0 0 40px rgba(124,58,237,0.6)" }}
          >
            Enter MocroVerse →
          </Link>
        </div>
      </section>

      {/* Feature cards */}
      {CARDS.map((c, i) => (
        <div
          key={c.n}
          ref={(el) => {
            cardRefs.current[i] = el;
          }}
          className="dv-card pointer-events-none fixed top-1/2 z-20 w-72 rounded-3xl border border-purple-500/40 bg-black/50 p-6 backdrop-blur-2xl xl:w-80 xl:p-8"
          style={{
            opacity: 0,
            transform: `translateY(-50%) translateX(${c.side === "left" ? -40 : 40}px)`,
            boxShadow:
              "0 0 80px rgba(124,58,237,0.2), inset 0 0 80px rgba(124,58,237,0.05)",
            ...(c.side === "left" ? { left: "2rem" } : { right: "2rem" }),
          }}
        >
          <div className="mb-4 text-5xl">{c.icon}</div>
          <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.4em] text-purple-400">
            Feature {c.n} / 8
          </div>
          <h2 className="mb-3 text-2xl font-black text-white">{c.title}</h2>
          <p className="text-sm leading-relaxed text-gray-300">{c.desc}</p>
          <div className="mt-5 flex items-center justify-between border-t border-purple-500/20 pt-4">
            <div className="text-xs font-bold tracking-wider text-cyan-400">
              {c.stat}
            </div>
            <div className="h-0.5 w-16 rounded bg-gradient-to-r from-purple-500 to-cyan-500" />
          </div>
        </div>
      ))}

      {/* Assembly progress indicator */}
      <div className="fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center md:flex">
        <div className="relative h-48 w-0.5 rounded bg-gray-800">
          <div
            ref={lineRef}
            className="absolute left-0 top-0 w-full rounded bg-gradient-to-b from-purple-500 to-cyan-500"
            style={{ height: "0%" }}
          />
          {CARDS.map((c, i) => (
            <div
              key={c.n}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              className="absolute left-1/2 rounded-full transition-all duration-500"
              style={{
                top: `${(i / 7) * 100}%`,
                width: "6px",
                height: "6px",
                marginLeft: "-3px",
                marginTop: "-3px",
                background: "#374151",
              }}
            />
          ))}
        </div>
        <div ref={pctRef} className="mt-3 text-[10px] font-bold tracking-wider text-purple-400">
          0%
        </div>
        <div className="mt-1 text-[9px] tracking-wider text-gray-600">ASSEMBLED</div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                       */
/* -------------------------------------------------------------------------- */

export default function DiscoverScene() {
  const progress = useScrollProgress();
  const caOffset = useMemo(() => new THREE.Vector2(0.0006, 0.0006), []);

  return (
    <div className="relative -mx-4 -my-6 overflow-x-hidden bg-[#03030a] text-white md:mx-0">
      <style>{STYLES}</style>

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
        camera={{ position: [0, 1, 6], fov: 55 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        <color attach="background" args={["#03030a"]} />
        <fog attach="fog" args={["#03030a", 20, 60]} />

        <ambientLight intensity={2} />
        <directionalLight position={[5, 8, 5]} intensity={4} color="#ffffff" />
        <directionalLight position={[-5, 3, 5]} intensity={3} color="#c4b5fd" />
        <directionalLight position={[0, -5, 8]} intensity={2} color="#67e8f9" />
        <pointLight position={[3, 5, 3]} intensity={5} color="#a855f7" />
        <pointLight position={[-3, 2, 3]} intensity={4} color="#06b6d4" />
        <pointLight position={[0, 0, 5]} intensity={6} color="#ffffff" />

        <RocketAssembly progressRef={progress} />
        <Stars radius={80} depth={60} count={4000} factor={3} fade speed={0.5} />
        <CameraLook />

        <EffectComposer>
          <Bloom luminanceThreshold={0.55} luminanceSmoothing={0.9} intensity={1.1} mipmapBlur />
          <ChromaticAberration offset={caOffset} radialModulation={false} modulationOffset={0} />
          <Vignette eskil={false} offset={0.15} darkness={0.6} />
        </EffectComposer>

        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
      </Canvas>

      <Overlay progressRef={progress} />
    </div>
  );
}
