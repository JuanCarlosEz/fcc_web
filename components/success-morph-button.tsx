"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ThumbsUp, Truck, type LucideIcon } from "lucide-react";

type SuccessMorphButtonProps = {
  label: string;
  pendingLabel: string;
  success: boolean;
  pending: boolean;
  disabled?: boolean;
  onSuccessComplete?: () => void;
  className?: string;
  width?: number;
  Icon: LucideIcon;
};

/** Shared submit button with a success morph and delayed completion callback. */
export function SuccessMorphButton({
  label,
  pendingLabel,
  success,
  pending,
  disabled = false,
  onSuccessComplete,
  className = "",
  width = 252,
  Icon,
}: SuccessMorphButtonProps) {
  const completionRef = useRef(onSuccessComplete);
  completionRef.current = onSuccessComplete;

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => completionRef.current?.(), 1200);
    return () => window.clearTimeout(timer);
  }, [success]);

  return (
    <motion.button
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sage font-semibold text-white shadow-sm transition-colors hover:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      type="submit"
      disabled={disabled || pending || success}
      aria-label={success ? "Registro guardado correctamente" : pending ? pendingLabel : label}
      animate={success
        ? { width: 64, height: 64, borderRadius: 999, backgroundColor: "#16a34a" }
        : { width, height: 44, borderRadius: 12, backgroundColor: "#557765" }}
      transition={{ type: "spring", stiffness: 280, damping: 25, mass: 0.75 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {success ? (
          <motion.span
            key="success"
            className="relative grid size-9 place-items-center"
            initial={{ opacity: 0, scale: 0.35, rotate: -18 }}
            animate={{ opacity: 1, scale: [0.35, 1.18, 1], rotate: 0 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: "spring", stiffness: 520, damping: 13 }}
            aria-hidden="true"
          >
            <ThumbsUp className="size-6" strokeWidth={2.4} />
            <motion.span
              className="absolute -bottom-1 -right-2 grid size-5 place-items-center rounded-full bg-white text-green-700 shadow-sm"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ type: "spring", stiffness: 500, damping: 12, delay: 0.08 }}
            >
              <Truck className="size-3" strokeWidth={2.5} />
            </motion.span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            className="inline-flex min-w-max items-center justify-center gap-2 px-4 text-sm"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            {pending
              ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
              : <Icon className="size-[18px]" strokeWidth={2} aria-hidden="true" />}
            {pending ? pendingLabel : label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
