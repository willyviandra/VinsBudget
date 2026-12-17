"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion } from "framer-motion";
import { formatIDR } from "@/components/finance-data";

export const EMERALD_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PageTransition({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: EMERALD_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = "",
  stagger = 0.06,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.48, ease: EMERALD_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.56, delay, ease: EMERALD_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedMoney({
  value,
  currency = "IDR",
  className = "",
  prefix = "",
}: {
  value: number;
  currency?: string;
  className?: string;
  prefix?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const target = value;
    if (start === target) return;

    const controls = animate(start, target, {
      duration: 0.55,
      ease: EMERALD_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
      onComplete: () => {
        prevRef.current = target;
        setDisplay(target);
      },
    });

    return () => {
      controls.stop();
      prevRef.current = target;
    };
  }, [value]);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatIDR(display, currency)}
    </span>
  );
}

export function AnimatedProgressBar({
  percent,
  color = "#20B486",
  heightClass = "h-2.5",
  className = "",
}: {
  percent: number;
  color?: string;
  heightClass?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(percent, 100));
  return (
    <div
      className={`overflow-hidden rounded-full bg-[#E5EEE9] ${heightClass} ${className}`}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.65, ease: EMERALD_EASE }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

export function ModalShell({
  open,
  onClose,
  children,
  maxWidthClass = "max-w-md",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] grid place-items-center bg-[#063B2D]/45 px-4 py-6 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EMERALD_EASE }}
            onClick={(event) => event.stopPropagation()}
            className={`w-full ${maxWidthClass} rounded-3xl border border-[#E5EEE9] bg-white p-6 shadow-[0_28px_70px_-20px_rgba(6,59,45,0.45)]`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
