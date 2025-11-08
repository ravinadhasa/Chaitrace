"use client";

import { useEffect, useState } from "react";
import { CreatePanel } from "./panels/CreatePanel";
import { TransferPanel } from "./panels/TransferPanel";
import { QueryPanel } from "./panels/QueryPanel";
import { AdminPanel } from "./panels/AdminPanel";
import { motion } from "framer-motion";
import { useAccount } from "wagmi";

export function FoodApp() {
  const [tab, setTab] = useState<"home"|"create"|"transfer"|"query"|"admin">("home");
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const tabs = [
    { key: "home", label: "DASHBOARD", icon: "■" },
    { key: "create", label: "NEW BATCH", icon: "+" },
    { key: "transfer", label: "LOG TRANSIT", icon: "→" },
    { key: "query", label: "QUERY", icon: "?" },
    { key: "admin", label: "ACCESS", icon: "⚙" }
  ];

  return (
    <div className="flex gap-6">
      {/* Sidebar Navigation - 全新侧边栏布局 */}
      <aside className="w-48 flex-shrink-0">
        <div className="space-y-1 sticky top-20">
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`w-full px-4 py-3 text-left font-mono text-sm uppercase tracking-wider transition-all flex items-center gap-3 ${
                tab === t.key
                  ? "bg-cyan-500 text-slate-900 font-bold border-l-4 border-cyan-300"
                  : "text-slate-400 hover:text-cyan-400 hover:bg-slate-900/50 border-l-4 border-transparent"
              }`}
              onClick={() => setTab(t.key as any)}
            >
              <span className="text-base">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1">

        {/* Content */}
        <motion.div
          key={tab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
        >
          {tab === "home" && (
            <div className="space-y-6">
              {/* Stats Grid - 扁平化 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="stat-card">
                  <div className="stat-label">TOTAL BATCHES</div>
                  <div className="stat-value">—</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">TRANSIT LOGS</div>
                  <div className="stat-value">—</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">NODES ACTIVE</div>
                  <div className="stat-value">—</div>
                </div>
              </div>
              
              {/* Account Info - 扁平卡片 */}
              <div className="card p-5">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-2">CONNECTED ACCOUNT</div>
                <div className="code-display min-h-[2rem]" suppressHydrationWarning>
                  {mounted ? (isConnected ? address : "NOT CONNECTED") : "NOT CONNECTED"}
                </div>
              </div>
              
              {/* Info Box - 简化设计 */}
              <div className="card p-6">
                <div className="text-sm font-mono text-slate-400 uppercase tracking-wider mb-3 border-b border-slate-700 pb-2">
                  FHEVM ENCRYPTION
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Fully Homomorphic Encryption protects sensitive data including quality scores and geographic coordinates. 
                  All data is encrypted on-chain and only authorized parties can decrypt.
                </p>
              </div>
            </div>
          )}

          {tab === "create" && <CreatePanel />}
          {tab === "transfer" && <TransferPanel />}
          {tab === "query" && <QueryPanel />}
          {tab === "admin" && <AdminPanel />}
        </motion.div>
      </div>
    </div>
  );
}
