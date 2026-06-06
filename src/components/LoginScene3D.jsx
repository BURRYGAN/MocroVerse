import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Stars } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useRef, useState } from "react";
import * as THREE from "three";

/* ── PALETTE ──────────────────────────────────────────────────── */
const BODY_COLOR = "#1a1a2e";
const PURPLE = "#7c3aed";
const CYAN = "#06b6d4";

/* ── GEOMETRY BUILDERS ────────────────────────────────────────── *
 * Every geometry below is built once per mount via lazy useState so
 * react-hooks/purity stays happy. Builders are pure constructions —
 * no randomness, no side effects.
 *
 * On LatheGeometry vs ExtrudeGeometry for the controller body:
 *   LatheGeometry produces solids of revolution (vases, cups, domes).
 *   A controller body is bilaterally symmetric, not radially symmetric,
 *   so Lathe forces it into a UFO shape. The honest tool for the body
 *   silhouette is ExtrudeGeometry from a Shape, smoothed up-front by
 *   CatmullRomCurve3. LatheGeometry is used where it actually fits:
 *   the small dome of each thumbstick cap.
 * ───────────────────────────────────────────────────────────────── */

/** Front silhouette of the controller (central housing + two integrated
 *  grips). 11 hand-tuned points on the right side are mirrored to the
 *  left, smoothed with a closed CatmullRomCurve3, then committed to a
 *  Shape and extruded with a generous bevel so every visible edge is
 *  rounded. */
function buildControllerBody() {
  const right = [
    [0.0, 0.95],
    [0.85, 1.05],
    [1.65, 0.95],
    [2.25, 0.55],
    [2.55, 0.0],
    [2.55, -0.55],
    [2.25, -1.25],
    [1.7, -1.65],
    [1.0, -1.6],
    [0.45, -1.0],
    [0.0, -0.7],
  ];
  const left = right.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  const outline = [...right, ...left];

  const v3 = outline.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const curve = new THREE.CatmullRomCurve3(v3, true, "catmullrom", 0.5);
  const points = curve.getPoints(240);

  const shape = new THREE.Shape();
  shape.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    shape.lineTo(points[i].x, points[i].y);
  }
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.55,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.28,
    bevelSegments: 12,
    curveSegments: 32,
    steps: 1,
  });
}

/** Thumbstick rubber cap — a small dome, which IS a solid of revolution,
 *  so LatheGeometry is the natural fit. */
function buildThumbstickCap() {
  const profile = [
    new THREE.Vector2(0.0, 0.13),
    new THREE.Vector2(0.07, 0.12),
    new THREE.Vector2(0.14, 0.1),
    new THREE.Vector2(0.18, 0.05),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.2, -0.05),
    new THREE.Vector2(0.16, -0.09),
    new THREE.Vector2(0.0, -0.09),
  ];
  return new THREE.LatheGeometry(profile, 48);
}

/** Touchpad — rounded-rect Shape extruded with a small bevel. */
function buildTouchpad(w = 1.5, h = 0.65, r = 0.14) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 18,
  });
}

/** Light bar — TubeGeometry along a closed CatmullRomCurve3 of 8
 *  corner points, traced around the touchpad. This is the controller's
 *  signature glowing rim. */
function buildLightBar(w = 1.65, h = 0.78, r = 0.16) {
  const pts = [
    new THREE.Vector3(-w / 2 + r, -h / 2, 0),
    new THREE.Vector3(w / 2 - r, -h / 2, 0),
    new THREE.Vector3(w / 2, -h / 2 + r, 0),
    new THREE.Vector3(w / 2, h / 2 - r, 0),
    new THREE.Vector3(w / 2 - r, h / 2, 0),
    new THREE.Vector3(-w / 2 + r, h / 2, 0),
    new THREE.Vector3(-w / 2, h / 2 - r, 0),
    new THREE.Vector3(-w / 2, -h / 2 + r, 0),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.4);
  return new THREE.TubeGeometry(curve, 140, 0.022, 10, true);
}

/** D-pad cross — plus-shaped Shape extruded with a small bevel. */
function buildDpad(a = 0.06, l = 0.18) {
  const shape = new THREE.Shape();
  shape.moveTo(-l, -a);
  shape.lineTo(-a, -a);
  shape.lineTo(-a, -l);
  shape.lineTo(a, -l);
  shape.lineTo(a, -a);
  shape.lineTo(l, -a);
  shape.lineTo(l, a);
  shape.lineTo(a, a);
  shape.lineTo(a, l);
  shape.lineTo(-a, l);
  shape.lineTo(-a, a);
  shape.lineTo(-l, a);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
}

/** Subtle ridge running along one grip — TubeGeometry on a 4-point
 *  CatmullRomCurve3 to give the grip some neon piping. */
function buildGripRidge(side /* 1 right, -1 left */) {
  const pts = [
    new THREE.Vector3(side * 0.95, -0.65, 0.45),
    new THREE.Vector3(side * 1.55, -0.95, 0.45),
    new THREE.Vector3(side * 1.95, -1.3, 0.45),
    new THREE.Vector3(side * 1.6, -1.6, 0.45),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 32, 0.022, 8, false);
}

/* ── HERO CONTROLLER ──────────────────────────────────────────── */

function Controller() {
  const grp = useRef(null);
  const psBtn = useRef(null);

  const [bodyGeo] = useState(buildControllerBody);
  const [capGeo] = useState(buildThumbstickCap);
  const [tpGeo] = useState(buildTouchpad);
  const [lbGeo] = useState(buildLightBar);
  const [dpGeo] = useState(buildDpad);
  const [ridgeR] = useState(() => buildGripRidge(1));
  const [ridgeL] = useState(() => buildGripRidge(-1));

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (grp.current) {
      grp.current.rotation.y = t * 0.22;
      grp.current.position.y = Math.sin(t * 0.7) * 0.2;
    }
    if (psBtn.current) {
      psBtn.current.material.emissiveIntensity =
        1.4 + Math.sin(t * 2.2) * 0.4;
    }
  });

  // Front face plane sits at z = depth + bevelThickness = 0.55 + 0.28
  const FRONT = 0.83;

  // ABXY diamond on the right side of the front face
  const ABXY = [
    { id: "sq", p: [1.55, 0.2, FRONT - 0.02], c: "#f472b6" },
    { id: "x", p: [1.85, -0.1, FRONT - 0.02], c: "#a78bfa" },
    { id: "ci", p: [2.15, 0.2, FRONT - 0.02], c: "#22d3ee" },
    { id: "tr", p: [1.85, 0.5, FRONT - 0.02], c: "#facc15" },
  ];

  return (
    <group
      ref={grp}
      position={[0.6, 0, 0]}
      rotation={[0, -0.25, 0]}
      scale={0.78}
    >
      {/* ── Body ── deep neutral with a subtle purple emissive bias */}
      <mesh geometry={bodyGeo}>
        <meshStandardMaterial
          color={BODY_COLOR}
          emissive={PURPLE}
          emissiveIntensity={0.1}
          metalness={0.9}
          roughness={0.18}
        />
      </mesh>

      {/* ── Grip accent tubes ── purple neon piping along each grip */}
      <mesh geometry={ridgeR}>
        <meshStandardMaterial
          color={PURPLE}
          emissive={PURPLE}
          emissiveIntensity={1.4}
        />
      </mesh>
      <mesh geometry={ridgeL}>
        <meshStandardMaterial
          color={PURPLE}
          emissive={PURPLE}
          emissiveIntensity={1.4}
        />
      </mesh>

      {/* ── Touchpad ── flat dark panel sitting on the front face */}
      <mesh geometry={tpGeo} position={[0, 0.45, FRONT - 0.05]}>
        <meshStandardMaterial
          color="#0a0a18"
          metalness={0.95}
          roughness={0.08}
          emissive={PURPLE}
          emissiveIntensity={0.04}
        />
      </mesh>

      {/* ── Light bar ── neon tube traced around the touchpad */}
      <mesh geometry={lbGeo} position={[0, 0.45, FRONT + 0.04]}>
        <meshStandardMaterial
          color={PURPLE}
          emissive={PURPLE}
          emissiveIntensity={2.2}
        />
      </mesh>

      {/* ── Thumbsticks ── recessed cylinder ring + LatheGeometry rubber
                           cap + a small SphereGeometry centre (literal
                           spec ask) */}
      {[
        [-0.85, -0.45, FRONT - 0.05],
        [0.95, -0.45, FRONT - 0.05],
      ].map(([x, y, z]) => (
        <group
          key={`stk-${x}`}
          position={[x, y, z]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <mesh>
            <cylinderGeometry args={[0.3, 0.34, 0.1, 36]} />
            <meshStandardMaterial
              color="#08080f"
              metalness={0.95}
              roughness={0.06}
              emissive={PURPLE}
              emissiveIntensity={0.18}
            />
          </mesh>
          <mesh geometry={capGeo} position={[0, 0.07, 0]}>
            <meshStandardMaterial
              color="#15151f"
              metalness={0.4}
              roughness={0.45}
            />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.07, 24, 24]} />
            <meshStandardMaterial
              color="#1f1f30"
              metalness={0.85}
              roughness={0.15}
            />
          </mesh>
        </group>
      ))}

      {/* ── D-pad ── on the left side of the front face */}
      <mesh geometry={dpGeo} position={[-1.7, 0.25, FRONT - 0.02]}>
        <meshStandardMaterial
          color="#0e0e1c"
          metalness={0.9}
          roughness={0.15}
          emissive={PURPLE}
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* ── ABXY buttons ── colored emissive cylinders */}
      {ABXY.map((b) => (
        <mesh key={b.id} position={b.p} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.08, 28]} />
          <meshStandardMaterial
            color={b.c}
            emissive={b.c}
            emissiveIntensity={1.3}
            metalness={0.6}
            roughness={0.25}
          />
        </mesh>
      ))}

      {/* ── Create / Options pills */}
      <mesh
        position={[-0.45, 0.7, FRONT - 0.04]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.055, 0.055, 0.04, 18]} />
        <meshStandardMaterial color="#0a0a14" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh
        position={[0.45, 0.7, FRONT - 0.04]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.055, 0.055, 0.04, 18]} />
        <meshStandardMaterial color="#0a0a14" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* ── PS button ── breathing glow dot below the touchpad */}
      <mesh
        ref={psBtn}
        position={[0, -0.2, FRONT - 0.03]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.08, 0.08, 0.04, 24]} />
        <meshStandardMaterial
          color={PURPLE}
          emissive={PURPLE}
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* ── Shoulder buttons (L1 / R1) */}
      <mesh
        position={[-1.8, 1.15, FRONT - 0.25]}
        rotation={[0, 0, 0.18]}
      >
        <cylinderGeometry args={[0.13, 0.13, 0.7, 28]} />
        <meshStandardMaterial
          color="#0e0e1c"
          metalness={0.9}
          roughness={0.15}
          emissive={PURPLE}
          emissiveIntensity={0.1}
        />
      </mesh>
      <mesh
        position={[1.8, 1.15, FRONT - 0.25]}
        rotation={[0, 0, -0.18]}
      >
        <cylinderGeometry args={[0.13, 0.13, 0.7, 28]} />
        <meshStandardMaterial
          color="#0e0e1c"
          metalness={0.9}
          roughness={0.15}
          emissive={PURPLE}
          emissiveIntensity={0.1}
        />
      </mesh>
    </group>
  );
}

/* ── BACKGROUND PROPS ─────────────────────────────────────────── */

function NeonGrid() {
  const ref = useRef(null);
  const [lines] = useState(() => {
    const geo = new THREE.BufferGeometry();
    const v = [];
    const c = 40;
    for (let i = -c; i <= c; i += 1) {
      v.push(-c, 0, i, c, 0, i);
    }
    for (let i = -c; i <= c; i += 1) {
      v.push(i, 0, -c, i, 0, c);
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return geo;
  });

  useFrame((state) => {
    if (!ref.current) return;
    // Wraps on the 1-unit grid spacing so the scroll loops seamlessly.
    ref.current.position.z = (state.clock.elapsedTime * 1.6) % 4;
  });

  return (
    <group position={[0, -3.5, -2]}>
      <lineSegments ref={ref} geometry={lines}>
        <lineBasicMaterial color={PURPLE} transparent opacity={0.4} />
      </lineSegments>
    </group>
  );
}

function FallingParticles() {
  const pts = useRef(null);
  const COUNT = 500;

  const [positions] = useState(() => {
    const a = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      a[i * 3] = (Math.random() - 0.5) * 28;
      a[i * 3 + 1] = (Math.random() - 0.5) * 14;
      a[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    }
    return a;
  });
  const [speeds] = useState(() =>
    Array.from({ length: COUNT }, () => 0.004 + Math.random() * 0.012)
  );

  useFrame(() => {
    if (!pts.current) return;
    const a = pts.current.geometry.attributes.position.array;
    for (let i = 0; i < COUNT; i += 1) {
      a[i * 3 + 1] -= speeds[i];
      if (a[i * 3 + 1] < -7) {
        a[i * 3 + 1] = 7;
        a[i * 3] = (Math.random() - 0.5) * 28;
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
        size={0.035}
        color={CYAN}
        transparent
        opacity={0.7}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

/* ── SCENE ────────────────────────────────────────────────────── */

function Scene() {
  return (
    <>
      <fog attach="fog" args={["#02020e", 9, 32]} />

      {/* Lights — strong purple key from upper-left, cyan rim from
       *  lower-right, soft white ambient + a gentle front fill so the
       *  metalness 0.9 surfaces actually catch highlights. */}
      <ambientLight intensity={0.45} />
      <pointLight position={[-6, 5, 4]} intensity={6} color={PURPLE} />
      <pointLight position={[6, -3, 4]} intensity={4} color={CYAN} />
      <pointLight position={[0, 0, 7]} intensity={1.8} color="#ffffff" />

      {/* Procedural IBL via drei Lightformers — no HDR download, the
       *  metal materials still get something real to reflect. */}
      <Environment background={false} resolution={128}>
        <Lightformer
          intensity={1.4}
          rotation-x={Math.PI / 2}
          position={[0, 6, 0]}
          scale={[14, 14, 1]}
        />
        <Lightformer
          intensity={2}
          color={PURPLE}
          position={[-5, 2, 5]}
          scale={[5, 5, 1]}
        />
        <Lightformer
          intensity={1.6}
          color={CYAN}
          position={[5, -2, 5]}
          scale={[5, 5, 1]}
        />
      </Environment>

      {/* Deep-space stars */}
      <Stars
        radius={90}
        depth={60}
        count={3500}
        factor={3}
        fade
        speed={0.3}
      />

      <NeonGrid />
      <FallingParticles />

      <Controller />
    </>
  );
}

/* ── CANVAS ───────────────────────────────────────────────────── */

export default function LoginScene3D() {
  return (
    <Canvas
      camera={{ position: [0, 1, 7], fov: 55 }}
      dpr={[1, 1.75]}
      // alpha:true so the CSS glow-orb / blend layers in LoginBackground
      // show through behind the scene.
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <Scene />
      <EffectComposer multisampling={0}>
        <Bloom
          intensity={1.1}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.85}
          radius={0.9}
        />
      </EffectComposer>
    </Canvas>
  );
}
