import { Pool } from '@uniswap/v4-sdk'
import { WRMB, USDC } from './tokens'
import { FEE, TICK_SPACING, HOOKS, QUOTER_ADDRESS, WRMB_ADDRESS, USDC_ADDRESS } from './constants'

/**
 * V4Quoter ABI (quoteExactInputSingle only)
 * See: https://docs.uniswap.org/contracts/v4/reference/periphery/interfaces/IV4Quoter
 */
export const QUOTER_ABI = [
  {
    inputs: [
      {
        components: [
          {
            components: [
              { name: 'currency0', type: 'address' },
              { name: 'currency1', type: 'address' },
              { name: 'fee', type: 'uint24' },
              { name: 'tickSpacing', type: 'int24' },
              { name: 'hooks', type: 'address' }
            ],
            name: 'poolKey',
            type: 'tuple'
          },
          { name: 'zeroForOne', type: 'bool' },
          { name: 'exactAmount', type: 'uint128' },
          { name: 'sqrtPriceLimitX96', type: 'uint160' },
          { name: 'hookData', type: 'bytes' }
        ],
        name: 'params',
        type: 'tuple'
      }
    ],
    name: 'quoteExactInputSingle',
    outputs: [
      { name: 'amountOut', type: 'uint256' },
      { name: 'gasEstimate', type: 'uint256' }
    ],
    stateMutability: 'nonpayable',
    type: 'function'
  }
] as const

/**
 * Build the args for calling quoteExactInputSingle on the V4Quoter.
 * This quotes WRMB → USDC (single hop).
 */
export function buildQuoteExactInputSingleArgs(amountIn: bigint) {
  const poolKey = Pool.getPoolKey(WRMB, USDC, FEE, TICK_SPACING, HOOKS)
  const zeroForOne = WRMB_ADDRESS.toLowerCase() < USDC_ADDRESS.toLowerCase()

  return {
    address: QUOTER_ADDRESS as `0x${string}`,
    abi: QUOTER_ABI,
    functionName: 'quoteExactInputSingle' as const,
    args: [
      {
        poolKey: {
          currency0: poolKey.currency0 as `0x${string}`,
          currency1: poolKey.currency1 as `0x${string}`,
          fee: poolKey.fee,
          tickSpacing: poolKey.tickSpacing,
          hooks: poolKey.hooks as `0x${string}`
        },
        zeroForOne,
        exactAmount: amountIn,
        sqrtPriceLimitX96: BigInt(0),
        hookData: '0x' as `0x${string}`
      }
    ] as const
  }
}
