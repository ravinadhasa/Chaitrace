// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {FHE, euint64, euint32, externalEuint64, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title FreshLedger – 食材供应链溯源（FHE 版，改名）
/// @notice 透明字段上链，同时对敏感字段（如 remarkPtr、geoPtr）采用 FHE 加密存储。
contract FreshLedgerFHE is AccessControl, Pausable, SepoliaConfig {
    bytes32 public constant PRODUCER_ROLE = keccak256("PRODUCER_ROLE");
    bytes32 public constant HANDLER_ROLE = keccak256("HANDLER_ROLE");

    struct FoodItem {
        string name;          // 明文名称
        string origin;        // 明文产地
        address producer;     // 创建者
        string batchId;       // 原始批次号（事件展示与直观展示）
        uint256 harvestDate;  // 采收时间（秒）
        string metaURI;       // IPFS 元数据（图片/说明）
        bool exists;          // 唯一性
        // FHE 加密字段（可选）：用于指向私密数据（例如 remark/IPFS 内部索引）
        euint64 remarkPtr;    // 备注加密句柄（例如内部指针/索引），仅授权者可解密
        euint32 geoPtr;       // 位置加密句柄（例如地理索引）
    }

    struct TransferRecord {
        address handler;      // 当前处理人
        string action;        // 操作类型（运输/仓储/分销）
        string location;      // 位置文本（公开展示，可与 geoPtr 配合）
        uint256 timestamp;    // 区块时间戳
        string remarkHash;    // 仅存 hash 以校验（可选）；明文放 IPFS
        // 新增：每条记录可选的加密坐标
        euint64 latEnc;       // 维度（乘以 1e6 的整数）
        euint64 lonEnc;       // 经度（乘以 1e6 的整数）
    }

    // 主键采用 keccak256(batchId) 固定长度，保留原始 batchId 用于事件/返回体
    mapping(bytes32 => FoodItem) private foodsByKey;
    mapping(bytes32 => TransferRecord[]) private transfersByKey;

    event FoodCreated(string batchId, address producer, uint256 timestamp);
    event FoodTransferred(string batchId, address handler, string action, uint256 timestamp);

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PRODUCER_ROLE, admin);
        _grantRole(HANDLER_ROLE, admin);
    }

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) { _pause(); }
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) { _unpause(); }

    function batchKeyOf(string memory batchId) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(batchId));
    }

    /// @notice 创建食材（含可选 FHE 加密字段：remarkPtr/geoPtr）
    /// @param _batchId 原始批次号（人类可读）
    /// @param _name 名称
    /// @param _origin 产地
    /// @param _metaURI IPFS 元数据
    /// @param remarkPtrExt 外部加密 euint64（指针/索引）
    /// @param remarkPtrProof 加密输入证明
    /// @param geoPtrExt 外部加密 euint32（地理索引）
    /// @param geoPtrProof 加密输入证明
    function registerItem(
        string memory _batchId,
        string memory _name,
        string memory _origin,
        string memory _metaURI,
        externalEuint64 remarkPtrExt,
        bytes calldata remarkPtrProof,
        externalEuint32 geoPtrExt,
        bytes calldata geoPtrProof
    ) external whenNotPaused onlyRole(PRODUCER_ROLE) {
        bytes32 key = batchKeyOf(_batchId);
        require(!foodsByKey[key].exists, "Food already exists");
        require(bytes(_batchId).length > 0 && bytes(_name).length > 0 && bytes(_origin).length > 0, "Invalid fields");

        euint64 remarkPtr = FHE.fromExternal(remarkPtrExt, remarkPtrProof);
        euint32 geoPtr = FHE.fromExternal(geoPtrExt, geoPtrProof);

        FoodItem storage f = foodsByKey[key];
        f.name = _name;
        f.origin = _origin;
        f.producer = msg.sender;
        f.batchId = _batchId;
        f.harvestDate = block.timestamp;
        f.metaURI = _metaURI;
        f.exists = true;
        f.remarkPtr = remarkPtr;
        f.geoPtr = geoPtr;

        // 授权：合约自身 + 创建者可解密
        FHE.allowThis(f.remarkPtr);
        FHE.allow(f.remarkPtr, msg.sender);
        FHE.allowThis(f.geoPtr);
        FHE.allow(f.geoPtr, msg.sender);

        emit FoodCreated(_batchId, msg.sender, block.timestamp);
    }

    /// @notice 追加流转记录（公开字段 + 可选哈希校验）
    function logTransit(
        string memory _batchId,
        string memory _action,
        string memory _location,
        string memory _remarkHash
    ) external whenNotPaused onlyRole(HANDLER_ROLE) {
        bytes32 key = batchKeyOf(_batchId);
        require(foodsByKey[key].exists, "Food not found");
        require(bytes(_action).length > 0, "Invalid action");

        transfersByKey[key].push(TransferRecord({
            handler: msg.sender,
            action: _action,
            location: _location,
            timestamp: block.timestamp,
            remarkHash: _remarkHash,
            latEnc: FHE.asEuint64(0),
            lonEnc: FHE.asEuint64(0)
        }));

        emit FoodTransferred(_batchId, msg.sender, _action, block.timestamp);
    }

    /// @notice 追加流转记录（同时写入加密坐标）
    function logTransitSecure(
        string memory _batchId,
        string memory _action,
        string memory _location,
        string memory _remarkHash,
        externalEuint64 latExt,
        bytes calldata latProof,
        externalEuint64 lonExt,
        bytes calldata lonProof
    ) external whenNotPaused onlyRole(HANDLER_ROLE) {
        bytes32 key = batchKeyOf(_batchId);
        require(foodsByKey[key].exists, "Food not found");
        require(bytes(_action).length > 0, "Invalid action");

        euint64 lat = FHE.fromExternal(latExt, latProof);
        euint64 lon = FHE.fromExternal(lonExt, lonProof);

        transfersByKey[key].push(TransferRecord({
            handler: msg.sender,
            action: _action,
            location: _location,
            timestamp: block.timestamp,
            remarkHash: _remarkHash,
            latEnc: lat,
            lonEnc: lon
        }));

        // 合约与当前处理人可解密（可选）
        FHE.allowThis(lat);
        FHE.allowThis(lon);
        FHE.allow(lat, msg.sender);
        FHE.allow(lon, msg.sender);

        emit FoodTransferred(_batchId, msg.sender, _action, block.timestamp);
    }

    /// @notice 为特定批次的 FHE 字段动态授权某个账户解密（例如审计/监管）
    function authorizeDecrypt(string memory _batchId, address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        bytes32 key = batchKeyOf(_batchId);
        require(foodsByKey[key].exists, "Food not found");
        FHE.allow(foodsByKey[key].remarkPtr, account);
        FHE.allow(foodsByKey[key].geoPtr, account);
    }

    /// @notice 读取 FoodItem（返回加密句柄）与所有公开流转记录
    function fetchItemOverview(string memory _batchId) external view returns (FoodItem memory, TransferRecord[] memory) {
        bytes32 key = batchKeyOf(_batchId);
        require(foodsByKey[key].exists, "Food not found");
        return (foodsByKey[key], transfersByKey[key]);
    }
}


