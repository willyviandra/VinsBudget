"use client";

import { useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { SceneShell, usePrefersReducedMotion } from "@/components/three/SceneShell";

function SavingsVaultAssembly({ progressPct }: { progressPct: number }) {
  const rootRef = useRef<THREE.Group>(null);
  const coinRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const { pointer } = useThree();
  const reducedMotion = usePrefersReducedMotion();

  const stackCount = Math.max(1, Math.min(7, Math.round((progressPct / 100) * 6) + 1));

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (rootRef.current) {
      const targetY = -0.2 + pointer.x * 0.24 + Math.sin(state.clock.elapsedTime * 0.45) * 0.08;
      const targetX = 0.08 + pointer.y * -0.14;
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
    }

    if (coinRef.current) {
      coinRef.current.rotation.z += delta * 1.15;
    }
  });

  return (
    <group
      ref={rootRef}
      position={[0, -0.15, 0]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <Float speed={reducedMotion ? 0 : 1.7} floatIntensity={reducedMotion ? 0 : 0.28}>
        {/* Badan celengan / brankas soft-3D emerald */}
        <RoundedBox args={[1.95, 1.42, 1.32]} radius={0.56} smoothness={6} position={[0, -0.05, 0]}>
          <meshStandardMaterial color="#087F5B" roughness={0.28} metalness={0.18} />
        </RoundedBox>

        {/* Aksen moncong/lingkar depan */}
        <mesh position={[-0.95, -0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.36, 0.24, 28]} />
          <meshStandardMaterial color="#0B956D" roughness={0.3} metalness={0.15} />
        </mesh>

        {/* Telinga celengan minimalis */}
        <RoundedBox
          args={[0.24, 0.34, 0.14]}
          radius={0.07}
          smoothness={3}
          position={[-0.45, 0.68, 0.36]}
          rotation={[0.18, 0, 0.2]}
        >
          <meshStandardMaterial color="#063B2D" roughness={0.32} metalness={0.2} />
        </RoundedBox>
        <RoundedBox
          args={[0.24, 0.34, 0.14]}
          radius={0.07}
          smoothness={3}
          position={[-0.45, 0.68, -0.36]}
          rotation={[-0.18, 0, 0.2]}
        >
          <meshStandardMaterial color="#063B2D" roughness={0.32} metalness={0.2} />
        </RoundedBox>

        {/* Kaki celengan */}
        {[
          [-0.48, -0.78, 0.36],
          [-0.48, -0.78, -0.36],
          [0.48, -0.78, 0.36],
          [0.48, -0.78, -0.36],
        ].map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <cylinderGeometry args={[0.14, 0.13, 0.24, 20]} />
            <meshStandardMaterial color="#063B2D" roughness={0.35} metalness={0.2} />
          </mesh>
        ))}

        {/* Slot koin berbingkai emas di bagian atas */}
        <RoundedBox args={[0.62, 0.08, 0.18]} radius={0.03} smoothness={3} position={[0.08, 0.67, 0]}>
          <meshStandardMaterial color="#D9B85B" metalness={0.88} roughness={0.2} />
        </RoundedBox>

        {/* Cincin indikator emas melingkari brankas */}
        <mesh position={[0.08, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.74, 0.035, 14, 40]} />
          <meshStandardMaterial color="#F2DF9B" metalness={0.9} roughness={0.18} />
        </mesh>
      </Float>

      {/* Koin emas yang melayang di atas slot celengan */}
      <Float speed={reducedMotion ? 0 : 2.3} floatIntensity={reducedMotion ? 0 : 0.45}>
        <mesh ref={coinRef} position={[0.08, 1.18, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.34, 0.34, 0.075, 32]} />
          <meshStandardMaterial color="#D9B85B" metalness={0.88} roughness={0.18} />
        </mesh>
      </Float>

      {/* Tumpukan koin emas yang mencerminkan progres tabungan */}
      <group position={[1.46, -0.78, 0.24]}>
        {Array.from({ length: stackCount }).map((_, idx) => (
          <mesh key={idx} position={[0, idx * 0.105, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 28]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#D9B85B" : "#F2DF9B"}
              metalness={0.86}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      <Sparkles
        count={20}
        scale={[4.2, 2.8, 2.2]}
        size={2.3}
        speed={reducedMotion ? 0 : 0.32}
        opacity={0.75}
        color="#D9B85B"
      />
    </group>
  );
}

export default function ThreeDSavings({
  progressPct = 50,
  className = "h-[260px] w-full sm:h-[300px]",
}: {
  progressPct?: number;
  className?: string;
}) {
  return (
    <SceneShell
      className={className}
      cameraPosition={[0, 0.45, 4.7]}
      fov={38}
      shadowY={-1.02}
      fallbackTitle="Target Tabungan Emerald"
      fallbackSubtitle={`${Math.round(progressPct)}% progres tercapai`}
    >
      <SavingsVaultAssembly progressPct={progressPct} />
    </SceneShell>
  );
}
