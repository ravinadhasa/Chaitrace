import { JsonRpcProvider } from "ethers";
import { MockFhevmInstance } from "@fhevm/mock-utils";

export type FhevmInstance = any;

export const createMockInstance = async (rpcUrl: string, chainId: number): Promise<FhevmInstance> => {
  const provider = new JsonRpcProvider(rpcUrl);
  // 尝试从本地 FHEVM Hardhat 节点读取元信息（简化：直接给出默认值或从后端提供接口）
  // 这里示例使用占位常量，真实项目可查询 rpc 的 `fhevm_relayer_metadata`
  const metadata = {
    ACLAddress: "0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D" as `0x${string}`,
    InputVerifierAddress: "0x901F8942346f7AB3a01F6D7613119Bca447Bb030" as `0x${string}`,
    KMSVerifierAddress: "0x1364cBBf2cDF5032C47d8226a6f6FBD2AFCDacAC" as `0x${string}`,
  };

  const instance = await MockFhevmInstance.create(provider, provider, {
    aclContractAddress: metadata.ACLAddress,
    chainId,
    gatewayChainId: 55815,
    inputVerifierContractAddress: metadata.InputVerifierAddress,
    kmsContractAddress: metadata.KMSVerifierAddress,
    verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
    verifyingContractAddressInputVerification: "0x812b06e1CDCE800494b79fFE4f925A504a9A9810",
  });
  return instance;
};


