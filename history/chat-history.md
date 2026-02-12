# 对话历史

---

## 1. 项目概述与关键合约接口

**问题：** 这个项目是什么？据说只是 proof of concept，用几个关键合约接口实现，是哪几个？期待用 uniswap-v4 的 sdk 重新实现是什么意思？项目只完成了 pool initialization、add liquidity 和 swap，没有 quoting。

**参考链接：** https://v4-by-example.vercel.app/create-liquidity

---

### 1.1 项目概述

**Cina** 是一个基于 Uniswap V4 的 Proof of Concept (PoC) DApp，运行在 Sepolia 测试网上，主要演示：

- 自定义 ERC20 测试代币 WRMB
- 自定义池初始化（WRMB/USDC，1% 手续费）
- 单跳/多跳 Swap：WRMB → USDC → WETH

GUIDE.md 中将其描述为 Uniswap V4 的 Proof-of-Concept。

---

### 1.2 使用的关键合约接口

从 `abis.ts` 和 `App.tsx` 看，主要使用以下合约接口：

| 合约 | 主要接口 | 作用 |
|------|----------|------|
| Position Manager | `initializePool` | 初始化池（PoolKey + sqrtPriceX96） |
| Position Manager | `modifyLiquidities` | 添加/修改流动性 |
| Universal Router | `execute` | 执行 Swap（单跳、多跳等） |
| Permit2 | `approve` | 代币授权，供 Router / Position Manager 使用 |
| ERC20 | `approve`, `mint`, `balanceOf` | 代币操作（WRMB 铸造、授权） |

**核心业务接口概括：**

- **Position Manager：** `initializePool`（初始化池）、`modifyLiquidities`（加仓）
- **Universal Router：** `execute`（执行 Swap）

---

### 1.3 用 Uniswap v4 SDK 重写的含义

当前实现是**手工编码 ABI 参数**的底层交互方式，例如：

```ts
// App.tsx Lines 137-140
const mintParams = encodeAbiParameters(
  parseAbiParameters('address, address, uint24, int24, address, int24, int24, uint256, uint128, uint128, address, bytes'),
  mintParams
);
```

以及 swap 的 `exactInputSingleParams`、path、action 编码等，都由开发者用 `encodeAbiParameters`、`encodePacked` 等手动完成。

**「用 uniswap-v4 的 SDK 重实现」指的是：**

- 使用官方 `@uniswap/v4-sdk` 和 `@uniswap/sdk-core`
- 用 SDK 提供的封装替代上述手动编码，例如：
  - **Swap：** 通过 `v4Planner` 构建并编码 swap 到 Universal Router（单跳、多跳均有示例）
  - **Liquidity：** 用 SDK 的 position minting / add-remove liquidity API
  - **Pool：** 用 SDK 的 create pool 等高级接口
- 同时获得：
  - **Quoting：** SDK 文档有 Getting a Quote 指南，可做 swap 预估
  - **StateView：** 用 StateView 读取池子状态，而不是直接查合约
  - 更清晰的类型和错误处理

---

### 1.4 实际完成的功能与 Quoting 缺失

**已实现部分：**

| 功能 | 实现方式 |
|------|----------|
| Pool 初始化 | `handleInitializePool` → `POSITION_MANAGER_ADDRESS.initializePool(poolKey, sqrtPriceX96)` |
| 添加流动性 | `handleAddLiquidity` → `modifyLiquidities`，手动编码 Mint、Settle、TAKE 等参数 |
| Swap | `handleSwap`：单跳 WRMB→USDC；多跳 WRMB→USDC→WETH（可接 UNWRAP_WETH 或 SWEEP） |

**Quoting 缺失：**

- 项目中没有任何 quoter 相关实现
- Swap 使用 `amountOutMin: BigInt(0)`，没有预报价或滑点计算：

```ts
// App.tsx Line 179
const amountOutMin = BigInt(0);
```

---

### 1.5 参考链接与 SDK 文档

- **Uniswap v4 by Example（创建流动性）：** https://v4-by-example.vercel.app/create-liquidity
- **Uniswap v4 SDK 文档：**
  - Overview
  - Getting a Quote
  - Single-Hop Swap
- **npm 包：** `@uniswap/v4-sdk` + `@uniswap/sdk-core`

**小结：** 当前项目用 4–5 个底层合约接口完成了 pool initialization、add liquidity 和 swap，但没有 quoting。用 `@uniswap/v4-sdk` 重写，可以保留这些功能，同时补上 quoting、StateView 等，并简化参数编码与维护。

---

## 2. Add Liquidity 操作失败如何 Debug？

### 2.1 确认是否缺少 Permit2 → PM (WRMB)

项目原本可能没有这个按钮，而 Add Liquidity 必须对 Position Manager 授权 WRMB。先看 App 里有没有，没有就先加上并执行一次。

### 2.2 在 Etherscan 上查 Permit2 授权

打开 **Permit2 Read Contract**，调用 `allowance`：

- `(你的地址, WRMB 地址, Position Manager 地址)`
- `(你的地址, USDC 地址, Position Manager 地址)`

检查两边的 `amount` 和 `expiration` 是否都正常、是否过期。

### 2.3 跳过 simulate，让交易上链

临时注释 `simulateContract`，只保留 `writeContract`，再点 Add Liquidity。这样交易会上链（但可能 revert），就可以在 Etherscan 上看到 Internal Txns、Logs，更容易判断是哪一步失败。

---

## 3. Uniswap v4 SDK 迁移计划

### 阶段 0：准备（Prerequisite）

| 任务 | 说明 |
|------|------|
| 0.1 安装依赖 | `npm i @uniswap/v4-sdk @uniswap/sdk-core` |
| 0.2 配置环境 | 确认 wagmi 的 chain 配置（Sepolia）、合约地址 |
| 0.3 代码结构 | 新建 `sdk/` 或 `lib/` 目录，集中放 SDK 相关逻辑 |

### 阶段 1：Pool 初始化（Initialize Pool）

| 任务 | 说明 |
|------|------|
| 1.1 学习 SDK 能力 | 查阅 [Create Pool](https://docs.uniswap.org/sdk/v4/guides/advanced/create-pool) |
| 1.2 替换实现 | 用 SDK 的 create pool API 替代当前手写的 PoolKey + `initializePool` |
| 1.3 验证 | 保留或新建测试，确认初始化结果与之前一致 |

### 阶段 2：Swap（交易）

| 任务 | 说明 |
|------|------|
| 2.1 学习 Swap | 查阅 [Single-Hop](https://docs.uniswap.org/sdk/v4/guides/swaps/single-hop-swapping)、[Multi-Hop](https://docs.uniswap.org/sdk/v4/guides/swaps/multi-hop-swapping) |
| 2.2 替换单跳 | 用 `v4Planner` 替代当前手写的 commands/inputs/swap params |
| 2.3 替换多跳 | 用 SDK 的 path 构建和编码替代手动 path 编码 |
| 2.4 验证 | 单跳 WRMB→USDC、多跳 WRMB→USDC→WETH 均能成功 |

### 阶段 3：Quoting（询价，新增功能）

| 任务 | 说明 |
|------|------|
| 3.1 学习 Quoting | 查阅 [Getting a Quote](https://docs.uniswap.org/sdk/v4/guides/swaps/quoting) |
| 3.2 实现询价 | 在 Swap 前调用 SDK 获取预估输出、价格影响等 |
| 3.3 接入 UI | 在 Swap 输入框旁显示预估输出、或设置 slippage |

### 阶段 4：Add Liquidity（添加流动性）

| 任务 | 说明 |
|------|------|
| 4.1 学习 Liquidity | 查阅 [Position Minting](https://docs.uniswap.org/sdk/v4/guides/liquidity/position-minting)、[Add/Remove Liquidity](https://docs.uniswap.org/sdk/v4/guides/liquidity/add-remove-liquidity) |
| 4.2 替换实现 | 用 SDK 的 position mint / add liquidity API 替代当前手写 `modifyLiquidities` 编码 |
| 4.3 验证 | 能成功添加流动性，且金额/范围与预期一致 |

### 阶段 5：清理与优化

| 任务 | 说明 |
|------|------|
| 5.1 删除冗余代码 | 移除 App.tsx 中不再需要的手动 `encodeAbiParameters`、`encodePacked` 等 |
| 5.2 精简 abis.ts | 仅保留 SDK 未覆盖的 ABI（如 Permit2、WRMB 等） |
| 5.3 错误处理 | 使用 SDK 解析的错误信息替代当前自定义错误处理 |
| 5.4 文档 | 更新 GUIDE.md，注明已迁移到 Uniswap v4 SDK |

### 建议执行顺序（依赖关系）

```
0. 准备
   ↓
1. Pool 初始化（相对简单）
   ↓
2. Swap（使用频率高，先打通主流程）
   ↓
3. Quoting（依赖 Swap，可提高体验）
   ↓
4. Add Liquidity（当前问题最多，用 SDK 可降低出错）
   ↓
5. 清理与优化
```

### 风险与注意点

| 风险 | 应对 |
|------|------|
| SDK 与链上合约版本不一致 | 确认 Sepolia 上的合约与 SDK 支持的版本一致 |
| Permit2 授权流程 | 授权逻辑保持不变，仍用 wagmi + 合约调用 |
| 依赖升级 | 关注 `@uniswap/v4-sdk` 和 wagmi 的版本兼容性 |
