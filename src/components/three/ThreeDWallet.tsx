"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Float, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { SceneShell, usePrefersReducedMotion } from "@/components/three/SceneShell";

function GoldCoin({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  spinSpeed = 0.65,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  spinSpeed?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const reducedMotion = usePrefersReducedMotion();

  useFrame((_, delta) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y += delta * spinSpeed;
  });

  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      {/* Badan koin emas */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.08, 36]} />
        <meshStandardMaterial color="#D9B85B" metalness={0.86} roughness={0.2} />
      </mesh>
      {/* Cincin tepi koin lembut */}
      <mesh position={[0, 0, 0.042]}>
        <torusGeometry args={[0.31, 0.028, 12, 32]} />
        <meshStandardMaterial color="#F2DF9B" metalness={0.9} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0, -0.042]}>
        <torusGeometry args={[0.31, 0.028, 12, 32]} />
        <meshStandardMaterial color="#F2DF9B" metalness={0.9} roughness={0.16} />
      </mesh>
      {/* Simbol batang mata uang di tengah */}
      <mesh position={[0, 0, 0.045]}>
        <boxGeometry args={[0.06, 0.28, 0.02]} />
        <meshStandardMaterial color="#063B2D" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.045]}>
        <boxGeometry args={[0.06, 0.28, 0.02]} />
        <meshStandardMaterial color="#063B2D" metalness={0.4} roughness={0.35} />
      </mesh>
    </group>
  );
}

function WalletAssembly({ variant }: { variant: "hero" | "auth" }) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const { pointer } = useThree();
  const reducedMotion = usePrefersReducedMotion();

  // Rising growth arrow shape matching VinsBudget's emblem
  const arrowGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.85, -0.35);
    shape.lineTo(-0.28, 0.16);
    shape.lineTo(0.05, -0.08);
    shape.lineTo(0.68, 0.46);
    shape.lineTo(0.54, 0.56);
    shape.lineTo(0.95, 0.68);
    shape.lineTo(0.84, 0.26);
    shape.lineTo(0.75, 0.36);
    shape.lineTo(0.06, -0.22);
    shape.lineTo(-0.28, 0.02);
    shape.lineTo(-0.76, -0.44);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (reducedMotion) return;

    const targetRotY = -0.22 + pointer.x * 0.28 + Math.sin(state.clock.elapsedTime * 0.45) * 0.06;
    const targetRotX = 0.1 + pointer.y * -0.16;
    const targetScale = hovered ? 1.04 : 1;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotY,
      Math.min(delta * 4.5, 1),
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      Math.min(delta * 4.5, 1),
    );
    groupRef.current.scale.setScalar(
      THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, Math.min(delta * 5, 1)),
    );
  });

  return (
    <group
      ref={groupRef}
      position={[0, -0.05, 0]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <Float
        speed={reducedMotion ? 0 : 1.7}
        rotationIntensity={reducedMotion ? 0 : 0.12}
        floatIntensity={reducedMotion ? 0 : 0.32}
      >
        {/* Badan utama dompet Deep Emerald */}
        <RoundedBox args={[2.35, 1.56, 0.56]} radius={0.18} smoothness={5} position={[0, 0, 0]}>
          <meshStandardMaterial color="#063B2D" roughness={0.34} metalness={0.18} />
        </RoundedBox>

        {/* Lapisan depan dompet Emerald Green */}
        <RoundedBox args={[2.22, 1.38, 0.14]} radius={0.14} smoothness={4} position={[0, -0.04, 0.27]}>
          <meshStandardMaterial color="#087F5B" roughness={0.3} metalness={0.14} />
        </RoundedBox>

        {/* Kartu finansial Mint & Soft Mint yang menyembul */}
        <RoundedBox
          args={[1.65, 0.92, 0.05]}
          radius={0.09}
          smoothness={4}
          position={[-0.18, 0.62, -0.06]}
          rotation={[0, 0, 0.08]}
        >
          <meshStandardMaterial color="#20B486" roughness={0.22} metalness={0.25} />
        </RoundedBox>
        <RoundedBox
          args={[1.45, 0.84, 0.045]}
          radius={0.08}
          smoothness={4}
          position={[0.16, 0.72, -0.14]}
          rotation={[0, 0, -0.06]}
        >
          <meshStandardMaterial color="#D8F4E8" roughness={0.25} metalness={0.12} />
        </RoundedBox>

        {/* Chip kartu warna Gold */}
        <RoundedBox
          args={[0.24, 0.18, 0.02]}
          radius={0.03}
          smoothness={2}
          position={[-0.64, 0.78, -0.025]}
          rotation={[0, 0, 0.08]}
        >
          <meshStandardMaterial color="#D9B85B" metalness={0.85} roughness={0.22} />
        </RoundedBox>

        {/* Pengait kancing dompet kanan & kancing emas */}
        <RoundedBox args={[0.56, 0.34, 0.18]} radius={0.12} smoothness={4} position={[1.05, -0.04, 0.28]}>
          <meshStandardMaterial color="#063B2D" roughness={0.32} metalness={0.22} />
        </RoundedBox>
        <mesh position={[1.02, -0.04, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.05, 24]} />
          <meshStandardMaterial color="#D9B85B" metalness={0.9} roughness={0.18} />
        </mesh>

        {/* Aksen panah pertumbuhan Mint Green di bagian depan */}
        <mesh geometry={arrowGeometry} position={[-0.08, -0.06, 0.35]} scale={0.96}>
          <meshStandardMaterial color="#D8F4E8" roughness={0.22} metalness={0.2} />
        </mesh>

        {/* Koin emas utama di atas dompet (sesuai logo VinsBudget) */}
        <GoldCoin position={[0.18, 1.05, 0.05]} scale={0.86} spinSpeed={0.55} />
      </Float>

      {/* Koin emas melayang & tumpukan koin */}
      <Float speed={reducedMotion ? 0 : 2.1} floatIntensity={reducedMotion ? 0 : 0.45}>
        <GoldCoin position={[-1.58, 0.45, 0.35]} rotation={[0.2, 0.4, -0.15]} scale={0.78} spinSpeed={0.8} />
      </Float>

      <Float speed={reducedMotion ? 0 : 1.85} floatIntensity={reducedMotion ? 0 : 0.35}>
        <GoldCoin position={[1.55, 0.72, -0.25]} rotation={[-0.15, -0.35, 0.2]} scale={0.62} spinSpeed={-0.75} />
      </Float>

      {/* Tumpukan koin emas di sebelah kanan bawah */}
      <group position={[1.45, -0.92, 0.32]}>
        {[0, 0.1, 0.2, 0.3].map((yOffset, idx) => (
          <mesh key={idx} position={[0, yOffset, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.075, 28]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#D9B85B" : "#F2DF9B"}
              metalness={0.85}
              roughness={0.22}
            />
          </mesh>
        ))}
      </group>

      {/* Dekorasi kristal geometris Emerald & Gold */}
      {variant === "hero" && (
        <>
          <Float speed={reducedMotion ? 0 : 1.5} floatIntensity={reducedMotion ? 0 : 0.4}>
            <mesh position={[-1.62, -0.68, -0.3]} rotation={[0.4, 0.6, 0.2]}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color="#20B486" roughness={0.18} metalness={0.35} />
            </mesh>
          </Float>
          <Sparkles
            count={24}
            scale={[4.8, 3.2, 2.5]}
            size={2.6}
            speed={reducedMotion ? 0 : 0.35}
            opacity={0.75}
            color="#D9B85B"
          />
          <Sparkles
            count={18}
            scale={[4.5, 3, 2.2]}
            size={2}
            speed={reducedMotion ? 0 : 0.28}
            opacity={0.55}
            color="#20B486"
          />
        </>
      )}
    </group>
  );
}

export default function ThreeDWallet({
  variant = "hero",
  className = "h-[340px] w-full sm:h-[420px]",
}: {
  variant?: "hero" | "auth";
  className?: string;
}) {
  return (
    <SceneShell
      className={className}
      cameraPosition={variant === "hero" ? [0, 0.35, 5.1] : [0, 0.25, 5.4]}
      fov={variant === "hero" ? 37 : 38}
      shadowY={-1.25}
      fallbackTitle="VinsBudget Emerald Wallet"
      fallbackSubtitle="Pengelolaan keuangan pribadi terorganisir"
    >
      <WalletAssembly variant={variant} />
    </SceneShell>
  );
}
