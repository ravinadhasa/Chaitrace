"use client";

import { useRef, useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { ethers } from "ethers";
import { FreshLedgerFHEABI } from "@/abi/FreshLedgerFHEABI";
import { FreshLedgerFHEAddresses } from "@/abi/FreshLedgerFHEAddresses";
import { useFhevm } from "@/fhevm/useFhevm";

export function CreatePanel() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { instance, status } = useFhevm({ provider: typeof window !== "undefined" ? (window as any).ethereum : undefined, chainId, enabled: true });

  // Multi-step wizard state
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [batchId, setBatchId] = useState("");
  const [metaURI, setMetaURI] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [quality, setQuality] = useState(85);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [txHash, setTxHash] = useState("");

  const onSubmit = async () => {
    if (!isConnected) { setMessage("NOT CONNECTED"); return; }
    if (!instance) { setMessage("FHEVM NOT READY"); return; }
    const addrEntry = (FreshLedgerFHEAddresses as any)[String(chainId)];
    if (!addrEntry || !addrEntry.address || addrEntry.address === ethers.ZeroAddress) { 
      setMessage("CONTRACT NOT DEPLOYED"); 
      return; 
    }
    setLoading(true);
    setMessage("ENCRYPTING DATA...");
    try {
      const browserProvider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await browserProvider.getSigner();
      const thisAddress = await signer.getAddress();
      const input = (instance as any).createEncryptedInput(addrEntry.address, thisAddress);
      input.add64(BigInt(quality));
      input.add32(0);
      const enc = await input.encrypt();

      setMessage("SUBMITTING TRANSACTION...");
      const contract = new ethers.Contract(addrEntry.address, (FreshLedgerFHEABI as any).abi, signer);
      const tx = await contract.registerItem(
        batchId,
        name,
        origin,
        metaURI,
        enc.handles[0],
        enc.inputProof,
        enc.handles[1],
        enc.inputProof
      );
      setMessage("CONFIRMING: " + tx.hash.slice(0, 10) + "...");
      setTxHash(tx.hash);
      await tx.wait();
      setMessage("✓ BATCH REGISTERED");
      setStep(4); // Success step
    } catch (err: any) {
      setMessage("✗ FAILED: " + (err?.reason || err?.message || "UNKNOWN"));
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return batchId.length > 0 && name.length > 0;
    if (step === 2) return origin.length > 0;
    if (step === 3) return true;
    return false;
  };

  const pickFile = () => fileInputRef.current?.click();

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setUploadMsg("");
  };

  const uploadToPinata = async () => {
    if (!file) { setUploadMsg("SELECT A FILE FIRST"); return; }
    const JWT = process.env.NEXT_PUBLIC_PINATA_JWT;
    if (!JWT) { setUploadMsg("MISSING NEXT_PUBLIC_PINATA_JWT IN .env"); return; }
    try {
      setUploading(true);
      setUploadMsg("UPLOADING...");
      const url = "https://api.pinata.cloud/pinning/pinFileToIPFS";
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${JWT}` }, body: form });
      if (!res.ok) { const t = await res.text(); throw new Error(t || `HTTP ${res.status}`); }
      const json = await res.json();
      const cid = json.IpfsHash || json.Hash || json.cid;
      if (!cid) throw new Error("NO CID IN RESPONSE");
      const uri = `ipfs://${cid}`;
      setMetaURI(uri);
      setUploadMsg("✓ UPLOADED: " + uri);
    } catch (e: any) {
      setUploadMsg("✗ " + (e?.message || String(e)));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Bar */}
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4].map(s => (
          <div key={s} className="flex-1">
            <div className={`h-1 transition-colors ${s <= step ? 'bg-cyan-500' : 'bg-slate-700'}`} />
            <div className="text-xs font-mono text-slate-500 mt-1">
              {s === 1 && "IDENTIFY"}
              {s === 2 && "ORIGIN"}
              {s === 3 && "ENCRYPT"}
              {s === 4 && "CONFIRM"}
            </div>
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="card p-8 min-h-[400px]">
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-lg font-mono text-cyan-400 uppercase tracking-wider mb-6 border-b border-slate-700 pb-3">
              STEP 1: BATCH IDENTIFICATION
            </div>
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
              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">ITEM NAME *</label>
              <input
                className="input"
                placeholder="ORGANIC TOMATOES"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="text-xs font-mono text-slate-400 uppercase">UPLOAD METADATA (OPTIONAL)</div>
              <div className="flex items-center gap-2">
                <button type="button" className="btn-secondary" onClick={pickFile}>CHOOSE FILE</button>
                <button type="button" className="btn-primary" onClick={uploadToPinata} disabled={!file || uploading}>
                  {uploading ? "UPLOADING..." : "UPLOAD TO IPFS"}
                </button>
                <input ref={fileInputRef} type="file" className="hidden" onChange={onFileChange} />
              </div>
              {uploadMsg && <div className={`text-xs font-mono ${uploadMsg.startsWith("✓") ? "text-cyan-400" : "text-slate-400"}`}>{uploadMsg}</div>}
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">IPFS URI</label>
                <input className="input" placeholder="ipfs://..." value={metaURI} onChange={(e) => setMetaURI(e.target.value)} readOnly={!metaURI} />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="text-lg font-mono text-cyan-400 uppercase tracking-wider mb-6 border-b border-slate-700 pb-3">
              STEP 2: ORIGIN DATA
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">ORIGIN LOCATION *</label>
              <input
                className="input"
                placeholder="SHANDONG, CHINA"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                required
              />
            </div>
            <div className="card p-4 bg-slate-900/60">
              <div className="text-xs font-mono text-slate-400 uppercase mb-2">BATCH SUMMARY</div>
              <div className="space-y-1 text-sm text-slate-300">
                <div><span className="text-slate-500">ID:</span> {batchId || "—"}</div>
                <div><span className="text-slate-500">ITEM:</span> {name || "—"}</div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="text-lg font-mono text-cyan-400 uppercase tracking-wider mb-6 border-b border-slate-700 pb-3">
              STEP 3: ENCRYPTED QUALITY SCORE
            </div>
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase mb-3">
                QUALITY RATING (0-100) • FHE ENCRYPTED
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(parseInt(e.target.value))}
                  className="flex-1 h-1 bg-slate-700 accent-cyan-500"
                />
                <div className="w-20 text-center">
                  <div className="text-4xl font-bold text-cyan-400 tabular-nums">{quality}</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-500 font-mono">
                ◆ DATA WILL BE ENCRYPTED ON-CHAIN USING FHEVM
              </div>
            </div>
            <div className="card p-4 bg-slate-900/60 border-cyan-500/30">
              <div className="text-xs font-mono text-cyan-400 uppercase mb-3">REVIEW BEFORE SUBMIT</div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-800">
                  <tr><td className="py-2 text-slate-500 w-32">BATCH</td><td className="text-slate-200">{batchId}</td></tr>
                  <tr><td className="py-2 text-slate-500">ITEM</td><td className="text-slate-200">{name}</td></tr>
                  <tr><td className="py-2 text-slate-500">ORIGIN</td><td className="text-slate-200">{origin}</td></tr>
                  <tr><td className="py-2 text-slate-500">QUALITY</td><td className="text-cyan-400">{quality}/100 (ENCRYPTED)</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 text-center">
            <div className="text-6xl text-cyan-400 mb-4">✓</div>
            <div className="text-2xl font-mono text-cyan-400 uppercase tracking-wider">
              BATCH REGISTERED
            </div>
            <div className="text-sm text-slate-400">
              Transaction confirmed on blockchain
            </div>
            {txHash && (
              <div className="card p-4 bg-slate-900/60">
                <div className="text-xs font-mono text-slate-500 mb-2">TX HASH</div>
                <div className="text-xs font-mono text-cyan-400 break-all">{txHash}</div>
              </div>
            )}
            <button 
              className="btn-secondary"
              onClick={() => {
                setStep(1);
                setBatchId("");
                setName("");
                setOrigin("");
                setMetaURI("");
                setQuality(85);
                setTxHash("");
                setMessage("");
              }}
            >
              CREATE ANOTHER BATCH
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      {step < 4 && (
        <div className="flex items-center justify-between">
          <button
            className="btn-secondary"
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
          >
            ← BACK
          </button>
          {step < 3 && (
            <button
              className="btn-primary"
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
            >
              NEXT →
            </button>
          )}
          {step === 3 && (
            <button
              className="btn-primary"
              onClick={onSubmit}
              disabled={loading || !isConnected || !canProceed()}
            >
              {loading ? "PROCESSING..." : "SUBMIT TO BLOCKCHAIN"}
            </button>
          )}
        </div>
      )}

      {/* Status Message */}
      {message && step < 4 && (
        <div className="card p-4 bg-slate-900/80 border-cyan-500/30">
          <div className="text-sm font-mono text-cyan-300">{message}</div>
        </div>
      )}
    </div>
  );
}
