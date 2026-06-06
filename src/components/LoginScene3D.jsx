import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Stars } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
} from "@react-three/postprocessing";
import { useRef, useState } from "react";
import * as THREE from "three";

/**
 * Gaming-arena backdrop for /auth:
 *  - infinite neon grid floor scrolling toward camera
 *  - 3 wireframe game controllers + 1 trophy + 2 hex portals
 *  - 3 distorting energy orbs (drei Float + MeshDistortMaterial)
 *  - drei Stars and a stream of cyan particles
 *  - a horizontal scan-line sweep
 *  - postprocessing Bloom on the emissives so it actually neon-glows
 *
 * Random seeds use lazy useState (not useMemo) so react-hooks/purity
 * is happy.
 */

/* ── NEON GRID FLOOR ─────────────────────────────────────────── */
function NeonGrid() {
  const gridRef = useRef(null);

  // Pure geometry build — wrapped in lazy useState for consistency
  // with the rest of the scene's once-per-mount seeding pattern.
  const [lines] = useState(() => {
    const geo = new THREE.BufferGeometry();
    const vertices = [];
    const count = 30;
    for (let i = -count; i <= count; i += 1) {
      vertices.push(-count, 0, i, count, 0, i);
    }
    for (let i = -count; i <= count; i += 1) {
      vertices.push(i, 0, -count, i, 0, count);
    }
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(vertices, 3)
    );
    return geo;
  });

  useFrame((state) => {
    if (!gridRef.current) return;
    // Scrolls toward the camera, modulo the grid spacing so it loops seamlessly.
    gridRef.current.position.z = (state.clock.elapsedTime * 1.5) % 4;
  });

  return (
    <group position={[0, -3, 0]}>
      <lineSegments ref={gridRef} geometry={lines}>
        <lineBasicMaterial color="#7c3aed" transparent opacity={0.25} />
      </lineSegments>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial
          color="#02020e"
          transparent
          opacity={0.6}
          emissive="#7c3aed"
          emissiveIntensity={0.05}
        />
      </mesh>
    </group>
  );
}

/* ── FLOATING GAME CONTROLLER (built from primitives) ─────────── */
function GameController({ position, rotation, scale = 1, color }) {
  const grpRef = useRef(null);

  // One shared material across every part of this controller.
  const [mat] = useState(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        metalness: 0.9,
        roughness: 0.1,
        wireframe: true,
      })
  );

  useFrame((state) => {
    if (!grpRef.current) return;
    grpRef.current.rotation.y += 0.004;
    grpRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    grpRef.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 0.7) * 0.15;
  });

  const BUTTONS = [
    { p: [0.55, 0.1, 0.28], c: "#ef4444" },
    { p: [0.7, -0.05, 0.28], c: "#22d3ee" },
    { p: [0.85, 0.1, 0.28], c: "#a855f7" },
    { p: [0.7, 0.25, 0.28], c: "#facc15" },
  ];

  return (
    <group ref={grpRef} position={position} rotation={rotation} scale={scale}>
      {/* Body */}
      <mesh material={mat}>
        <boxGeometry args={[2, 1, 0.5]} />
      </mesh>
      {/* Grips */}
      <mesh position={[-0.7, -0.6, 0]} material={mat}>
        <cylinderGeometry args={[0.28, 0.35, 1, 8]} />
      </mesh>
      <mesh position={[0.7, -0.6, 0]} material={mat}>
        <cylinderGeometry args={[0.28, 0.35, 1, 8]} />
      </mesh>
      {/* Joysticks */}
      <mesh position={[-0.4, 0, 0.3]} material={mat}>
        <cylinderGeometry args={[0.18, 0.18, 0.15, 12]} />
      </mesh>
      <mesh position={[0.2, -0.1, 0.3]} material={mat}>
        <cylinderGeometry args={[0.18, 0.18, 0.15, 12]} />
      </mesh>
      {/* D-pad */}
      <mesh position={[-0.4, 0, 0.3]} material={mat}>
        <boxGeometry args={[0.45, 0.15, 0.05]} />
      </mesh>
      <mesh position={[-0.4, 0, 0.3]} material={mat}>
        <boxGeometry args={[0.15, 0.45, 0.05]} />
      </mesh>
      {/* ABXY */}
      {BUTTONS.map((btn) => (
        <mesh key={btn.c} position={btn.p}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshStandardMaterial
            color={btn.c}
            emissive={btn.c}
            emissiveIntensity={1}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ── FLOATING TROPHY ─────────────────────────────────────────── */
function Trophy({ position }) {
  const grpRef = useRef(null);
  const [mat] = useState(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#06b6d4",
        emissive: "#06b6d4",
        emissiveIntensity: 0.55,
        metalness: 0.95,
        roughness: 0.05,
        wireframe: true,
      })
  );

  useFrame((state) => {
    if (!grpRef.current) return;
    grpRef.current.rotation.y += 0.006;
    grpRef.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 0.5 + 1) * 0.2;
  });

  return (
    <group ref={grpRef} position={position}>
      <mesh material={mat}>
        <cylinderGeometry args={[0.6, 0.3, 1.2, 12]} />
      </mesh>
      <mesh position={[0.7, 0, 0]} material={mat}>
        <torusGeometry args={[0.25, 0.06, 8, 12, Math.PI]} />
      </mesh>
      <mesh position={[-0.7, 0, 0]} rotation={[0, Math.PI, 0]} material={mat}>
        <torusGeometry args={[0.25, 0.06, 8, 12, Math.PI]} />
      </mesh>
      <mesh position={[0, -1, 0]} material={mat}>
        <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
      </mesh>
      <mesh position={[0, -1.5, 0]} material={mat}>
        <boxGeometry args={[1, 0.2, 0.5]} />
      </mesh>
    </group>
  );
}

/* ── HEX PORTAL ──────────────────────────────────────────────── */
function HexPortal({ position, scale = 1 }) {
  const ref = useRef(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.z += 0.003;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.3;
    ref.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 0.6) * 0.2;
  });

  const RING_COLORS = ["#7c3aed", "#a855f7", "#06b6d4"];

  return (
    <group ref={ref} position={position} scale={scale}>
      {[1, 0.75, 0.5].map((s, i) => (
        <mesh key={s}>
          <torusGeometry args={[s, 0.04, 6, 6]} />
          <meshStandardMaterial
            color={RING_COLORS[i]}
            emissive={RING_COLORS[i]}
            emissiveIntensity={0.9}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ── ENERGY ORB (drei Float handles the bobbing) ──────────────── */
function EnergyOrb({ position, color }) {
  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={0.6}>
      <mesh position={position}>
        <sphereGeometry args={[0.5, 32, 32]} />
        <MeshDistortMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.7}
          distort={0.5}
          speed={3}
          metalness={0.8}
          roughness={0.1}
          transparent
          opacity={0.85}
        />
      </mesh>
    </Float>
  );
}

/* ── SCAN LINE SWEEP ──────────────────────────────────────────── */
function ScanLine() {
  const ref = useRef(null);
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.y = -4 + ((state.clock.elapsedTime * 1.5) % 8);
  });
  return (
    <mesh ref={ref} position={[0, 0, 2]}>
      <planeGeometry args={[30, 0.04]} />
      <meshBasicMaterial color="#06b6d4" transparent opacity={0.18} />
    </mesh>
  );
}

/* ── DATA STREAM PARTICLES ───────────────────────────────────── */
function DataStream() {
  const pts = useRef(null);
  const COUNT = 300;

  const [positions] = useState(() => {
    const arr = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 20;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    return arr;
  });
  const [speeds] = useState(() =>
    Array.from({ length: COUNT }, () => 0.01 + Math.random() * 0.03)
  );

  useFrame(() => {
    if (!pts.current) return;
    const arr = pts.current.geometry.attributes.position.array;
    for (let i = 0; i < COUNT; i += 1) {
      arr[i * 3 + 1] -= speeds[i];
      if (arr[i * 3 + 1] < -5) {
        arr[i * 3 + 1] = 5;
        arr[i * 3] = (Math.random() - 0.5) * 20;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 10;
      }
    }
    pts.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pts}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="#06b6d4"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

/* ── MAIN SCENE ──────────────────────────────────────────────── */
function ArenaScene() {
  return (
    <>
      <color attach="background" args={["#02020e"]} />
      <fog attach="fog" args={["#02020e", 10, 40]} />

      <ambientLight intensity={0.3} />
      <pointLight position={[0, 5, 0]} intensity={3} color="#7c3aed" />
      <pointLight position={[-8, 2, -5]} intensity={2} color="#06b6d4" />
      <pointLight position={[8, 2, -5]} intensity={2} color="#a855f7" />
      <pointLight position={[0, -2, 5]} intensity={1.5} color="#06b6d4" />

      <NeonGrid />
      <Stars radius={60} depth={40} count={2000} factor={2} fade speed={0.3} />

      <GameController
        position={[-6, 1.5, -4]}
        rotation={[0.2, 0.5, 0.1]}
        scale={0.8}
        color="#7c3aed"
      />
      <GameController
        position={[6.5, 0.5, -5]}
        rotation={[-0.1, -0.4, 0.05]}
        scale={0.65}
        color="#06b6d4"
      />
      <GameController
        position={[0, 3.5, -8]}
        rotation={[0.1, 0.2, 0]}
        scale={0.5}
        color="#a855f7"
      />

      <Trophy position={[4.5, 0.5, -3]} />

      <HexPortal position={[-4, 2, -6]} scale={1.5} />
      <HexPortal position={[3, 3.5, -9]} scale={1} />

      <EnergyOrb position={[-7, 3, -6]} color="#7c3aed" />
      <EnergyOrb position={[7, 2, -7]} color="#06b6d4" />
      <EnergyOrb position={[-2, 4, -10]} color="#a855f7" />

      <ScanLine />
      <DataStream />
    </>
  );
}

export default function LoginScene3D() {
  return (
    <Canvas
      camera={{ position: [0, 1.5, 8], fov: 60 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false, powerPreference: "low-power" }}
    >
      <ArenaScene />
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={1.05}
          luminanceThreshold={0.18}
          luminanceSmoothing={0.85}
          radius={0.9}
        />
      </EffectComposer>
    </Canvas>
  );
}
