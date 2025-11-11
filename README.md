# FoodTrack – FHEVM DApp (action)

本目录包含两部分：
- `contracts/` Hardhat 合约工程（FHEVM + AccessControl + Pausable）
- `frontend/` Next.js 前端（Tailwind + RainbowKit + wagmi），支持本地 Mock 与 Sepolia relayer-sdk 双模式

## 一、准备环境变量（不要把私钥写入代码！）

在 `action/contracts` 目录下创建 `.env`：

```
PRIVATE_KEY=你的私钥（0x开头）
ETHERSCAN_API_KEY=你的Etherscan Key
SEPOLIA_RPC=https://ethereum-sepolia-rpc.publicnode.com
```

在 `action/frontend` 目录下创建 `.env.local`（前端只需要合约地址）：

```
NEXT_PUBLIC_FOODTRACK_ADDRESS=0x...   # sepolia 部署后地址
NEXT_PUBLIC_FOODTRACK_LOCAL_ADDRESS=0x...  # 本地部署后地址（可选）
```

提示：你提供的测试网参数建议写入上述 .env，不要硬编码：
- 地址: 0xd3694b057dAbD2a7C59390d61575d2B7d103ddf0
- PRIVATE_KEY: fdb0b3c5e223fd6a138bb0fc5e9c5182d4fc28274e31cdfa5bc6298a41190116
- ETHERSCAN_API_KEY: QB3VMXRZRJ3WVAJ5ASH9823B9VHFBCVV3Y
- SEPOLIA_RPC: https://ethereum-sepolia-rpc.publicnode.com

## 二、本地开发（Mock + FHE）

1) 启动本地链并部署

```
cd action/contracts
npm i
npm run deploy:localhost
```

2) 运行前端

```
cd ../frontend
npm i
npm run dev
```

连接本地钱包（chainId=31337）后，前端将自动使用 MockFhevmInstance（本地加密/解密）。

## 三、测试网（Sepolia + relayer-sdk）

1) 部署合约

```
cd action/contracts
npm i
npm run deploy:sepolia
# 可选验证
npm run verify:sepolia
```

2) 配置前端地址并运行

```
cd ../frontend
# 写入 NEXT_PUBLIC_FOODTRACK_ADDRESS 为上一步部署地址
npm i
npm run dev
```

连接到 Sepolia 后，前端会加载 relayer-sdk（CDN）并通过 `createInstance(SepoliaConfig)` 创建实例，完成加密/解密流程（userDecrypt）。

## 四、功能说明

- 创建食材：公开字段上链；`remarkPtr(euint64)/geoPtr(euint32)` 以 FHE 密文存储，合约内 `FHE.allow` 授权创建者与合约。
- 追加流转：公开字段上链，并可选存储哈希校验。
- 查询：读取公开信息与密文句柄；前端可基于 relayer-sdk 的 `userDecrypt` 进行解密。
- 管理员：`grantDecryptPermission` 为监管/审计地址授予 FHE 解密权限。

## 五、目录结构

- contracts/
  - contracts/FoodTrackFHE.sol
  - deploy/deploy_foodtrack.ts
  - hardhat.config.ts / package.json / tsconfig.json
- frontend/
  - abi/FoodTrackFHEABI.ts / FoodTrackFHEAddresses.ts
  - fhevm/ 内含双模式实例化逻辑
  - hooks/useFoodTrackFHE.ts
  - components/ + app/

## 六、IPFS（可选）

如需使用 Pinata/Web3.storage 上传图片与元数据，可在前端新增上传函数并读取密钥自 `.env.local`。密钥勿硬编码至仓库。


