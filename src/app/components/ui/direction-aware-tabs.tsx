"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "./utils";

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface DirectionAwareTabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

/**
 * DirectionAwareTabs – cult-ui inspired animated tab bar
 * Uses a floating "bubble" indicator that animates between tabs.
 * Each tab click triggers a directional slide animation.
 */
export function DirectionAwareTabs({
  tabs,
  activeTab,
  onChange,
  className,
}: DirectionAwareTabsProps) {
  const layoutId = useId();

  return (
    <div
      className={cn(
        "relative flex rounded-xl overflow-hidden border",
        className,
      )}
      style={{ borderColor: "rgba(0,0,0,0.08)", background: "rgba(0,0,0,0.02)" }}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className="relative flex-1 py-2 text-xs font-semibold transition-colors z-10"
            style={{ color: isActive ? "#fff" : "#8B7D6B" }}
          >
            <span className="flex items-center justify-center gap-1.5">
              {tab.icon && <span className="shrink-0">{tab.icon}</span>}
              {tab.label}
            </span>
            {isActive && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-xl -z-10"
                style={{ background: "#5B7B3A" }}
                transition={{
                  type: "spring",
                  stiffness: 400,
                  damping: 30,
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * AnimatedContent – wraps content that should fade/slide on tab change
 */
export function AnimatedContent({
  children,
  tabId,
  className,
}: {
  children: React.ReactNode;
  tabId: string;
  className?: string;
}) {
  return (
    <motion.div
      key={tabId}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
