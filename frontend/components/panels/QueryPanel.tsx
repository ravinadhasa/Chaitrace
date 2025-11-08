"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { useAccount, useChainId } from "wagmi";
import { FreshLedgerFHEABI } from "@/abi/FreshLedgerFHEABI";
import { FreshLedgerFHEAddresses } from "@/abi/FreshLedgerFHEAddresses";
import { useFhevm } from "@/fhevm/useFhevm";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";

export function QueryPanel() {
  const [batchId, setBatchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [food, setFood] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [decrypted, setDecrypted] = useState<any>({});
  const [message, setMessage] = useState<string>("");
  const [decrypting, setDecrypting] = useState<boolean>(false);
  const chainId = useChainId();
  const { isConnected } = useAccount();
  const { instance } = useFhevm({ provider: typeof window !== "undefined" ? (window as any).ethereum : undefined, chainId, enabled: true });

  const onQuery = async () => {
    setLoading(true);
    setMessage("");
    setFood(null);
    setHistory([]);
    setDecrypted({});
    try {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
        setMessage("CONTRACT NOT FOUND");
        return;
      }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const contract = new ethers.Contract(entry.address, (FreshLedgerFHEABI as any).abi, provider);
      const result = await contract.fetchItemOverview(batchId);
      const item = result[0];
      const records = result[1];
      if (!item || !item.exists) {
        setMessage("BATCH NOT FOUND");
        return;
      }
      setFood({
        name: item.name,
        origin: item.origin,
        producer: item.producer,
        batchId: item.batchId,
        harvestDate: Number(item.harvestDate),
        metaURI: item.metaURI,
        qualityScore: String(item.remarkPtr),
      });
      setHistory(
        (records as any[]).map((r) => ({
          handler: r.handler,
          action: r.action,
          location: r.location,
          timestamp: Number(r.timestamp),
          remark: r.remarkHash,
          hasEncrypted: !!r.latEnc && !!r.lonEnc && String(r.latEnc) !== "0x" && String(r.lonEnc) !== "0x",
          latHandle: String((r as any).latEnc || "0x"),
          lonHandle: String((r as any).lonEnc || "0x"),
        }))
      );
      setMessage("✓ DATA LOADED");
    } catch (e: any) {
      setMessage("✗ " + (e?.reason || e?.message || String(e)));
    } finally {
      setLoading(false);
    }
  };

  const onDecrypt = async () => {
    if (!food) return;
    setMessage("");
    setDecrypting(true);
    if (!isConnected) { setMessage("NOT CONNECTED"); setDecrypting(false); return; }
    if (!instance) { setMessage("FHEVM NOT READY"); setDecrypting(false); return; }
    try {
      const entry = (FreshLedgerFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { 
        setMessage("CONTRACT NOT FOUND"); 
        setDecrypting(false);
        return; 
      }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const sig = await FhevmDecryptionSignature.create(instance, [entry.address], signer);
      const handle = String(food.qualityScore);
      const targets: any[] = [{ handle, contractAddress: entry.address }];
      
      const res = await (instance as any).userDecrypt(
        targets,
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );
      const raw = res[handle];
      const value = typeof raw === "bigint" ? Number(raw) : Number(raw ?? 0);
      setDecrypted({ qualityScore: value });
      setMessage("✓ DECRYPTED");
    } catch (e: any) {
      setMessage("✗ " + (e?.message || String(e)));
    } finally {
      setDecrypting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex gap-3">
        <input
          className="input flex-1"
          placeholder="ENTER BATCH ID"
          value={batchId}
          onChange={(e) => setBatchId(e.target.value.toUpperCase())}
        />
        <button className="btn-primary px-8" onClick={onQuery} disabled={loading}>
          {loading ? "..." : "SEARCH"}
        </button>
      </div>

      {message && (
        <div className={`text-xs font-mono ${message.startsWith("✓") ? "text-cyan-400" : "text-amber-400"}`}>
          {message}
        </div>
      )}

      {/* Results Table */}
      {food && (
        <div className="space-y-6">
          {/* Main Info Table */}
          <div className="card p-0 overflow-hidden">
            <div className="bg-slate-900/80 px-4 py-3 border-b border-slate-700">
              <div className="text-sm font-mono text-cyan-400 uppercase tracking-wider">BATCH DETAILS</div>
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-800">
                <tr className="hover:bg-slate-900/50">
                  <td className="px-4 py-3 text-slate-500 w-40 font-mono uppercase text-xs">BATCH ID</td>
                  <td className="px-4 py-3 text-slate-200 font-mono">{food.batchId}</td>
                </tr>
                <tr className="hover:bg-slate-900/50">
                  <td className="px-4 py-3 text-slate-500 font-mono uppercase text-xs">ITEM NAME</td>
                  <td className="px-4 py-3 text-slate-200">{food.name}</td>
                </tr>
                <tr className="hover:bg-slate-900/50">
                  <td className="px-4 py-3 text-slate-500 font-mono uppercase text-xs">ORIGIN</td>
                  <td className="px-4 py-3 text-slate-200">{food.origin}</td>
                </tr>
                <tr className="hover:bg-slate-900/50">
                  <td className="px-4 py-3 text-slate-500 font-mono uppercase text-xs">PRODUCER</td>
                  <td className="px-4 py-3 text-slate-300 font-mono text-xs">{food.producer}</td>
                </tr>
                <tr className="hover:bg-slate-900/50">
                  <td className="px-4 py-3 text-slate-500 font-mono uppercase text-xs">TIMESTAMP</td>
                  <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                    {new Date(food.harvestDate * 1000).toISOString().replace('T', ' ').slice(0, 19)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-900/50 bg-slate-950/60">
                  <td className="px-4 py-3 text-slate-500 font-mono uppercase text-xs">QUALITY (FHE)</td>
                  <td className="px-4 py-3">
                    {decrypted.qualityScore !== undefined ? (
                      <span className="text-cyan-400 font-bold text-lg tabular-nums">{decrypted.qualityScore}/100</span>
                    ) : (
                      <span className="text-slate-600 font-mono text-xs">ENCRYPTED: {food.qualityScore.slice(0, 20)}...</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Decrypt Button */}
          {decrypted.qualityScore === undefined && (
            <button 
              className="btn-secondary w-full" 
              onClick={onDecrypt} 
              disabled={decrypting}
            >
              {decrypting ? "DECRYPTING..." : "DECRYPT QUALITY SCORE"}
            </button>
          )}

          {/* Transit History Table */}
          {history.length > 0 && (
            <div className="card p-0 overflow-hidden">
              <div className="bg-slate-900/80 px-4 py-3 border-b border-slate-700">
                <div className="text-sm font-mono text-cyan-400 uppercase tracking-wider">TRANSIT HISTORY ({history.length})</div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-950/60">
                    <tr className="border-b border-slate-800">
                      <th className="px-4 py-2 text-left text-xs font-mono text-slate-500 uppercase">#</th>
                      <th className="px-4 py-2 text-left text-xs font-mono text-slate-500 uppercase">ACTION</th>
                      <th className="px-4 py-2 text-left text-xs font-mono text-slate-500 uppercase">LOCATION</th>
                      <th className="px-4 py-2 text-left text-xs font-mono text-slate-500 uppercase">HANDLER</th>
                      <th className="px-4 py-2 text-left text-xs font-mono text-slate-500 uppercase">DATE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {history.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/50">
                        <td className="px-4 py-3 text-slate-600 font-mono">{idx + 1}</td>
                        <td className="px-4 py-3 text-cyan-400 font-medium">{item.action}</td>
                        <td className="px-4 py-3 text-slate-300">{item.location}</td>
                        <td className="px-4 py-3 text-slate-400 font-mono text-xs">{item.handler.slice(0, 8)}...</td>
                        <td className="px-4 py-3 text-slate-400 font-mono text-xs">
                          {new Date(item.timestamp * 1000).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
