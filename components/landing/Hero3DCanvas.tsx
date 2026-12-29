"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { tokens } from "@/lib/tokens";

const SHADER_VERT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z += sin(pos.x * 1.4 + uTime * 0.45) * 0.16 + cos(pos.y * 1.8 + uTime * 0.38) * 0.12;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SHADER_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uIvory;
  uniform vec3 uEmerald;
  uniform vec3 uSage;
  uniform vec3 uAmber;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float t = uTime * 0.28;

    float wave1 = sin(p.x * 1.9 + t * 1.3 + sin(p.y * 1.5 - t) * 0.65) * 0.5 + 0.5;
    float wave2 = cos(p.y * 2.1 - t * 1.1 + cos(p.x * 1.6 + t) * 0.55) * 0.5 + 0.5;
    float mixAmt = smoothstep(0.15, 0.9, wave1 * 0.6 + wave2 * 0.4);

    vec3 color = mix(uIvory, uSage, mixAmt * 0.36);
    color = mix(color, uEmerald, smoothstep(0.55, 1.0, wave1) * 0.22);
    color = mix(color, uAmber, smoothstep(0.45, 0.98, wave2 * (1.0 - wave1 * 0.35)) * 0.24);

    // Soft radial vignette so the shader melts seamlessly into ivory canvas
    float dist = length(p * vec2(0.95, 1.05));
    float alpha = (1.0 - smoothstep(0.42, 1.08, dist)) * 0.85;

    gl_FragColor = vec4(color, alpha);
  }
`;

function SilkShaderGradient() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIvory: { value: new THREE.Color("#FAF8F3") },
      uEmerald: { value: new THREE.Color("#065F46") },
      uSage: { value: new THREE.Color("#9CCAB7") },
      uAmber: { value: new THREE.Color("#E29A32") },
    }),
    []
  );

  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return (
    <mesh position={[0, 0, -2.1]} scale={[6.8, 5.4, 1]}>
      <planeGeometry args={[1, 1, 32, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={SHADER_VERT}
        fragmentShader={SHADER_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function InvoiceSlab({
  position,
  rotation,
  scale = [1.85, 2.35, 0.085],
  color = tokens.colors.surface,
  accentColor = tokens.colors.emerald,
  badgeColor = tokens.colors.successSoft,
  dotColor = tokens.colors.success,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: [number, number, number];
  color?: string;
  accentColor?: string;
  badgeColor?: string;
  dotColor?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={scale} radius={0.15} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={color}
          roughness={0.18}
          metalness={0.04}
          clearcoat={0.72}
          clearcoatRoughness={0.14}
          reflectivity={0.65}
        />
      </RoundedBox>
      {/* Fine gold/emerald top accent bar */}
      <mesh position={[0, scale[1] * 0.34, scale[2] * 0.56]}>
        <planeGeometry args={[scale[0] * 0.72, 0.17]} />
        <meshStandardMaterial color={accentColor} roughness={0.28} metalness={0.12} />
      </mesh>
      {/* Simulated ledger lines */}
      {[0.12, -0.06, -0.24].map((y, idx) => (
        <mesh
          key={idx}
          position={[-scale[0] * (0.06 + idx * 0.06), y, scale[2] * 0.56]}
        >
          <planeGeometry args={[scale[0] * (0.64 - idx * 0.14), 0.072]} />
          <meshStandardMaterial color={tokens.colors.hairlineStrong} roughness={0.55} />
        </mesh>
      ))}
      {/* Approval stamp footer */}
      <mesh position={[0, -scale[1] * 0.3, scale[2] * 0.56]}>
        <planeGeometry args={[scale[0] * 0.72, 0.24]} />
        <meshStandardMaterial color={badgeColor} roughness={0.48} />
      </mesh>
      <mesh position={[-scale[0] * 0.22, -scale[1] * 0.3, scale[2] * 0.6]}>
        <circleGeometry args={[0.068, 28]} />
        <meshStandardMaterial color={dotColor} roughness={0.25} />
      </mesh>
    </group>
  );
}

function RupeeDisc({
  position,
  color = tokens.colors.emerald,
  scale = 1,
}: {
  position: [number, number, number];
  color?: string;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]} scale={scale}>
      <mesh castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.11, 48]} />
        <meshPhysicalMaterial
          color={color}
          metalness={0.62}
          roughness={0.16}
          clearcoat={0.85}
          clearcoatRoughness={0.1}
        />
      </mesh>
      <mesh position={[0, 0.058, 0]}>
        <torusGeometry args={[0.31, 0.024, 18, 48]} />
        <meshStandardMaterial
          color={tokens.colors.surface}
          metalness={0.35}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.06, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.038]} />
        <meshStandardMaterial color={tokens.colors.surface} />
      </mesh>
      <mesh position={[0, 0.06, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.038]} />
        <meshStandardMaterial color={tokens.colors.surface} />
      </mesh>
    </group>
  );
}

function SceneRig({ scrollProgress }: { scrollProgress: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      const maxTilt = 0.115;
      pointer.current.x = THREE.MathUtils.lerp(pointer.current.x, state.pointer.x, 0.055);
      pointer.current.y = THREE.MathUtils.lerp(pointer.current.y, state.pointer.y, 0.055);

      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.current.x * maxTilt - scrollProgress * 0.22,
        Math.min(1, dt * 4)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -pointer.current.y * maxTilt * 0.72 + 0.06,
        Math.min(1, dt * 4)
      );
      groupRef.current.position.y = -scrollProgress * 0.42;
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += dt * 0.16;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z -= dt * 0.11;
    }
  });

  const amberRing = useMemo(() => new THREE.Color(tokens.colors.amberBright), []);
  const emeraldRing = useMemo(() => new THREE.Color(tokens.colors.emerald), []);

  return (
    <>
      <SilkShaderGradient />

      <group ref={groupRef}>
        <Float speed={1.45} rotationIntensity={0.14} floatIntensity={0.44}>
          <InvoiceSlab
            position={[0.08, 0.14, 0.2]}
            rotation={[0.04, -0.22, 0.05]}
            accentColor={tokens.colors.emerald}
            badgeColor={tokens.colors.successSoft}
            dotColor={tokens.colors.success}
          />
        </Float>

        <Float speed={1.2} rotationIntensity={0.16} floatIntensity={0.36}>
          <InvoiceSlab
            position={[-1.18, -0.22, -0.75]}
            rotation={[-0.08, 0.28, -0.14]}
            scale={[1.55, 2.0, 0.072]}
            color={tokens.colors.amberSoft}
            accentColor={tokens.colors.amberBright}
            badgeColor={tokens.colors.surface}
            dotColor={tokens.colors.amber}
          />
        </Float>

        <Float speed={1.75} rotationIntensity={0.18} floatIntensity={0.38}>
          <InvoiceSlab
            position={[1.34, -0.42, -0.88]}
            rotation={[0.08, -0.35, 0.12]}
            scale={[1.35, 1.75, 0.064]}
            color={tokens.colors.emeraldSoft}
            accentColor={tokens.colors.teal}
            badgeColor={tokens.colors.surface}
            dotColor={tokens.colors.teal}
          />
        </Float>

        {/* Precision machined ₹ discs */}
        <Float speed={2.1} rotationIntensity={0.55} floatIntensity={0.62}>
          <RupeeDisc position={[-1.68, 1.18, 0.24]} color={tokens.colors.emerald} scale={0.96} />
        </Float>
        <Float speed={1.85} rotationIntensity={0.48} floatIntensity={0.54}>
          <RupeeDisc position={[1.76, 0.92, -0.08]} color={tokens.colors.amberBright} scale={0.84} />
        </Float>
        <Float speed={2.3} rotationIntensity={0.68} floatIntensity={0.48}>
          <RupeeDisc position={[0.98, -1.56, 0.56]} color={tokens.colors.teal} scale={0.66} />
        </Float>
        <Float speed={1.95} rotationIntensity={0.52} floatIntensity={0.44}>
          <RupeeDisc position={[-1.36, -1.42, 0.34]} color={tokens.colors.clay} scale={0.54} />
        </Float>

        {/* Dual astrolabe orbital rings */}
        <mesh ref={ringARef} rotation={[Math.PI / 2.25, 0.22, 0.1]} position={[0, 0, -0.62]}>
          <torusGeometry args={[2.38, 0.017, 18, 120]} />
          <meshStandardMaterial color={amberRing} transparent opacity={0.48} roughness={0.22} metalness={0.55} />
        </mesh>
        <mesh ref={ringBRef} rotation={[Math.PI / 1.9, -0.32, 0.2]} position={[0, 0.08, -0.78]}>
          <torusGeometry args={[2.72, 0.012, 16, 120]} />
          <meshStandardMaterial color={emeraldRing} transparent opacity={0.24} roughness={0.25} metalness={0.45} />
        </mesh>
      </group>
    </>
  );
}

export default function Hero3DCanvas({
  scrollProgress,
  paused,
}: {
  scrollProgress: number;
  paused: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [0, 0.1, 6.25], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 6, 5]} intensity={1.2} color={tokens.colors.surface} />
      <pointLight position={[-4, 2, 3]} intensity={0.65} color={tokens.colors.emeraldSoft} />
      <pointLight position={[4, -2, 2]} intensity={0.55} color={tokens.colors.amberSoft} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.7}
          position={[0, 5, 4]}
          scale={[10, 4, 1]}
          color={tokens.colors.surface}
        />
        <Lightformer
          form="circle"
          intensity={1.15}
          position={[-5, 2, 2]}
          scale={4}
          color={tokens.colors.emeraldBorder}
        />
        <Lightformer
          form="circle"
          intensity={1.0}
          position={[5, -2, 2]}
          scale={4}
          color={tokens.colors.amberBorder}
        />
      </Environment>
      <SceneRig scrollProgress={scrollProgress} />
    </Canvas>
  );
}
