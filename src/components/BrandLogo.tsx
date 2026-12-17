import Image from "next/image";

type BrandLogoProps = {
  tone?: "light" | "dark";
  variant?: "inline" | "card";
  size?: "sm" | "md";
};

export default function BrandLogo({
  tone = "light",
  variant = "inline",
  size = "md",
}: BrandLogoProps) {
  if (variant === "card") {
    return (
      <div className="inline-flex overflow-hidden rounded-2xl border border-[#E5EEE9] bg-white p-2 shadow-[0_14px_30px_-14px_rgba(6,59,45,0.22)]">
        <Image
          src="/logo.jpg"
          alt="Logo VinsBudget"
          width={148}
          height={148}
          className="h-24 w-24 rounded-xl object-contain"
          preload
        />
      </div>
    );
  }

  const boxSize = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const textSize = size === "sm" ? "text-base" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`relative ${boxSize} shrink-0 overflow-hidden rounded-xl border border-[#E5EEE9] bg-white shadow-2xs`}
      >
        <Image
          src="/logo.jpg"
          alt="Logo VinsBudget"
          width={80}
          height={80}
          className="h-full w-full scale-[2.2] object-cover object-[50%_39%]"
          preload
        />
      </span>
      <span className={`${textSize} font-bold tracking-tight`}>
        <span className={tone === "dark" ? "text-[#20B486]" : "text-[#087F5B]"}>vins</span>
        <span className={tone === "dark" ? "text-white" : "text-[#102D25]"}>Budget</span>
      </span>
    </span>
  );
}
