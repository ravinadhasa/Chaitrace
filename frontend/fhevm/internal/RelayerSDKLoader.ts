export type FhevmWindow = Window & { relayerSDK?: any };

const SDK_CDN_URL = "https://cdn.zama.ai/relayer-sdk-js/0.2.0/relayer-sdk-js.umd.cjs";

export async function loadRelayerSDK(): Promise<void> {
  if (typeof window === "undefined") throw new Error("Only browser");
  const w = window as FhevmWindow;
  if (w.relayerSDK) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SDK_CDN_URL}"]`);
    if (existing) {
      if ((window as FhevmWindow).relayerSDK) return resolve();
    }
    const script = document.createElement("script");
    script.src = SDK_CDN_URL;
    script.type = "text/javascript";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load relayer-sdk"));
    document.head.appendChild(script);
  });
}


