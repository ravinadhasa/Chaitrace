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

  if (!sdk.__initialized__) {
    await sdk.initSDK();
  }
  const config = { ...sdk.SepoliaConfig, network: provider };
  const instance = await sdk.createInstance(config);
  return instance;
}


