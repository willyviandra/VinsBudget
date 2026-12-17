"use client";

import dynamic from "next/dynamic";
import { Soft3DFallback } from "@/components/three/SceneShell";

export const LazyThreeDWallet = dynamic(
  () => import("@/components/three/ThreeDWallet"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[340px] w-full sm:h-[420px]">
        <Soft3DFallback
          title="Memuat Visual 3D VinsBudget"
          subtitle="Dompet emerald & koin emas interaktif"
        />
      </div>
    ),
  },
);

export const LazyThreeDCoins = dynamic(
  () => import("@/components/three/ThreeDCoins"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[210px] w-full">
        <Soft3DFallback
          title="Pertumbuhan Finansial 3D"
          subtitle="Menyiapkan ilustrasi aset…"
        />
      </div>
    ),
  },
);

export const LazyThreeDSavings = dynamic(
  () => import("@/components/three/ThreeDSavings"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] w-full sm:h-[300px]">
        <Soft3DFallback
          title="Brankas Tabungan 3D"
          subtitle="Menyiapkan ilustrasi target…"
        />
      </div>
    ),
  },
);
