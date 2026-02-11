# Cina: Uniswap V4 POC Guide

Welcome to the **Cina** project! This repository demonstrates a Proof-of-Concept for interacting with Uniswap V4 on the Sepolia Testnet, featuring:
-   **WRMB**: A custom ERC20 test token.
-   **V4 Liquidity**: Custom pool initialization (WRMB/USDC 1% Fee).
-   **Multi-Hop Swapping**: Routing from `WRMB` -> `USDC` -> `WETH`.

## 🚀 Getting Started

### Prerequisites
-   **Node.js** (v18+)
-   **Git**

### 1. Installation
Clone the repository and install dependencies in the web package:

```bash
cd packages/web
npm install
```

### 2. Configuration
The web project is pre-configured for **Sepolia Testnet**.
Key addresses are located in `packages/web/src/App.tsx`.

> **Note for Contract Deployment**:
> If you wish to deploy the contracts yourself, you must configure your private key:
> 1.  Open `packages/contracts/.env`.
> 2.  Replace `YOUR_PRIVATE_KEY_HERE` with your actual Sepolia private key.

-   **WRMB Token**: `0x6c8BDA2908Adb5d608Ad8eb8D98BbA12E8B1D2cd` (**deploy your own WRMB token contract and replace with your WRMB token address**)
-   **USDC Token**: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` (**Circle official sepolia USDC address**)

### 3. Deploy Your Own Token
To deploy fresh contracts (e.g., your own WRMB):

1.  Navigate to the contracts directory:
    ```bash
    cd packages/contracts
    ```
2.  Ensure you have set your `PRIVATE_KEY` in `.env`.
3.  Run the deployment script using Foundry:
    ```bash
    # Load .env variables
    source .env

    # Deploy WRMB
    forge script script/DeployWRMB.s.sol --rpc-url $RPC_URL --broadcast
    ```
4.  Copy the **Deployed Address** from the terminal output.
5.  Update `packages/web/src/App.tsx` with your new address:
    ```typescript
    const WRMB_ADDRESS = '0xYourNewAddress...';
    ```

### 4. Running the App
Start the local development server:

```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🧪 Features & Usage

### A. Connect Wallet
Connect your **RainbowKit** compatible wallet (e.g., MetaMask, Rabby) switched to **Sepolia**.

### B. Mint Testing Tokens
1.  Click the **"Mint 100 WRMB"** button.
2.  Confirm the transaction to receive test tokens.

### C. Initialize Pool (If Needed)
*Only required if the pool does not exist or needs a reset.*
1.  Click **"1. Initialize WRMB/USDC Pool (6:1)"**.
2.  This sets the starting price to approx 6 WRMB = 1 USDC.

### D. Add Liquidity
1.  Click **"2. Add Liquidity (WRMB + USDC)"**.
2.  This deposits both tokens into the pool range `[280000, 310000]`.
3.  Ensure you have approved spending for both tokens (the UI handles approvals).

### E. Swap
1.  **Single Hop**: Select **USDC** as target. Enter amount (e.g., 10 WRMB). Click "Swap".
2.  **Multi-Hop**: Select **WETH** as target.
    -   Routing: `WRMB` (1% Pool) -> `USDC` (0.3% Pool) -> `WETH`.
    -   Includes auto-unwrapping logic if native ETH is desired (code supported).

---

Happy Hacking! 🦄
