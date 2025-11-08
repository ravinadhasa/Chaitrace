"use client";

import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { ethers } from "ethers";
import { FreshLedgerFHEABI } from "@/abi/FreshLedgerFHEABI";
import { FreshLedgerFHEAddresses } from "@/abi/FreshLedgerFHEAddresses";

export function AdminPanel() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [addr, setAddr] = useState("");
  const [role, setRole] = useState("producer");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"roles"|"system">("roles");

  const executeAction = async (action: () => Promise<any>, description: string) => {
    if (!isConnected) { setMessage("NOT CONNECTED"); return; }
    setLoading(true);
    setMessage(description + "...");
    try {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { 
        setMessage("CONTRACT NOT FOUND"); 
        setLoading(false); 
        return; 
      }
      await action();
      setMessage("✓ " + description + " SUCCESS");
    } catch (e: any) {
      setMessage("✗ " + (e?.reason || e?.message || "FAILED"));
    } finally {
      setLoading(false);
    }
  };

  const onGrant = async () => {
    await executeAction(async () => {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FreshLedgerFHEABI as any).abi, signer);
      const roleHash = role === "producer" ? await contract.PRODUCER_ROLE() : await contract.HANDLER_ROLE();
      const tx = await contract.grantRole(roleHash, addr);
      await tx.wait();
    }, "GRANT ROLE");
  };

  const onRevoke = async () => {
    await executeAction(async () => {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FreshLedgerFHEABI as any).abi, signer);
      const roleHash = role === "producer" ? await contract.PRODUCER_ROLE() : await contract.HANDLER_ROLE();
      const tx = await contract.revokeRole(roleHash, addr);
      await tx.wait();
    }, "REVOKE ROLE");
  };

  const onPause = async () => {
    await executeAction(async () => {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FreshLedgerFHEABI as any).abi, signer);
      const tx = await contract.pause();
      await tx.wait();
    }, "PAUSE SYSTEM");
  };

  const onUnpause = async () => {
    await executeAction(async () => {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FreshLedgerFHEABI as any).abi, signer);
      const tx = await contract.unpause();
      await tx.wait();
    }, "UNPAUSE SYSTEM");
  };

  return (
    <div className="space-y-6">
      {/* Tab Selector */}
      <div className="flex gap-1">
        <button
          className={`px-4 py-2 text-xs font-mono uppercase tracking-wider transition-colors ${
            activeTab === "roles"
              ? "bg-cyan-500 text-slate-900"
              : "text-slate-400 hover:text-cyan-400"
          }`}
          onClick={() => setActiveTab("roles")}
        >
          ROLE MANAGEMENT
        </button>
        <button
          className={`px-4 py-2 text-xs font-mono uppercase tracking-wider transition-colors ${
            activeTab === "system"
              ? "bg-cyan-500 text-slate-900"
              : "text-slate-400 hover:text-cyan-400"
          }`}
          onClick={() => setActiveTab("system")}
        >
          SYSTEM CONTROL
        </button>
      </div>

      {/* Roles Tab */}
      {activeTab === "roles" && (
        <div className="card p-6 space-y-5">
          <div>
            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">TARGET ADDRESS</label>
            <input
              className="input"
              placeholder="0x..."
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">ROLE TYPE</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={`py-2 px-3 text-xs font-mono uppercase transition-colors ${
                  role === "producer"
                    ? "bg-cyan-500 text-slate-900"
                    : "border border-slate-700 text-slate-400 hover:border-cyan-500"
                }`}
                onClick={() => setRole("producer")}
              >
                PRODUCER
              </button>
              <button
                type="button"
                className={`py-2 px-3 text-xs font-mono uppercase transition-colors ${
                  role === "handler"
                    ? "bg-cyan-500 text-slate-900"
                    : "border border-slate-700 text-slate-400 hover:border-cyan-500"
                }`}
                onClick={() => setRole("handler")}
              >
                HANDLER
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <button 
              className="btn-primary flex-1" 
              onClick={onGrant} 
              disabled={loading || !isConnected}
            >
              GRANT
            </button>
            <button 
              className="btn-secondary flex-1" 
              onClick={onRevoke} 
              disabled={loading || !isConnected}
            >
              REVOKE
            </button>
          </div>
        </div>
      )}

      {/* System Tab */}
      {activeTab === "system" && (
        <div className="space-y-4">
          <div className="card p-6 space-y-3">
            <div className="text-xs font-mono text-slate-400 uppercase mb-3">EMERGENCY CONTROLS</div>
            <button
              className="btn-secondary w-full"
              onClick={onPause}
              disabled={loading || !isConnected}
            >
              PAUSE ALL OPERATIONS
            </button>
            <button
              className="btn-primary w-full"
              onClick={onUnpause}
              disabled={loading || !isConnected}
            >
              RESUME OPERATIONS
            </button>
          </div>

          <div className="card p-4 bg-amber-500/10 border border-amber-500/30">
            <div className="text-xs font-mono text-amber-400 uppercase mb-2">⚠ WARNING</div>
            <div className="text-xs text-amber-300">
              PAUSING WILL BLOCK ALL WRITE OPERATIONS. QUERIES REMAIN AVAILABLE.
            </div>
          </div>
        </div>
      )}

      {/* Status Message */}
      {message && (
        <div className={`card p-4 text-sm font-mono ${
          message.startsWith("✓") ? "text-cyan-400 bg-cyan-500/10" : 
          message.startsWith("✗") ? "text-amber-400 bg-amber-500/10" : 
          "text-slate-400"
        }`}>
          {message}
        </div>
      )}

      {/* Contract Info */}
      <div className="card p-4 bg-slate-900/40">
        <div className="text-xs font-mono text-slate-500 uppercase mb-2">CONTRACT INFO</div>
        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">NETWORK</span>
            <span className="text-slate-400 font-mono">{chainId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">VERSION</span>
            <span className="text-slate-400 font-mono">v2.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}
