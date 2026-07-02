"use client";

import { motion } from "motion/react";

interface AnimatedToggleProps {
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
  size?: "sm" | "md";
}

export function AnimatedToggle({ on, onToggle, disabled, size = "md" }: AnimatedToggleProps) {
  const dims = size === "sm"
    ? { track: "w-8 h-[22px]", thumb: "w-[18px] h-[18px]", translateX: 16 }
    : { track: "w-11 h-[26px]", thumb: "w-[22px] h-[22px]", translateX: 20 };

  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className={`relative ${dims.track} rounded-full shrink-0 outline-none disabled:opacity-50`}
      style={{ background: on ? "#5B7B3A" : "#C8C0B0" }}
    >
      {/* Glass shimmer overlay */}
      <motion.span
        className="absolute inset-0 rounded-full pointer-events-none overflow-hidden"
        initial={false}
      >
        <motion.span
          className="absolute inset-0 rounded-full"
          style={{
            background: "linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 60%)",
          }}
          animate={{
            opacity: on ? [0, 0.4, 0] : 0,
          }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </motion.span>

      {/* Animated thumb with spring physics */}
      <motion.span
        className={`absolute top-[2px] ${dims.thumb} rounded-full bg-white shadow-sm`}
        animate={{
          x: on ? dims.translateX : 2,
          scale: on ? [1, 1.15, 1] : [1, 1.15, 1],
        }}
        transition={{
          type: "spring",
          stiffness: 500,
          damping: 30,
          mass: 0.8,
        }}
        style={{
          boxShadow: "0 1px 3px rgba(0,0,0,0.15), 0 1px 2px rgba(0,0,0,0.1)",
        }}
      >
        {/* Inner dot for on state */}
        {on && (
          <motion.span
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#5B7B3A" }} />
          </motion.span>
        )}
      </motion.span>
    </button>
  );
}
