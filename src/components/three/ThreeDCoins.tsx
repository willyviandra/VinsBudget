"use client";

import { useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { SceneShell, usePrefersReducedMotion } from "@/components/three/SceneShell";

function GrowthScene() {
  const rootRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const { pointer } = useThree();
  const reducedMotion = usePrefersReducedMotion();

  useFrame((state, delta) => {
    if (!rootRef.current || reducedMotion) return;
    const targetY = -0.25 + pointer.x * 0.24 + Math.sin(state.clock.elapsedTime * 0.5) * 0.08;
    const targetX = 0.12 + pointer.y * -0.14;
    const targetScale = hovered ? 1.05 : 1;

    rootRef.current.rotation.y = THREE.MathUtils.lerp(
      rootRef.current.rotation.y,
      targetY,
      Math.min(delta * 4, 1),
    );
    rootRef.current.rotation.x = THREE.MathUtils.lerp(
      rootRef.current.rotation.x,
      targetX,
      Math.min(delta * 4, 1),
    );
    rootRef.current.scale.setScalar(
      THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, Math.min(delta * 4, 1)),
    );
  });

  return (
    <group
      ref={rootRef}
      position={[0, -0.15, 0]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <Float speed={reducedMotion ? 0 : 1.6} floatIntensity={reducedMotion ? 0 : 0.25}>
        {/* Tiga pilar grafik pertumbuhan 3D */}
        <RoundedBox args={[0.48, 0.85, 0.48]} radius={0.1} smoothness={4} position={[-0.78, -0.35, 0]}>
          <meshStandardMaterial color="#063B2D" roughness={0.3} metalness={0.2} />
        </RoundedBox>
        <RoundedBox args={[0.48, 1.32, 0.48]} radius={0.1} smoothness={4} position={[-0.12, -0.11, 0]}>
          <meshStandardMaterial color="#087F5B" roughness={0.28} metalness={0.2} />
        </RoundedBox>
        <RoundedBox args={[0.48, 1.82, 0.48]} radius={0.1} smoothness={4} position={[0.54, 0.14, 0]}>
          <meshStandardMaterial color="#20B486" roughness={0.24} metalness={0.25} />
        </RoundedBox>

        {/* Tumpukan koin emas di sisi kanan */}
        <group position={[1.28, -0.58, 0.28]}>
          {[0, 0.11, 0.22, 0.33, 0.44].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0]}>
              <cylinderGeometry args={[0.34, 0.34, 0.08, 28]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#D9B85B" : "#F2DF9B"}
                metalness={0.86}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>

        {/* Koin emas melayang di puncak grafik */}
        <group position={[0.54, 1.38, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.34, 0.075, 32]} />
            <meshStandardMaterial color="#D9B85B" metalness={0.88} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.025, 10, 28]} />
            <meshStandardMaterial color="#F2DF9B" metalness={0.92} roughness={0.16} />
          </mesh>
        </group>
      </Float>

      <Sparkles
        count={16}
        scale={[3.8, 2.5, 2]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.3}
        opacity={0.7}
        color="#D9B85B"
      />
    </group>
  );
}

export default function ThreeDCoins({
  className = "h-[210px] w-full",
}: {
  className?: string;
}) {
  return (
    <SceneShell
      className={className}
      cameraPosition={[0, 0.45, 4.4]}
      fov={38}
      shadowY={-0.95}
      fallbackTitle="Pertumbuhan Aset & Anggaran"
      fallbackSubtitle="Visualisasi progres emerald & emas"
    >
      <GrowthScene />
    </SceneShell>
  );
}
