import { ethers } from "ethers";

// 按官方模板风格：使用 EIP-712 TypedData 进行解密授权签名
export class FhevmDecryptionSignature {
  publicKey: string;
  privateKey: string;
  signature: string;
  contractAddresses: string[];
  userAddress: `0x${string}`;
  startTimestamp: number;
  durationDays: number;

  private constructor(init: FhevmDecryptionSignature) {
    Object.assign(this, init);
  }

  static async create(
    instance: any,
    contractAddresses: string[],
    signer: ethers.Signer
  ) {
    const userAddress = (await signer.getAddress()) as `0x${string}`;

    // 1) 生成密钥对
    const keypair = instance.generateKeypair
      ? instance.generateKeypair()
      : { publicKey: "0x", privateKey: "0x" };

    // 2) 使用 SDK 直接生成正确的 EIP-712 结构（避免与 relayer 期望不一致）
    const now = Math.floor(Date.now() / 1000);
    const startTimestamp = now;
    const durationDays = 7;
    const eip712 = instance.createEIP712(
      keypair.publicKey,
      contractAddresses,
      startTimestamp,
      durationDays
    );

    const ensureHex = (v: any): `0x${string}` => {
      if (v == null) return "0x" as `0x${string}`;
      if (typeof v !== "string" && typeof (v as any).length === "number") {
        return ethers.hexlify(v as any) as `0x${string}`;
      }
      const s = String(v);
      return (s.startsWith("0x") ? s : ("0x" + s)) as `0x${string}`;
    };
    const pubHex = ensureHex((keypair.publicKey as any)?.data ?? keypair.publicKey);
    const privHex = ensureHex((keypair.privateKey as any)?.data ?? keypair.privateKey);

    // 3) EIP-712 签名（按 SDK 返回的 types 与 domain）
    const anySigner = signer as any;
    const hasV6 = typeof anySigner?.signTypedData === "function";
    const hasV5 = typeof anySigner?._signTypedData === "function";
    if (!hasV6 && !hasV5) {
      throw new Error("signer.signTypedData/_signTypedData is not a function");
    }
    const domain = eip712.domain;
    // SDK 返回的 types 包含 EIP712Domain，ethers v6 需要移除它
    const allTypes = eip712.types;
    const types: any = {};
    for (const key in allTypes) {
      if (key !== "EIP712Domain") {
        types[key] = allTypes[key];
      }
    }
    const message = eip712.message;

    const signature = hasV6
      ? await anySigner.signTypedData(domain, types, message)
      : await anySigner._signTypedData(domain, types, message);

    return new FhevmDecryptionSignature({
      publicKey: pubHex,
      privateKey: privHex,
      signature,
      contractAddresses,
      userAddress,
      startTimestamp,
      durationDays,
    } as any);
  }
}


