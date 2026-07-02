"use client";

import { motion } from "motion/react";
import { cn } from "./utils";
import { Satellite, AlertCircle, ShieldCheck, BarChart3 } from "lucide-react";

interface AIStructuredData {
  finding: string;
  method: string;
  causes: string[];
  action: string;
  confidence: number;
}

interface AIMessageCardProps {
  finding: string;
  method: string;
  causes: string[];
  action: string;
  confidence: number;
  farmName?: string;
  className?: string;
}

/**
 * AIMessageCard – cult-ui inspired AI agent message component
 * Displays structured satellite analysis with animated confidence bar,
 * expandable sections, and tool-call-style card layout.
 */
export function AIMessageCard({
  finding,
  method,
  causes,
  action,
  confidence,
  farmName,
  className,
}: AIMessageCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className={cn("rounded-2xl border overflow-hidden", className)}
      style={{
        borderColor: "rgba(0,0,0,0.07)",
        background: "rgba(255,255,255,0.7)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 pt-3 pb-2">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "rgba(91,123,58,0.12)" }}>
          <Satellite size={14} style={{ color: "#5B7B3A" }} />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "#5B7B3A" }}>
            Satellite Analysis{farmName ? ` · ${farmName}` : ""}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold" style={{ background: "rgba(91,123,58,0.1)", color: "#5B7B3A" }}>
            AI Agent
          </span>
        </div>
      </div>

      {/* Observation */}
      <Section icon={<AlertCircle size={12} />} title="Observation">
        <p className="text-sm leading-relaxed" style={{ color: "#2C2418" }}>{finding}</p>
      </Section>

      {/* Method */}
      <Section icon={<BarChart3 size={12} />} title="Method & Data Source" style={{ background: "rgba(0,0,0,0.02)" }}>
        <p className="text-[11px] leading-relaxed" style={{ color: "#8B7D6B", fontFamily: "'JetBrains Mono', monospace" }}>{method}</p>
      </Section>

      {/* Causes */}
      {causes.length > 0 && (
        <Section icon={<AlertCircle size={12} />} title="Possible Causes">
          <div className="space-y-1.5">
            {causes.map((c, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-2"
              >
                <span className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[8px] font-bold"
                  style={{ background: "rgba(91,123,58,0.1)", color: "#5B7B3A" }}>{i + 1}</span>
                <p className="text-[11px] leading-relaxed" style={{ color: "#2C2418" }}>{c}</p>
              </motion.div>
            ))}
          </div>
        </Section>
      )}

      {/* Action */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mx-4 mb-3 rounded-xl p-3 border-l-2"
        style={{
          borderLeftColor: "#5B7B3A",
          background: "rgba(91,123,58,0.08)",
        }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "#5B7B3A" }}>
          <ShieldCheck size={12} className="inline mr-1" />
          Recommended Action
        </p>
        <p className="text-[11px] leading-relaxed whitespace-pre-line" style={{ color: "#2C2418" }}>{action}</p>
      </motion.div>

      {/* Confidence bar */}
      <div className="px-4 pb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px]" style={{ color: "#8B7D6B" }}>AI Confidence</span>
          <span className="text-[9px] font-semibold" style={{ color: confidence > 75 ? "#4A7C4F" : "#D48A30" }}>
            {confidence}%
          </span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(0,0,0,0.06)" }}>
          <motion.div
            className="h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${confidence}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }}
            style={{ background: confidence > 75 ? "#4A7C4F" : "#D48A30" }}
          />
        </div>
        <p className="text-[8px] mt-1 text-right" style={{ color: "#8B7D6B" }}>
          Verify with physical field inspection
        </p>
      </div>
    </motion.div>
  );
}

function Section({
  children,
  icon,
  title,
  style,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  title: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className="px-4 py-2.5 border-t" style={{ borderColor: "rgba(0,0,0,0.05)", ...style }}>
      <p className="text-[9px] font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1" style={{ color: "#8B7D6B" }}>
        {icon}
        {title}
      </p>
      {children}
    </div>
  );
}
