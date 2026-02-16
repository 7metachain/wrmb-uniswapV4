# WRMB — Uniswap V4 PoC

A Proof-of-Concept DApp demonstrating Uniswap V4 integration on Sepolia testnet, built with the **Uniswap V4 SDK**, React, wagmi, and viem.

## Overview

**WRMB (Wrapped Renminbi)** is a custom ERC20 token used to demonstrate core Uniswap V4 operations:

- **Pool Initialization** — Create a WRMB/USDC pool with 1% fee tier
- **Add Liquidity** — Provide liquidity via Position Manager
- **Swap** — Single-hop (WRMB → USDC) and multi-hop (WRMB → USDC → WETH)
- **Quoting** — Get swap price quotes via V4 Quoter before executing

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Tailwind CSS |
| Wallet | RainbowKit, wagmi 3, viem 2 |
| Uniswap | `@uniswap/v4-sdk`, `@uniswap/sdk-core` |
| Contracts | Solidity 0.8.20, Foundry |
| Network | Ethereum Sepolia Testnet |

## Project Structure

```
wrmb-uniswapv4/
├── packages/
│   ├── contracts/          # Solidity contracts (Foundry)
│   │   ├── src/
│   │   │   ├── WRMB.sol          # Custom ERC20 token
│   │   │   └── MockUSDC.sol      # Mock USDC (not used in frontend)
│   │   └── script/               # Deployment scripts
│   └── web/                # React frontend
│       └── src/
│           ├── App.tsx            # Main DApp UI
│           ├── abis.ts            # Contract ABIs
│           └── lib/               # SDK integration modules
│               ├── constants.ts   # Addresses & pool parameters
│               ├── tokens.ts      # Token definitions (sdk-core)
│               ├── pool.ts        # Pool initialization helpers
│               ├── swap.ts        # Swap encoding (single & multi-hop)
│               ├── liquidity.ts   # Add liquidity encoding
│               └── quoting.ts     # V4 Quoter integration
├── GUIDE.md                # Detailed usage guide
└── README.md               # This file
```

## Contract Addresses (Sepolia)

| Contract | Address |
|----------|---------|
| WRMB | `0x6c8BDA2908Adb5d608Ad8eb8D98BbA12E8B1D2cd` |
| USDC (Circle) | `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` |
| WETH | `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` |
| Position Manager | `0x429ba70129df741B2Ca2a85BC3A2a3328e5c09b4` |
| Universal Router | `0x3A9D48AB9751398BbFa63ad67599Bb04e4BdF98b` |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` |
| V4 Quoter | `0x61b3f2011a92d183c7dbadbda940a7555ccf9227` |

## Getting Started

### Prerequisites

- Node.js v18+
- MetaMask (or other wallet) configured for Sepolia
- Sepolia ETH for gas ([faucet](https://sepoliafaucet.com))

### Install & Run

```bash
cd packages/web
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

### Usage Flow

1. **Connect wallet** (MetaMask on Sepolia)
2. **Mint WRMB** — Get test tokens
3. **Approve tokens** — Permit2 approvals for WRMB and USDC
4. **Authorize contracts** — Permit2 → Router (for Swap) and Permit2 → PM (for Liquidity)
5. **Initialize Pool** — One-time pool creation at ~6:1 WRMB/USDC price
6. **Add Liquidity** — Deposit WRMB + USDC into the pool
7. **Get Quote** — Preview swap output
8. **Swap** — Execute WRMB → USDC or WRMB → USDC → WETH

See [GUIDE.md](./GUIDE.md) for detailed step-by-step instructions.

## Architecture

The frontend uses the **Uniswap V4 SDK** to construct all on-chain calldata:

```
App.tsx (UI + wagmi hooks)
  └── lib/
      ├── pool.ts       → V4PositionManager.createCallParameters()
      ├── swap.ts       → V4Planner + Actions for Universal Router
      ├── liquidity.ts  → V4PositionPlanner for modifyLiquidities()
      └── quoting.ts    → V4 Quoter quoteExactInputSingle()
```

Key design decisions:
- **SDK over manual encoding** — Uses `@uniswap/v4-sdk` instead of hand-written `encodeAbiParameters` / `encodePacked`
- **Modular `lib/` layer** — Each Uniswap operation is isolated in its own module
- **Constants centralized** — All addresses and pool parameters in `constants.ts`

## License

MIT
