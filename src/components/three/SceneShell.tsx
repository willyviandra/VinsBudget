"use client";

import { Component, type ReactNode, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";

function subscribeNoop() {
  return () => {};
}

function getWebGLSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerSnapshot,
  );
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function Soft3DFallback({
  title = "VinsBudget 3D",
  subtitle = "Emerald Finance",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-[#E5EEE9] bg-gradient-to-br from-[#D8F4E8]/70 via-white to-[#F2DF9B]/35 p-6">
      <div className="relative flex flex-col items-center text-center">
        <div className="relative grid h-24 w-24 place-items-center rounded-3xl bg-gradient-to-br from-[#087F5B] to-[#063B2D] shadow-[0_20px_40px_-14px_rgba(6,59,45,0.45)]">
          <div className="h-10 w-10 rounded-full border-2 border-[#F2DF9B] bg-gradient-to-br from-[#F2DF9B] to-[#D9B85B] shadow-inner" />
          <div className="absolute -right-2 -top-2 h-6 w-6 rounded-lg bg-[#20B486] shadow-md" />
        </div>
        <p className="mt-4 text-sm font-bold text-[#102D25]">{title}</p>
        <p className="mt-0.5 text-xs text-[#73847D]">{subtitle}</p>
      </div>
    </div>
  );
}

export function SceneShell({
  children,
  cameraPosition = [0, 0.4, 5.2],
  fov = 38,
  className = "",
  fallbackTitle,
  fallbackSubtitle,
  shadowY = -1.35,
}: {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  shadowY?: number;
}) {
  const webglReady = useSyncExternalStore(
    subscribeNoop,
    getWebGLSnapshot,
    getServerSnapshot,
  );
  const reducedMotion = usePrefersReducedMotion();

  if (!webglReady) {
    return (
      <div className={className}>
        <Soft3DFallback title={fallbackTitle} subtitle={fallbackSubtitle} />
      </div>
    );
  }

  return (
    <div className={className}>
      <CanvasErrorBoundary
        fallback={<Soft3DFallback title={fallbackTitle} subtitle={fallbackSubtitle} />}
      >
        <Canvas
          dpr={[1, 1.75]}
          frameloop={reducedMotion ? "demand" : "always"}
          camera={{ position: cameraPosition, fov }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          className="h-full w-full"
        >
          <ambientLight intensity={0.75} color="#F7FAF8" />
          <hemisphereLight args={["#D8F4E8", "#063B2D", 0.55]} />
          <directionalLight position={[4, 6, 5]} intensity={1.45} color="#FFFFFF" />
          <directionalLight position={[-4, 2, -2]} intensity={0.55} color="#20B486" />
          <pointLight position={[2.2, 2.5, 3.2]} intensity={1.1} color="#F2DF9B" />

          {/* Local procedural studio reflections — zero remote network HDR fetch */}
          <Environment resolution={64}>
            <Lightformer
              form="rect"
              intensity={2.4}
              position={[0, 4, 2]}
              scale={[8, 4, 1]}
              color="#FFFFFF"
            />
            <Lightformer
              form="circle"
              intensity={2}
              position={[4, 2, 3]}
              scale={[3, 3, 1]}
              color="#F2DF9B"
            />
            <Lightformer
              form="rect"
              intensity={1.5}
              position={[-4, 0, 2]}
              scale={[4, 4, 1]}
              color="#D8F4E8"
            />
          </Environment>

          {children}

          <ContactShadows
            position={[0, shadowY, 0]}
            opacity={0.28}
            scale={7}
            blur={2.4}
            far={4}
            color="#063B2D"
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
