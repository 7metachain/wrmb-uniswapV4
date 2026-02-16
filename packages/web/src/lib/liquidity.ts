import { V4PositionPlanner, Pool, Actions } from '@uniswap/v4-sdk'
import { WRMB, USDC } from './tokens'
import { FEE, TICK_SPACING, HOOKS, WRMB_ADDRESS } from './constants'

/**
 * Build the encoded unlockData for modifyLiquidities (Mint + SettlePair).
 * Uses SDK V4PositionPlanner to replace manual encodeAbiParameters.
 *
 * @param tickLower - Lower tick (must be aligned to TICK_SPACING)
 * @param tickUpper - Upper tick (must be aligned to TICK_SPACING)
 * @param liquidity - Amount of liquidity to mint
 * @param amount0Max - Max token0 to spend
 * @param amount1Max - Max token1 to spend
 * @param recipient - Address to receive the LP NFT
 */
export function buildAddLiquidityData(
  tickLower: number,
  tickUpper: number,
  liquidity: bigint,
  amount0Max: bigint,
  amount1Max: bigint,
  recipient: string
): string {
  const poolKey = Pool.getPoolKey(WRMB, USDC, FEE, TICK_SPACING, HOOKS)

  // Determine sorted token order
  const [token0] = WRMB.address.toLowerCase() < USDC.address.toLowerCase()
    ? [WRMB, USDC]
    : [USDC, WRMB]

  // We need a minimal Pool object for V4PositionPlanner.addMint
  // Using sqrtPriceX96 for 6:1 WRMB/USDC, liquidity=0, tick=0 as placeholders
  const pool = new Pool(
    WRMB, USDC,
    FEE, TICK_SPACING, HOOKS,
    '194068512568902838027672377364578304', // sqrtPriceX96 for 6:1
    0,  // liquidity placeholder
    0   // tickCurrent placeholder
  )

  const planner = new V4PositionPlanner()
  planner.addMint(
    pool,
    tickLower,
    tickUpper,
    liquidity.toString(),
    amount0Max.toString(),
    amount1Max.toString(),
    recipient,
    '0x'
  )
  planner.addSettlePair(WRMB, USDC)

  return planner.finalize()
}
