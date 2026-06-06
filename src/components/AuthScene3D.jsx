import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  Vignette,
} from "@react-three/postprocessing";
import { useRef, useState } from "react";

/**
 * Cinematic auth-page backdrop:
 *  - 9 wireframe primitives drift + rotate
 *  - a glowing central crystal (icosahedron) anchors the composition
 *    and reads as the brand's "core reactor"
 *  - drei Sparkles scattered through the volume for twinkling depth
 *  - postprocessing: Bloom on the emissive crystal/sparkles, vignette
 *  - the camera leans toward the cursor AND slow-drifts on an ellipse
 *    so the parallax never sits still
 *
 * Stays cheap-ish: meshBasicMaterial wireframe (no lighting),
 * dpr capped to 1.5, low-power GPU hint, no GLTFs, no textures.
 */

const PALETTE = [
  "#a855f7",
  "#7c3aed",
  "#06b6d4",
  "#e879f9",
  "#22d3ee",
  "#c4b5fd",
];

function FloatingShape({ type, position, baseY, color, speed, scale }) {
  const ref = useRef(null);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.x += delta * speed * 0.35;
    ref.current.rotation.y += delta * speed * 0.45;
    ref.current.position.y =
      baseY + Math.sin(state.clock.elapsedTime * speed * 0.4) * 0.45;
  });

  let geometry;
  if (type === "ico") {
    geometry = <icosahedronGeometry args={[1, 0]} />;
  } else if (type === "octa") {
    geometry = <octahedronGeometry args={[1, 0]} />;
  } else if (type === "torus") {
    geometry = <torusGeometry args={[1, 0.35, 16, 50]} />;
  } else if (type === "knot") {
    geometry = <torusKnotGeometry args={[0.8, 0.25, 64, 16]} />;
  } else {
    geometry = <dodecahedronGeometry args={[1, 0]} />;
  }

  return (
    <mesh ref={ref} position={position} scale={scale}>
      {geometry}
      <meshBasicMaterial
        color={color}
        wireframe
        transparent
        opacity={0.5}
      />
    </mesh>
  );
}

/** The brand's "core reactor": a slowly rotating, breathing icosahedron
 *  with strong emissive so Bloom picks it up. Wrapped in a faint glow
 *  halo (a translucent sphere) that also breathes. */
function CenterCrystal() {
  const crystalRef = useRef(null);
  const haloRef = useRef(null);

  useFrame((state, delta) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 0.35;
      crystalRef.current.rotation.x += delta * 0.12;
    }
    if (haloRef.current) {
      const pulse = Math.sin(state.clock.elapsedTime * 1.4) * 0.08 + 1;
      haloRef.current.scale.setScalar(pulse * 2.4);
    }
  });

  return (
    <group position={[0, 0, -2]}>
      <mesh ref={haloRef}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial color="#7c3aed" transparent opacity={0.07} />
      </mesh>
      <mesh ref={crystalRef} scale={1.4}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#c4b5fd"
          emissive="#a855f7"
          emissiveIntensity={1.8}
          metalness={0.6}
          roughness={0.15}
        />
      </mesh>
    </group>
  );
}

/** Camera leans toward the cursor and slow-drifts on an ellipse so the
 *  parallax stays alive even when the user isn't moving the mouse. */
function ParallaxCamera() {
  useFrame((state) => {
    const cam = state.camera;
    const t = state.clock.elapsedTime;
    const tx = Math.sin(t * 0.1) * 1.2 + state.mouse.x * 1.5;
    const ty = Math.cos(t * 0.07) * 0.7 + state.mouse.y * 0.9;
    cam.position.x += (tx - cam.position.x) * 0.04;
    cam.position.y += (ty - cam.position.y) * 0.04;
    cam.lookAt(0, 0, 0);
  });
  return null;
}

const TYPES = ["ico", "octa", "torus", "knot", "dodec"];

function Scene() {
  const [shapes] = useState(() =>
    Array.from({ length: 9 }, (_, i) => {
      const baseY = (Math.random() - 0.5) * 8;
      return {
        id: i,
        type: TYPES[i % TYPES.length],
        position: [
          (Math.random() - 0.5) * 14,
          baseY,
          (Math.random() - 0.5) * 6 - 4,
        ],
        baseY,
        color: PALETTE[i % PALETTE.length],
        speed: 0.5 + Math.random() * 1.2,
        scale: 0.7 + Math.random() * 0.9,
      };
    })
  );

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={0.7} color="#e879f9" />
      <pointLight position={[-10, -5, 5]} intensity={0.45} color="#22d3ee" />
      <ParallaxCamera />
      <CenterCrystal />
      <Sparkles
        count={60}
        scale={[22, 14, 6]}
        size={2}
        speed={0.35}
        opacity={0.7}
        color="#e879f9"
      />
      {shapes.map((s) => (
        <FloatingShape
          key={s.id}
          type={s.type}
          position={s.position}
          baseY={s.baseY}
          color={s.color}
          speed={s.speed}
          scale={s.scale}
        />
      ))}
    </>
  );
}

export default function AuthScene3D() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      }}
      camera={{ position: [0, 0, 10], fov: 50 }}
      style={{ background: "transparent" }}
    >
      <Scene />
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.95}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.85}
          radius={0.8}
        />
        <Vignette eskil={false} offset={0.22} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  );
}
