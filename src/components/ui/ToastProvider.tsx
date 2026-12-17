"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastTone = "success" | "error" | "info";

type ToastItem = {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
};

type ToastContextValue = {
  toast: (options: { title: string; description?: string; tone?: ToastTone }) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      description,
      tone = "success",
    }: {
      title: string;
      description?: string;
      tone?: ToastTone;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss],
  );

  return (
    <ToastContext value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 right-4 z-[80] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 lg:bottom-6 lg:right-6"
      >
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const Icon =
              item.tone === "error"
                ? AlertCircle
                : item.tone === "info"
                  ? Info
                  : CheckCircle2;
            const badgeStyle =
              item.tone === "error"
                ? "bg-[#FDF2F3] text-[#E46F76]"
                : item.tone === "info"
                  ? "bg-[#FDF8E8] text-[#B8922E]"
                  : "bg-[#D8F4E8] text-[#087F5B]";

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.95 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#E5EEE9] bg-white/95 p-4 shadow-[0_18px_40px_-18px_rgba(6,59,45,0.28)] backdrop-blur-md"
              >
                <span className={`mt-0.5 rounded-xl p-2 ${badgeStyle}`}>
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#102D25]">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#73847D]">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Tutup notifikasi"
                  className="rounded-lg p-1 text-[#73847D] transition hover:bg-[#F7FAF8] hover:text-[#102D25]"
                >
                  <X size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
    };
  }
  return ctx;
}
