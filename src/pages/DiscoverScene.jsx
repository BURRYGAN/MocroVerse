import { Suspense, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { useScrollProgress } from "../hooks/useScrollProgress";

useGLTF.preload("/models/rocket.glb");

/* -------------------------------------------------------------------------- */
/*  Data — generated once at module load (keeps Math.random() out of render)    */
/* -------------------------------------------------------------------------- */

const STAR_POS = (() => {
  const a = new Float32Array(3000 * 3);
  for (let i = 0; i < a.length; i += 1) a[i] = (Math.random() - 0.5) * 100;
  return a;
})();

const FLOAT_POS = (() => {
  const n = 160;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    a[i * 3] = (Math.random() - 0.5) * 22;
    a[i * 3 + 1] = (Math.random() - 0.5) * 16;
    a[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
  }
  return a;
})();

const TRAIL_COUNT = 300;
const TRAIL_SEED = (() => {
  const a = new Float32Array(TRAIL_COUNT * 3);
  for (let i = 0; i < TRAIL_COUNT; i += 1) {
    a[i * 3] = (Math.random() - 0.5) * 0.55;
    a[i * 3 + 1] = -2.2 - Math.random() * 4.4;
    a[i * 3 + 2] = (Math.random() - 0.5) * 0.55;
  }
  return a;
})();

// Eight feature cards, keyed to scroll-progress windows.
const CARDS = [
  { id: 1, side: "left", start: 0.1, end: 0.22, icon: "🚀", title: "Rising Up", text: "MocroVerse is launching into the gaming universe." },
  { id: 2, side: "right", start: 0.22, end: 0.34, icon: "📰", title: "Social Feed", text: "Share clips, posts and gaming moments." },
  { id: 3, side: "left", start: 0.34, end: 0.44, icon: "💬", title: "Real-Time Chat", text: "WebSocket powered instant messaging." },
  { id: 4, side: "right", start: 0.44, end: 0.54, icon: "🎯", title: "Looking For Group", text: "Find your perfect teammates." },
  { id: 5, side: "left", start: 0.54, end: 0.62, icon: "🏆", title: "Tournaments", text: "Compete and become a Moroccan legend." },
  { id: 6, side: "right", start: 0.62, end: 0.7, icon: "👥", title: "Friends System", text: "Build your gaming squad." },
  { id: 7, side: "left", start: 0.7, end: 0.78, icon: "🤖", title: "MocroBot AI", text: "Gemini-powered gaming assistant." },
  { id: 8, side: "right", start: 0.78, end: 0.88, icon: "🎮", title: "10,000+ Players", text: "Join the Moroccan gaming community." },
];

const STYLES = `
.dv-dot { transition: background .3s ease, transform .3s ease, box-shadow .3s ease; }
.dv-dot.dv-on {
  background: #a855f7;
  transform: scale(1.5);
  box-shadow: 0 0 12px rgba(168,85,247,.95);
}
`;

/* -------------------------------------------------------------------------- */
/*  Theme — recolour the rocket's materials to the MocroVerse palette           */
/* -------------------------------------------------------------------------- */

function themeMaterial(mat) {
  switch (mat.name) {
    case "jupiterc_blinn1S":
    case "jupiterc_blinn6S":
    case "jupiterc_blinn7S":
      mat.color.set("#1a1a3e");
      mat.emissive.set("#2a0a4a");
      mat.emissiveIntensity = 0.3;
      mat.metalness = 0.9;
      mat.roughness = 0.1;
      break;
    case "jupiterc_blinn4S":
      mat.color.set("#0a0a1a");
      mat.emissive.set("#1a0a2a");
      mat.emissiveIntensity = 0.2;
      mat.metalness = 1;
      mat.roughness = 0.05;
      break;
    case "jupiterc_blinn5S":
    case "initialShadingGr":
      mat.color.set("#2d1b69");
      mat.emissive.set("#4c1d95");
      mat.emissiveIntensity = 0.4;
      mat.metalness = 0.95;
      mat.roughness = 0.05;
      break;
    case "jupiterc_blinn2S":
      mat.color.set("#0e7490");
      mat.emissive.set("#06b6d4");
      mat.emissiveIntensity = 0.8;
      mat.metalness = 0.8;
      mat.roughness = 0.1;
      break;
    default:
      break;
  }
}

/* -------------------------------------------------------------------------- */
/*  3D — rocket + effects                                                       */
/* -------------------------------------------------------------------------- */

function EngineTrail({ progressRef }) {
  const ref = useRef(null);
  // Per-instance copy so the buffer can be mutated freely each frame.
  const positions = useMemo(() => TRAIL_SEED.slice(), []);

  useFrame((_, delta) => {
    const pts = ref.current;
    if (!pts) return;
    const arr = pts.geometry.attributes.position.array;
    const step = delta * 3.4;
    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      arr[i * 3 + 1] -= step;
      if (arr[i * 3 + 1] < -7) {
        arr[i * 3] = (Math.random() - 0.5) * 0.55;
        arr[i * 3 + 1] = -2.2;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 0.55;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;
    const p = progressRef.current;
    pts.material.opacity = Math.max(0, Math.min(1, (p - 0.1) / 0.1)) * 0.65;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.12}
        color="#a855f7"
        transparent
        opacity={0}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function RocketModel({ progressRef }) {
  const { scene, animations } = useGLTF("/models/rocket.glb");
  const modelRef = useRef(null);
  const glowRef = useRef(null);
  const mixer = useRef(null);
  const accent = useRef([]);

  // Recolour every material to the MocroVerse theme + collect the cyan
  // accent materials so the launch glow can pulse them.
  useEffect(() => {
    accent.current = [];
    scene.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      themeMaterial(child.material);
      if (child.material.name === "jupiterc_blinn2S") {
        accent.current.push(child.material);
      }
      child.castShadow = true;
      child.receiveShadow = true;
    });
  }, [scene]);

  // The model is ~17.5 units tall and not origin-centred — normalise it so
  // the scroll animation can work in predictable units.
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = 4.4 / Math.max(size.x, size.y, size.z);
    return {
      scale: s,
      offset: [-center.x * s, -center.y * s, -center.z * s],
    };
  }, [scene]);

  // Play the first of the model's 24 built-in animations, subtly.
  useEffect(() => {
    if (!animations || animations.length === 0) return undefined;
    mixer.current = new THREE.AnimationMixer(scene);
    const action = mixer.current.clipAction(animations[0]);
    action.setEffectiveTimeScale(0.3);
    action.play();
    return () => {
      mixer.current?.stopAllAction();
      mixer.current = null;
    };
  }, [animations, scene]);

  useFrame((state, delta) => {
    if (mixer.current) mixer.current.update(delta);
    const m = modelRef.current;
    if (!m) return;

    const progress = progressRef.current;
    const t = state.clock.elapsedTime;

    if (progress < 0.2) {
      // Phase 1 — rise into view, growing.
      const p = progress / 0.2;
      const e = 1 - Math.pow(1 - p, 3);
      m.position.set(0, -8 + 8 * e, 0);
      m.rotation.set(0, t * 0.3, 0);
      m.scale.setScalar(0.5 + e * 0.5);
    } else if (progress < 0.5) {
      // Phase 2 — hover and drift while the feature cards appear.
      const p = (progress - 0.2) / 0.3;
      m.position.set(Math.sin(p * Math.PI) * 2, Math.sin(t * 0.5) * 0.2, 0);
      m.rotation.set(0, t * 0.5, 0);
      m.scale.setScalar(1);
    } else if (progress < 0.8) {
      // Phase 3 — tilt and pull back dramatically.
      const p = (progress - 0.5) / 0.3;
      const e = 1 - Math.pow(1 - p, 2);
      m.position.set(0, Math.sin(t) * 0.3, -e * 2);
      m.rotation.set(e * Math.PI * 0.15, t * 0.8, 0);
      m.scale.setScalar(1);
    } else {
      // Phase 4 — launch: shoot upward, shrinking into the distance.
      const p = (progress - 0.8) / 0.2;
      const e = p * p;
      m.position.set(0, e * 20, 0);
      m.rotation.set(0, t * 0.8, 0);
      m.scale.setScalar(1 - e * 0.5);
    }

    // Engine core glow — intensifies during the launch phase.
    if (glowRef.current) {
      const target = progress > 0.8 ? 5 : 2;
      glowRef.current.material.emissiveIntensity = THREE.MathUtils.lerp(
        glowRef.current.material.emissiveIntensity,
        target,
        0.1
      );
    }

    // Cyan accent panels flare as the rocket lifts off.
    const accentTarget =
      progress > 0.8 ? 0.8 + ((progress - 0.8) / 0.2) * 3 : 0.8;
    for (let i = 0; i < accent.current.length; i += 1) {
      accent.current[i].emissiveIntensity = accentTarget;
    }
  });

  return (
    <group ref={modelRef} position={[0, -8, 0]}>
      <group scale={fit.scale} position={fit.offset}>
        <primitive object={scene} />
      </group>

      {/* Engine core glow at the nozzle */}
      <mesh ref={glowRef} position={[0, -2.4, 0]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial
          color="#7c3aed"
          emissive="#a855f7"
          emissiveIntensity={2}
          transparent
          opacity={0.85}
        />
      </mesh>

      <EngineTrail progressRef={progressRef} />
    </group>
  );
}

function StarField() {
  const ref = useRef(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.02;
    ref.current.rotation.x = state.clock.elapsedTime * 0.01;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[STAR_POS, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.12}
        color="#ffffff"
        transparent
        opacity={0.8}
        sizeAttenuation
      />
    </points>
  );
}

function FloatingParticles() {
  const ref = useRef(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y = state.clock.elapsedTime * 0.05;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.4;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[FLOAT_POS, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        color="#a855f7"
        transparent
        opacity={0.5}
        sizeAttenuation
      />
    </points>
  );
}

/* -------------------------------------------------------------------------- */
/*  HTML overlay                                                                */
/* -------------------------------------------------------------------------- */

function Overlay({ progressRef }) {
  const cardRefs = useRef([]);
  const dotRefs = useRef([]);
  const pctRef = useRef(null);
  const launchRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = progressRef.current;
      for (let i = 0; i < CARDS.length; i += 1) {
        const card = cardRefs.current[i];
        if (card) {
          card.style.opacity =
            p >= CARDS[i].start && p < CARDS[i].end ? "1" : "0";
        }
        const dot = dotRefs.current[i];
        if (dot) dot.classList.toggle("dv-on", p >= CARDS[i].start);
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${Math.round(p * 100)}% 🚀`;
      }
      if (launchRef.current) {
        const lp = Math.max(0, Math.min(1, (p - 0.71) / 0.21));
        launchRef.current.style.width = `${lp * 100}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progressRef]);

  return (
    <div className="relative z-10">
      {/* Hero */}
      <section className="flex h-screen items-center justify-center px-6 text-center">
        <div>
          <h1 className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-6xl font-black text-transparent sm:text-8xl md:text-9xl">
            MOCROVERSE
          </h1>
          <p className="mt-6 animate-pulse text-xl text-gray-400 md:text-2xl">
            🚀 Scroll to launch into the universe
          </p>
          <div className="mt-8 animate-bounce text-3xl text-purple-400">↓</div>
        </div>
      </section>

      {/* Feature reveal scroll zone — cards are fixed-position below */}
      <section style={{ height: "400vh" }} aria-hidden />

      {/* Launch sequence */}
      <section className="flex h-screen items-center justify-center px-6 text-center">
        <div>
          <h2 className="text-5xl font-black tracking-widest md:text-7xl">
            🚀 LAUNCHING<span className="animate-pulse">...</span>
          </h2>
          <div className="mx-auto mt-8 h-2 w-72 overflow-hidden rounded-full bg-gray-800">
            <div
              ref={launchRef}
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-500"
              style={{ width: "0%" }}
            />
          </div>
          <p className="mt-6 text-lg text-gray-400">Your universe awaits</p>
        </div>
      </section>

      {/* CTA */}
      <section className="flex h-screen items-center justify-center px-6 text-center">
        <div className="rounded-3xl border border-purple-500/30 bg-black/55 p-10 backdrop-blur-md">
          <h2 className="text-4xl font-black md:text-6xl">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
              MocroVerse
            </span>{" "}
            🇲🇦
          </h2>
          <p className="mt-4 text-gray-300">
            Join 10,000+ Moroccan gamers.
          </p>
          <Link
            to="/"
            className="mt-8 inline-block rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 text-lg font-bold text-white transition hover:scale-105"
            style={{ boxShadow: "0 0 40px rgba(124,58,237,0.6)" }}
          >
            Enter Now →
          </Link>
          <p className="mt-4 text-sm text-gray-400">
            Already a member?{" "}
            <Link to="/auth" className="text-purple-300 hover:text-purple-200">
              Login
            </Link>
          </p>
        </div>
      </section>

      {/* Feature cards — fixed to the viewport edges, shown by scroll */}
      {CARDS.map((c, i) => (
        <div
          key={c.id}
          ref={(el) => {
            cardRefs.current[i] = el;
          }}
          className={`pointer-events-none fixed top-1/2 z-10 w-80 max-w-[78vw] -translate-y-1/2 rounded-2xl border border-purple-500/40 bg-black/40 p-8 backdrop-blur-xl transition-opacity duration-700 ${
            c.side === "left" ? "left-8" : "right-8"
          }`}
          style={{
            opacity: 0,
            boxShadow: "0 0 30px rgba(124,58,237,0.3)",
          }}
        >
          <div className="text-4xl">{c.icon}</div>
          <h3 className="mt-2 text-xl font-bold text-white">{c.title}</h3>
          <p className="mt-1 text-sm text-gray-300">{c.text}</p>
          <div className="mt-4 h-1 rounded bg-gradient-to-r from-purple-500 to-cyan-500" />
        </div>
      ))}

      {/* Progress indicator */}
      <div className="fixed right-2 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        <div className="flex flex-col items-center gap-3 rounded-full border border-white/10 bg-black/40 px-2 py-3 backdrop-blur-md">
          {CARDS.map((c, i) => (
            <span
              key={c.id}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              className="dv-dot h-2.5 w-2.5 rounded-full bg-gray-600"
            />
          ))}
        </div>
        <span
          ref={pctRef}
          className="whitespace-nowrap text-[11px] font-bold tracking-widest text-purple-300"
        >
          0% 🚀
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

  return (
    <div className="relative -mx-4 -my-6 overflow-x-hidden bg-[#05050f] text-white md:mx-0">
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
        camera={{ position: [0, 2, 8], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
        dpr={Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2)}
      >
        <color attach="background" args={["#05050f"]} />
        <fog attach="fog" args={["#05050f", 15, 40]} />

        <ambientLight intensity={0.2} />
        <pointLight position={[5, 10, 5]} intensity={2} color="#7c3aed" />
        <pointLight position={[-5, -5, 5]} intensity={1} color="#06b6d4" />
        <pointLight position={[0, 0, 8]} intensity={1.5} color="#a855f7" />
        <spotLight position={[0, 15, 0]} angle={0.4} intensity={3} color="#ffffff" />

        <StarField />
        <FloatingParticles />
        <Suspense fallback={null}>
          <RocketModel progressRef={progress} />
        </Suspense>

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.2}
            luminanceSmoothing={0.9}
            intensity={1.8}
            mipmapBlur
          />
        </EffectComposer>
      </Canvas>

      <Overlay progressRef={progress} />
    </div>
  );
}
