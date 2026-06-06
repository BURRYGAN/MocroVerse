import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";

/**
 * Lightweight wireframe-shape backdrop for the Auth page. Stays tiny:
 *  - 9 primitives, no textures, no GLTF
 *  - meshBasicMaterial wireframe (no lighting calculations)
 *  - dpr clamped to 1.5, low-power GPU hint
 *  - cursor parallax on the camera for a subtle "alive" feel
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

  // Geometry is decided inline so it remains a direct JSX child of <mesh>
  // (R3F attaches `geometry`/`material` only from immediate children).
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
        opacity={0.55}
      />
    </mesh>
  );
}

/** Camera follows the cursor a tiny bit for parallax depth. */
function ParallaxCamera() {
  useFrame((state) => {
    const cam = state.camera;
    cam.position.x += (state.mouse.x * 1.4 - cam.position.x) * 0.04;
    cam.position.y += (state.mouse.y * 0.8 - cam.position.y) * 0.04;
    cam.lookAt(0, 0, 0);
  });
  return null;
}

const TYPES = ["ico", "octa", "torus", "knot", "dodec"];

function Scene() {
  // Lazy useState — seeds Math.random once on mount and stays stable.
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
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={0.6} />
      <ParallaxCamera />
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
    </Canvas>
  );
}
