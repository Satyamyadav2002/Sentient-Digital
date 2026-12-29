"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { tokens } from "@/lib/tokens";

function InvoiceSlab({
  position,
  rotation,
  scale = [1.85, 2.35, 0.08],
  color = tokens.colors.surface,
  accentColor = tokens.colors.indigo,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: [number, number, number];
  color?: string;
  accentColor?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={scale} radius={0.14} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={color}
          roughness={0.22}
          metalness={0.04}
          clearcoat={0.6}
          clearcoatRoughness={0.18}
        />
      </RoundedBox>
      {/* Header stripe */}
      <mesh position={[0, scale[1] * 0.34, scale[2] * 0.56]}>
        <planeGeometry args={[scale[0] * 0.72, 0.18]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} />
      </mesh>
      {/* Simulated text lines */}
      {[0.12, -0.06, -0.24].map((y, idx) => (
        <mesh key={idx} position={[-scale[0] * (0.06 + idx * 0.06), y, scale[2] * 0.56]}>
          <planeGeometry args={[scale[0] * (0.64 - idx * 0.14), 0.075]} />
          <meshStandardMaterial color={tokens.colors.hairlineStrong} roughness={0.6} />
        </mesh>
      ))}
      {/* Approval check bar */}
      <mesh position={[0, -scale[1] * 0.3, scale[2] * 0.56]}>
        <planeGeometry args={[scale[0] * 0.72, 0.24]} />
        <meshStandardMaterial color={tokens.colors.successSoft} roughness={0.5} />
      </mesh>
      <mesh position={[-scale[0] * 0.22, -scale[1] * 0.3, scale[2] * 0.6]}>
        <circleGeometry args={[0.07, 24]} />
        <meshStandardMaterial color={tokens.colors.success} roughness={0.3} />
      </mesh>
    </group>
  );
}

function RupeeDisc({
  position,
  color = tokens.colors.indigo,
  scale = 1,
}: {
  position: [number, number, number];
  color?: string;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]} scale={scale}>
      <mesh castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.11, 40]} />
        <meshPhysicalMaterial
          color={color}
          metalness={0.55}
          roughness={0.18}
          clearcoat={0.75}
        />
      </mesh>
      <mesh position={[0, 0.058, 0]}>
        <torusGeometry args={[0.31, 0.025, 16, 40]} />
        <meshStandardMaterial
          color={tokens.colors.surface}
          metalness={0.3}
          roughness={0.25}
        />
      </mesh>
      {/* Stylized bar mark on coin face */}
      <mesh position={[0, 0.06, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.04]} />
        <meshStandardMaterial color={tokens.colors.surface} />
      </mesh>
      <mesh position={[0, 0.06, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.22, 0.04]} />
        <meshStandardMaterial color={tokens.colors.surface} />
      </mesh>
    </group>
  );
}

function SceneRig({ scrollProgress }: { scrollProgress: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    // Clamp tilt to <= 6 deg (~0.104 rad)
    const maxTilt = 0.105;
    pointer.current.x = THREE.MathUtils.lerp(pointer.current.x, state.pointer.x, 0.06);
    pointer.current.y = THREE.MathUtils.lerp(pointer.current.y, state.pointer.y, 0.06);

    groupRef.current.rotation.y =
      THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.current.x * maxTilt - scrollProgress * 0.18,
        Math.min(1, delta * 4)
      );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      -pointer.current.y * maxTilt * 0.7 + 0.06,
      Math.min(1, delta * 4)
    );
    groupRef.current.position.y = -scrollProgress * 0.45;
  });

  const ringColor = useMemo(() => new THREE.Color(tokens.colors.cyan), []);

  return (
    <group ref={groupRef}>
      <Float speed={1.5} rotationIntensity={0.14} floatIntensity={0.45}>
        <InvoiceSlab
          position={[0.1, 0.15, 0.15]}
          rotation={[0.04, -0.22, 0.05]}
          accentColor={tokens.colors.violet}
        />
      </Float>

      <Float speed={1.25} rotationIntensity={0.16} floatIntensity={0.35}>
        <InvoiceSlab
          position={[-1.15, -0.22, -0.75]}
          rotation={[-0.08, 0.28, -0.14]}
          scale={[1.55, 2.0, 0.07]}
          color={tokens.colors.cyanSoft}
          accentColor={tokens.colors.cyan}
        />
      </Float>

      <Float speed={1.8} rotationIntensity={0.18} floatIntensity={0.4}>
        <InvoiceSlab
          position={[1.3, -0.45, -0.9]}
          rotation={[0.08, -0.36, 0.12]}
          scale={[1.35, 1.75, 0.06]}
          color={tokens.colors.roseSoft}
          accentColor={tokens.colors.rose}
        />
      </Float>

      {/* Floating ₹ discs */}
      <Float speed={2.2} rotationIntensity={0.6} floatIntensity={0.65}>
        <RupeeDisc position={[-1.65, 1.15, 0.2]} color={tokens.colors.violet} scale={0.98} />
      </Float>
      <Float speed={1.9} rotationIntensity={0.5} floatIntensity={0.55}>
        <RupeeDisc position={[1.75, 0.9, -0.1]} color={tokens.colors.cyan} scale={0.82} />
      </Float>
      <Float speed={2.4} rotationIntensity={0.7} floatIntensity={0.5}>
        <RupeeDisc position={[0.95, -1.55, 0.55]} color={tokens.colors.success} scale={0.66} />
      </Float>
      <Float speed={2.0} rotationIntensity={0.55} floatIntensity={0.45}>
        <RupeeDisc position={[-1.35, -1.45, 0.35]} color={tokens.colors.warning} scale={0.55} />
      </Float>

      {/* Subtle orbiting glass halo */}
      <mesh rotation={[Math.PI / 2.25, 0.2, 0.1]} position={[0, 0, -0.6]}>
        <torusGeometry args={[2.35, 0.018, 16, 100]} />
        <meshStandardMaterial color={ringColor} transparent opacity={0.4} roughness={0.2} />
      </mesh>
    </group>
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
      camera={{ position: [0, 0.1, 6.2], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[5, 6, 5]} intensity={1.15} color={tokens.colors.surface} />
      <pointLight position={[-4, 2, 3]} intensity={0.6} color={tokens.colors.indigoSoft} />
      <pointLight position={[4, -2, 2]} intensity={0.45} color={tokens.colors.cyanSoft} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[0, 5, 4]}
          scale={[10, 4, 1]}
          color={tokens.colors.surface}
        />
        <Lightformer
          form="circle"
          intensity={1.1}
          position={[-5, 2, 2]}
          scale={4}
          color={tokens.colors.indigoBorder}
        />
        <Lightformer
          form="circle"
          intensity={0.9}
          position={[5, -2, 2]}
          scale={4}
          color={tokens.colors.cyanBorder}
        />
      </Environment>
      <SceneRig scrollProgress={scrollProgress} />
    </Canvas>
  );
}
