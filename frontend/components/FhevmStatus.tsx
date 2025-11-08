"use client";

import { useEffect, useMemo } from "react";
import { useChainId } from "wagmi";
import { useFhevm } from "@/fhevm/useFhevm";

function Pill({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs font-mono uppercase tracking-wider border ${color}`}
    >
      {children}
    </span>
  );
}

export function FhevmStatus() {
  const chainId = useChainId();
  const provider = useMemo(() => (typeof window !== "undefined" ? window.ethereum : undefined), []);

  const { status, error } = useFhevm({ provider, chainId, enabled: true });

  // Map status to styles and text
  const content = (() => {
    switch (status) {
      case "ready":
        return (
          <Pill color="bg-cyan-500/10 text-cyan-400 border-cyan-500/30">
            <span className="w-1.5 h-1.5 bg-cyan-400" />
            READY
          </Pill>
        );
      case "loading":
        return (
          <Pill color="bg-amber-500/10 text-amber-400 border-amber-500/30">
            <span className="w-1.5 h-1.5 bg-amber-400 animate-pulse" />
            LOADING
          </Pill>
        );
      case "error":
        return (
          <Pill color="bg-red-500/10 text-red-400 border-red-500/30">
            <span className="w-1.5 h-1.5 bg-red-400" />
            ERROR
          </Pill>
        );
      default:
        return (
          <Pill color="bg-slate-700/10 text-slate-500 border-slate-700/30">
            <span className="w-1.5 h-1.5 bg-slate-500" />
            IDLE
          </Pill>
        );
    }
  })();

  return (
    <div className="flex items-center gap-2">
      {content}
      {/* 可选显示错误信息 */}
      {status === "error" && error && (
        <span className="text-xs text-red-300/80">{String(error.message || error)}</span>
      )}
    </div>
  );
}


