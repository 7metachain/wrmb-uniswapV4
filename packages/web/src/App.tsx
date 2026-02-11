import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useState } from 'react';
import { useWriteContract, useWaitForTransactionReceipt, usePublicClient, useConnection } from 'wagmi';
import { parseEther, encodeAbiParameters, parseAbiParameters, encodePacked, parseUnits } from 'viem';
import { POSITION_MANAGER_ABI, PERMIT2_ABI, ERC20_ABI, UNIVERSAL_ROUTER_ABI } from './abis';

// Configuration
const WRMB_ADDRESS = "0x6c8BDA2908Adb5d608Ad8eb8D98BbA12E8B1D2cd";
// Sepolia Universal Router
const UNIVERSAL_ROUTER_ADDRESS = "0x3A9D48AB9751398BbFa63ad67599Bb04e4BdF98b";
const PERMIT2_ADDRESS = "0x000000000022D473030F116dDEE9F6B43aC78BA3";

// Official Sepolia USDC (Circle)
const USDC_ADDRESS = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238";

// Position Manager
const POSITION_MANAGER_ADDRESS = "0x429ba70129df741B2Ca2a85BC3A2a3328e5c09b4";

// Pool Key Constants
const FEE = 10000; // Hop 1: WRMB/USDC (Our Pool) -> 1%
const FEE_HOP_2 = 3000; // Hop 2: USDC/WETH (Public Pool) -> 0.3%
const TICK_SPACING = 200; // For 1% pool
const TICK_SPACING_HOP_2 = 60; // For 0.3% pool
const HOOKS = "0x0000000000000000000000000000000000000000";

const WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
const ETH_ADDRESS = '0x0000000000000000000000000000000000000000'; // V4 uses address(0) for Native ETH

const TOKENS = [
  { symbol: 'USDC', name: 'Official USDC', address: USDC_ADDRESS },
  { symbol: 'WETH', name: 'Wrapped Ether', address: WETH_ADDRESS },
  { symbol: 'CUSTOM', name: 'Custom Address', address: '' }
];

function App() {
  const { address } = useConnection();
  const { mutate: writeContract, data: hash, error } = useWriteContract();
  useWaitForTransactionReceipt({ hash });
  const publicClient = usePublicClient();

  const [mintAmount, setMintAmount] = useState('100');
  const [swapAmount, setSwapAmount] = useState('1');
  const [targetToken, setTargetToken] = useState(USDC_ADDRESS);
  const [isCustomToken, setIsCustomToken] = useState(false);

  // Helper to sort tokens for PoolKey
  const [token0, token1] = WRMB_ADDRESS.toLowerCase() < USDC_ADDRESS.toLowerCase()
    ? [WRMB_ADDRESS, USDC_ADDRESS]
    : [USDC_ADDRESS, WRMB_ADDRESS];

  const handleTokenSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'CUSTOM') {
      setIsCustomToken(true);
      setTargetToken('');
    } else {
      setIsCustomToken(false);
      setTargetToken(val);
    }
  };

  const handleMintWRMB = () => {
    if (!address) return;
    writeContract({
      address: WRMB_ADDRESS,
      abi: ERC20_ABI,
      functionName: 'mint',
      args: [address, parseEther(mintAmount)],
    });
  };

  // Removed handleMintUSDC as we are using Official USDC (External Faucet Required)

  // ... (existing imports/constants)

  const handleAddLiquidity = async () => {
    if (!address || !publicClient) return;

    try {
      console.log("Preparing Add Liquidity...");
      const poolKeyTuple = [token0, token1, FEE, TICK_SPACING, HOOKS];

      // User Budget: 120 WRMB (18 dec) and 20 USDC (6 dec)
      // We must determine which amount corresponds to token0/token1
      const isToken0WRMB = token0.toLowerCase() === WRMB_ADDRESS.toLowerCase();

      const amountWRMB = parseEther("120"); // 120 * 10^18
      const amountUSDC = parseUnits("20", 6); // 20 * 10^6

      const amount0Max = isToken0WRMB ? amountWRMB : amountUSDC;
      const amount1Max = isToken0WRMB ? amountUSDC : amountWRMB;

      // Estimate Liquidity:
      // The previous value (10^7) resulted in dust amounts (~0.000001 USDC).
      // To effectively deposit ~20 USDC, we need to scale up by ~20,000,000x.
      // New Target Liquidity: Scaled down due to wide range (30k ticks vs 1.2k)
      // Range increased 25x -> Liquidity must decrease ~25x to fit fixed token budget.
      // 2e14 / 20 = 1e13.
      const liquidity = BigInt("10000000000000");

      console.log("PoolKey:", poolKeyTuple);
      console.log(`Amounts: T0: ${amount0Max}, T1: ${amount1Max}, L: ${liquidity}`);

      // Debug: Explicitly log the values being encoded
      const mintValues = [
        token0,
        token1,
        FEE,
        TICK_SPACING,
        HOOKS,
        280000, // tickLower (Aligned to 200)
        310000, // tickUpper (Aligned to 200)
        liquidity,
        amount0Max,
        amount1Max,
        address,
        "0x"
      ];
      console.log("Mint Values:", mintValues);

      // Use a comma-separated list of types (NO outer parens) so it parses as a list of 12 arguments
      const mintParams = encodeAbiParameters(
        parseAbiParameters('address, address, uint24, int24, address, int24, int24, uint256, uint128, uint128, address, bytes'),
        mintValues
      );

      console.log("MintParams built successfully:", mintParams);

      const settleParams = encodeAbiParameters(
        parseAbiParameters('address, address'),
        [token0, token1]
      );

      const actions = encodePacked(['uint8', 'uint8'], [2, 13]);

      // encodeAbiParameters for (bytes, bytes[]) 
      // Note: parseAbiParameters('bytes, bytes[]') returns [bytes, bytes[]]
      // args should be [actions, [mintParams, settleParams]]
      const encodedInput = encodeAbiParameters(
        parseAbiParameters('bytes, bytes[]'),
        [actions, [mintParams, settleParams]]
      );

      const args = [
        encodedInput,
        BigInt(Math.floor(Date.now() / 1000) + 600) // Deadline
      ];

      console.log("Simulating modifyLiquidities...");

      // Simulate first to catch specific revert reasons
      await publicClient.simulateContract({
        address: POSITION_MANAGER_ADDRESS,
        abi: POSITION_MANAGER_ABI,
        functionName: 'modifyLiquidities',
        account: address,
        args: args
      });

      console.log("Simulation passed. Sending transaction...");

      writeContract({
        address: POSITION_MANAGER_ADDRESS,
        abi: POSITION_MANAGER_ABI,
        functionName: 'modifyLiquidities',
        args: args
      });
    } catch (e: any) {
      console.error("Add Liquidity Failed:", e);
      const msg = e.shortMessage || e.message || "Unknown error";
      alert(`Transaction Failed: ${msg}`);
    }
  };

  const handleSwap = async () => {
    if (!address || !publicClient) return;

    try {
      console.log("Preparing Swap...");
      const amountIn = parseEther(swapAmount);
      const amountOutMin = BigInt(0);

      let commands: `0x${string}`;
      let inputs: readonly `0x${string}`[];

      if (targetToken.toLowerCase() === USDC_ADDRESS.toLowerCase()) {
        // SINGLE HOP: WRMB -> USDC
        console.log("Mode: SINGLE HOP");
        const zeroForOne = WRMB_ADDRESS.toLowerCase() < USDC_ADDRESS.toLowerCase();

        // Correct Param Structure: [ [PoolKey], zeroForOne, amountIn, amountOutMin, hookData ]
        const exactInputSingleParams = [
          [token0, token1, FEE, TICK_SPACING, HOOKS], // Nested PoolKey Tuple
          zeroForOne,
          amountIn,
          amountOutMin,
          "0x" // hookData
        ];

        const params = [
          // 1. Swap Params
          encodeAbiParameters(
            parseAbiParameters('((address, address, uint24, int24, address), bool, uint128, uint128, bytes)'),
            [exactInputSingleParams]
          ),
          // 2. SETTLE_ALL Input
          encodeAbiParameters(parseAbiParameters('address, uint256'), [WRMB_ADDRESS, amountIn]),
          // 3. TAKE_ALL Output
          encodeAbiParameters(parseAbiParameters('address, uint256'), [USDC_ADDRESS, amountOutMin])
        ];

        const actions = encodePacked(['uint8', 'uint8', 'uint8'], [6, 12, 15]); // SWAP, SETTLE_ALL, TAKE_ALL

        const v4SwapInput = encodeAbiParameters(
          parseAbiParameters('bytes, bytes[]'),
          [actions, params]
        );

        commands = encodePacked(['uint8'], [0x10]); // V4_SWAP
        inputs = [v4SwapInput];

      } else {
        // MULTI HOP: WRMB -> USDC -> TARGET
        console.log("Mode: MULTI HOP");
        console.log("Target Token:", targetToken);
        if (!targetToken) {
          alert("Target Token invalid");
          return;
        }

        // Determine Output Logic (ETH vs Token)
        const isNativeETH = targetToken === ETH_ADDRESS;
        const actualTargetToken = isNativeETH ? WETH_ADDRESS : targetToken;
        console.log(`Routing: WRMB -> USDC -> ${isNativeETH ? 'WETH -> ETH' : actualTargetToken}`);

        // Path: [ {USDC, 1%...}, {Target, 0.3%...} ]
        // PathKey Struct: (intermediateCurrency, fee, tickSpacing, hooks, hookData)
        // Path: Array of Objects matching the schema components
        const path = [
          { intermediateCurrency: USDC_ADDRESS, fee: FEE, tickSpacing: TICK_SPACING, hooks: HOOKS, hookData: "0x" },
          { intermediateCurrency: actualTargetToken, fee: FEE_HOP_2, tickSpacing: TICK_SPACING_HOP_2, hooks: HOOKS, hookData: "0x" }
        ];
        console.log("Path:", path);

        const exactInputParams = {
          currencyIn: WRMB_ADDRESS,
          path: path,
          amountIn: amountIn,
          amountOutMinimum: amountOutMin
        };

        const exactInputParamsSchema = {
          components: [
            { name: 'currencyIn', type: 'address' },
            {
              name: 'path', type: 'tuple[]', components: [
                { name: 'intermediateCurrency', type: 'address' },
                { name: 'fee', type: 'uint24' },
                { name: 'tickSpacing', type: 'int24' },
                { name: 'hooks', type: 'address' },
                { name: 'hookData', type: 'bytes' }
              ]
            },
            { name: 'amountIn', type: 'uint128' },
            { name: 'amountOutMinimum', type: 'uint128' }
          ],
          name: 'params',
          type: 'tuple'
        } as const;

        const params = [
          // 1. Swap Params (Nested Tuple for Pointer Encoding)
          encodeAbiParameters(
            [exactInputParamsSchema],
            [exactInputParams]
          ),
          // 2. SETTLE_ALL Input (WRMB)
          encodeAbiParameters(parseAbiParameters('address, uint256'), [WRMB_ADDRESS, amountIn]),
          // 3. TAKE_ALL Output (Target)
          encodeAbiParameters(parseAbiParameters('address, uint256'), [actualTargetToken, amountOutMin])
        ];

        const actions = encodePacked(['uint8', 'uint8', 'uint8'], [7, 12, 15]); // SWAP_EXACT_IN (7), SETTLE_ALL, TAKE_ALL

        const v4SwapInput = encodeAbiParameters(
          parseAbiParameters('bytes, bytes[]'),
          [actions, params]
        );

        if (isNativeETH) {
          console.log("Appending UNWRAP_WETH command...");
          commands = encodePacked(['uint8', 'uint8'], [0x10, 0x0b]);
          const unwrapInput = encodeAbiParameters(
            parseAbiParameters('address, uint256'),
            [address, amountOutMin]
          );
          inputs = [v4SwapInput, unwrapInput];
        } else {
          console.log("Appending SWEEP command...");
          commands = encodePacked(['uint8', 'uint8'], [0x10, 0x04]);
          const sweepInput = encodeAbiParameters(
            parseAbiParameters('address, address, uint256'),
            [actualTargetToken, address, amountOutMin]
          );
          inputs = [v4SwapInput, sweepInput];
        }
      }

      const args = [
        commands,
        inputs,
        BigInt(Math.floor(Date.now() / 1000) + 600)
      ];

      console.log("Simulating Swap...");
      await publicClient.simulateContract({
        address: UNIVERSAL_ROUTER_ADDRESS,
        abi: UNIVERSAL_ROUTER_ABI,
        functionName: 'execute',
        account: address,
        args: args
      });
      console.log("Swap simulation passed.");

      writeContract({
        address: UNIVERSAL_ROUTER_ADDRESS,
        abi: UNIVERSAL_ROUTER_ABI,
        functionName: 'execute',
        args: args
      });
    } catch (e: any) {
      console.error("Swap Error:", e);
      const msg = e.shortMessage || e.message || "Unknown error";
      alert(`Swap Failed: ${msg}`);
    }
  };

  const handleInitializePool = async () => {
    if (!address || !publicClient) return;
    try {
      console.log("Initializing Pool...");
      // SqrtPriceX96 for 6:1 ratio (1 USDC = 6 WRMB)
      // Price = 6 * 10^12 (Raw) -> SqrtPriceX96 = 194068512568902838027672377364578304
      const sqrtPriceX96 = BigInt("194068512568902838027672377364578304");

      const poolKey = {
        currency0: token0,
        currency1: token1,
        fee: FEE,
        tickSpacing: TICK_SPACING,
        hooks: HOOKS
      };

      const args = [poolKey, sqrtPriceX96];

      await publicClient.simulateContract({
        address: POSITION_MANAGER_ADDRESS,
        abi: POSITION_MANAGER_ABI,
        functionName: 'initializePool',
        account: address,
        args: args
      });
      console.log("Initialize Simulation Passed.");

      writeContract({
        address: POSITION_MANAGER_ADDRESS,
        abi: POSITION_MANAGER_ABI,
        functionName: 'initializePool',
        args: args
      });

    } catch (e: any) {
      console.error("Initialize Error:", e);
      const msg = e.shortMessage || e.message || "Unknown error";
      alert(`Initialize Failed: ${msg}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-8 font-sans">
      <header className="w-full max-w-4xl flex justify-between items-center mb-12">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-500 to-violet-500 bg-clip-text text-transparent">
          Cina Dapp (V4)
        </h1>
        <ConnectButton />
      </header>

      <main className="w-full max-w-lg flex flex-col gap-8">

        {/* Mint Section */}
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
          <h2 className="text-xl font-semibold mb-4 text-pink-400">Step 1: Get Tokens</h2>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-gray-400">Mint Amount (WRMB)</label>
              <input
                type="number"
                value={mintAmount}
                onChange={(e) => setMintAmount(e.target.value)}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 mt-1 focus:outline-none focus:border-pink-500"
              />
            </div>
            <div className="flex gap-4">
              <button
                onClick={handleMintWRMB}
                className="flex-1 bg-pink-600 hover:bg-pink-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
              >
                Mint WRMB
              </button>
            </div>
            <p className="text-xs text-gray-500 text-center">Note: Get Official USDC from Sepolia Faucet.</p>

            {/* Approvals Helper */}
            <div className="flex gap-2">
              <button
                onClick={() => writeContract({
                  address: WRMB_ADDRESS,
                  abi: ERC20_ABI,
                  functionName: 'approve',
                  args: [PERMIT2_ADDRESS, parseEther('1000000')]
                })}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg text-xs"
              >
                Approve Permit2 (WRMB)
              </button>
              <button
                onClick={() => writeContract({
                  address: PERMIT2_ADDRESS,
                  abi: PERMIT2_ABI,
                  functionName: 'approve',
                  args: [WRMB_ADDRESS, UNIVERSAL_ROUTER_ADDRESS, BigInt(2) ** BigInt(159), 2000000000]
                })}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg text-xs"
              >
                Permit2 → Router (WRMB)
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => writeContract({
                  address: USDC_ADDRESS,
                  abi: ERC20_ABI,
                  functionName: 'approve',
                  args: [PERMIT2_ADDRESS, parseEther('1000000')]
                })}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg text-xs"
              >
                Approve Permit2 (USDC)
              </button>
              <button
                onClick={() => writeContract({
                  address: PERMIT2_ADDRESS,
                  abi: PERMIT2_ABI,
                  functionName: 'approve',
                  args: [USDC_ADDRESS, POSITION_MANAGER_ADDRESS, BigInt(2) ** BigInt(159), 2000000000]
                })}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg text-xs"
              >
                Permit2 → PM (USDC)
              </button>
            </div>


          </div>
        </div>

        {/* Add Liquidity Section */}
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
          <h2 className="text-xl font-semibold mb-4 text-blue-400">Step 2: Initialize Pool</h2>
          <div className="flex flex-col gap-4">
            <button
              onClick={handleInitializePool}
              className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
              title="Sets 1 USDC = 6 WRMB"
            >
              1. Initialize WRMB/USDC Pool (6:1)
            </button>
            <button
              onClick={handleAddLiquidity}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
              title="Requires Pool to be initialized first"
            >
              2. Add Liquidity (WRMB + USDC)
            </button>
          </div>
        </div>

        {/* Swap Section */}
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
          <h2 className="text-xl font-semibold mb-4 text-violet-400">Step 3: Swap</h2>

          <div className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-gray-400">Amount In (WRMB)</label>
              <input
                type="number"
                value={swapAmount}
                onChange={(e) => setSwapAmount(e.target.value)}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 mt-1 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="text-xs text-gray-400">Target Token</label>
              <select
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 mt-1 focus:outline-none focus:border-violet-500 mb-2"
                onChange={handleTokenSelect}
                defaultValue={USDC_ADDRESS}
              >
                {TOKENS.map(t => (
                  <option key={t.symbol} value={t.symbol === 'CUSTOM' ? 'CUSTOM' : t.address}>
                    {t.symbol} - {t.name}
                  </option>
                ))}
              </select>

              {isCustomToken && (
                <input
                  type="text"
                  placeholder="0x..."
                  value={targetToken}
                  onChange={(e) => setTargetToken(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 mt-1 focus:outline-none focus:border-violet-500 font-mono text-sm"
                />
              )}
            </div>

            <button
              onClick={handleSwap}
              className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Swap WRMB → {TOKENS.find(t => t.address.toLowerCase() === targetToken.toLowerCase())?.symbol || "Target"}
            </button>
          </div>
        </div>

        {hash && <div className="mt-4 text-xs text-gray-400 truncate p-2 bg-gray-900 rounded">Tx: {hash}</div>}
        {error && <div className="mt-4 text-xs text-red-400 break-words p-2 bg-gray-900 rounded border border-red-900">Error: {error.message}</div>}

      </main>
    </div>
  );
}

export default App;
