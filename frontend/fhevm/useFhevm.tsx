"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createFhevmInstance, FhevmInstance } from "./fhevm";

export type FhevmGoState = "idle" | "loading" | "ready" | "error";

export function useFhevm(params: {
  provider: any;
  chainId?: number;
  enabled?: boolean;
}) {
  const { provider, enabled = true } = params;
  const [instance, setInstance] = useState<FhevmInstance | undefined>(undefined);
  const [status, setStatus] = useState<FhevmGoState>("idle");
  const [error, setError] = useState<Error | undefined>(undefined);
  const abortRef = useRef<boolean>(false);

  const refresh = useCallback(() => {
    setInstance(undefined);
    setError(undefined);
    setStatus("idle");
  }, []);

  useEffect(() => {
    if (!enabled || !provider) return;
    let mounted = true;
    abortRef.current = false;
    setStatus("loading");
    (async () => {
      try {
        const inst = await createFhevmInstance(provider);
        if (!mounted || abortRef.current) return;
        setInstance(inst);
        setStatus("ready");
      } catch (e: any) {
        if (!mounted || abortRef.current) return;
        setError(e);
        setStatus("error");
      }
    })();
    return () => {
      mounted = false;
      abortRef.current = true;
    };
  }, [provider, enabled]);

  return { instance, status, error, refresh };
}


