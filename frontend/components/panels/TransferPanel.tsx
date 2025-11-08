"use client";

import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { ethers } from "ethers";
import { FreshLedgerFHEABI } from "@/abi/FreshLedgerFHEABI";
import { FreshLedgerFHEAddresses } from "@/abi/FreshLedgerFHEAddresses";
import { createFhevmInstance } from "@/fhevm/fhevm";

export function TransferPanel() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [batchId, setBatchId] = useState("");
  const [action, setAction] = useState("TRANSPORT");
  const [location, setLocation] = useState("");
  const [remark, setRemark] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");

  const actions = ["TRANSPORT", "WAREHOUSE", "DISTRIBUTE", "RETAIL"];

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) { setMessage("NOT CONNECTED"); return; }
    setLoading(true);
    setMessage("SUBMITTING...");
    try {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
        setMessage("CONTRACT NOT FOUND");
        setLoading(false);
        return;
      }

      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FreshLedgerFHEABI as any).abi, signer);

      const remarkHash = remark ? ethers.id(remark) : "";

      let tx;
      const latNum = Number(lat);
      const lonNum = Number(lon);
      if (!Number.isNaN(latNum) && !Number.isNaN(lonNum) && lat !== "" && lon !== "") {
        const instance = await createFhevmInstance((window as any).ethereum);
        const addr = await signer.getAddress();
        const input = (instance as any).createEncryptedInput(entry.address, addr);
        const SCALE = 1_000_000;
        input.add64(BigInt(Math.round(latNum * SCALE)));
        input.add64(BigInt(Math.round(lonNum * SCALE)));
        const enc = await input.encrypt();
        tx = await contract.logTransitSecure(
          batchId,
          action,
          location,
          remarkHash,
          enc.handles[0],
          enc.inputProof,
          enc.handles[1],
          enc.inputProof
        );
      } else {
        tx = await contract.logTransit(batchId, action, location, remarkHash);
      }
      setMessage("TX: " + tx.hash.slice(0, 12) + "...");
      await tx.wait();
      setMessage("✓ LOG CREATED");
      // Reset form
      setBatchId("");
      setAction("TRANSPORT");
      setLocation("");
      setRemark("");
      setLat("");
      setLon("");
    } catch (err: any) {
      setMessage("✗ " + (err?.reason || err?.message || "FAILED"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Compact Form */}
        <div className="card p-6 space-y-5">
          <div className="text-sm font-mono text-cyan-400 uppercase tracking-wider border-b border-slate-700 pb-3">
            NEW TRANSIT LOG
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">BATCH ID *</label>
              <input
                className="input"
                placeholder="BATCH-2025-001"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value.toUpperCase())}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">ACTION *</label>
              <select
                className="input"
                value={action}
                onChange={(e) => setAction(e.target.value)}
                required
              >
                {actions.map(a => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">LOCATION</label>
            <input
              className="input"
              placeholder="SHANGHAI LOGISTICS CENTER"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">NOTES</label>
            <textarea
              className="input"
              rows={2}
              placeholder="ADDITIONAL INFORMATION..."
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
          </div>

          {/* Advanced Options Toggle */}
          <button
            type="button"
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 uppercase tracking-wider"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? "▼" : "▶"} ENCRYPTED COORDINATES (OPTIONAL)
          </button>

          {showAdvanced && (
            <div className="grid md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase mb-2">LATITUDE</label>
                <input
                  className="input"
                  placeholder="31.2304"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase mb-2">LONGITUDE</label>
                <input
                  className="input"
                  placeholder="121.4737"
                  value={lon}
                  onChange={(e) => setLon(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="btn-primary w-full"
          disabled={loading || !isConnected}
        >
          {loading ? "PROCESSING..." : "SUBMIT LOG"}
        </button>
      </form>

      {/* Status Message */}
      {message && (
        <div className={`card p-4 text-sm font-mono ${message.startsWith("✓") ? "text-cyan-400" : message.startsWith("✗") ? "text-amber-400" : "text-slate-400"}`}>
          {message}
        </div>
      )}

      {/* Info Box */}
      <div className="card p-4 bg-slate-900/40">
        <div className="text-xs font-mono text-slate-500 uppercase mb-2">GUIDELINES</div>
        <ul className="text-xs text-slate-400 space-y-1">
          <li>• BATCH MUST EXIST BEFORE LOGGING TRANSIT</li>
          <li>• COORDINATES ARE ENCRYPTED IF PROVIDED</li>
          <li>• HANDLER ADDRESS IS AUTOMATICALLY RECORDED</li>
        </ul>
      </div>
    </div>
  );
}
