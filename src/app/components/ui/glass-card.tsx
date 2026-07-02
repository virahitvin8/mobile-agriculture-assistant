"use client";

import { motion } from "motion/react";
import { cn } from "./utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: "light" | "medium" | "strong";
  hoverEffect?: boolean;
  onClick?: () => void;
}

/**
 * GlassCard – cult-ui inspired glassmorphism card
 * Uses CSS backdrop-blur + semi-transparent background for frosted glass effect.
 * The earthy theme colors (cream bg, olive green) shine through the glass.
 */
export function GlassCard({
  children,
  className,
  intensity = "medium",
  hoverEffect = true,
  onClick,
}: GlassCardProps) {
  const bgMap = {
    light: "rgba(255, 255, 255, 0.5)",
    medium: "rgba(255, 255, 255, 0.65)",
    strong: "rgba(255, 255, 255, 0.8)",
  };

  const blurMap = {
    light: "blur(4px)",
    medium: "blur(8px)",
    strong: "blur(12px)",
  };

  return (
    <motion.div
      onClick={onClick}
      className={cn(
        "relative rounded-2xl overflow-hidden border",
        hoverEffect && "cursor-pointer",
        className,
      )}
      style={{
        borderColor: "rgba(0,0,0,0.07)",
        background: bgMap[intensity],
        backdropFilter: blurMap[intensity],
        WebkitBackdropFilter: blurMap[intensity],
        boxShadow: "0 2px 12px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.03)",
      }}
      whileHover={hoverEffect ? {
        y: -2,
        boxShadow: "0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04)",
        transition: { type: "spring", stiffness: 400, damping: 25 },
      } : undefined}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
    >
      {/* Subtle top-edge light reflection */}
      <span
        className="absolute top-0 left-1/4 right-1/4 h-px"
        style={{
          background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)",
        }}
      />
      {children}
    </motion.div>
  );
}

/**
 * GlassCardContent – padding wrapper for GlassCard
 */
export function GlassCardContent({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("p-4", className)}>{children}</div>;
}

/**
 * GlassCardHeader – header section with bottom border
 */
export function GlassCardHeader({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-4 py-3 border-b",
        className,
      )}
      style={{ borderColor: "rgba(0,0,0,0.06)" }}
    >
      {children}
    </div>
  );
}
