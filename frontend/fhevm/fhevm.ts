import { loadRelayerSDK } from "./internal/RelayerSDKLoader";
import { createMockInstance } from "./internal/mock/fhevmMock";

export type FhevmInstance = any;

async function getChainIdFromProvider(provider: any): Promise<number> {
  if (!provider?.request) return 0;
  const hex = await provider.request({ method: "eth_chainId" });
  return parseInt(hex, 16);
}

export async function createFhevmInstance(provider: any): Promise<FhevmInstance> {
  const chainId = await getChainIdFromProvider(provider);

  // 本地（Hardhat）使用 mock
  if (chainId === 31337) {
    const rpcUrl = (provider as any)?.connection?.url || "http://127.0.0.1:8545";
    return await createMockInstance(rpcUrl, chainId);
  }

  // 测试网/生产：加载 relayer-sdk
  await loadRelayerSDK();
  const w = window as any;
  const sdk = w.relayerSDK;
  if (!sdk) throw new Error("Relayer SDK not loaded");

  // 优先使用新的 testnet 域名（.ai），失败时回退到旧域名（.cloud）
  const relayerUrlCandidates: string[] = [
    "https://relayer.testnet.zama.ai",
    "https://relayer.testnet.zama.cloud",
  ];

  let lastError: any = undefined;
  for (const relayerUrl of relayerUrlCandidates) {
    try {
      if (!sdk.__initialized__) {
        // 尝试用指定 relayer 覆盖默认配置
        await sdk.initSDK({ relayerUrl });
      }
      const config = { ...sdk.SepoliaConfig, network: provider, relayerUrl };
      const instance = await sdk.createInstance(config);
      return instance;
    } catch (e) {
      lastError = e;
      // 继续尝试下一个候选 URL
    }
  }
  throw lastError ?? new Error("Failed to initialize FHEVM relayer");
}


