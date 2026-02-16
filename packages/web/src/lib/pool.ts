import { Pool, V4PositionManager } from '@uniswap/v4-sdk'
import { WRMB, USDC } from './tokens'
import { FEE, TICK_SPACING, HOOKS } from './constants'

/**
 * Get the PoolKey for the WRMB/USDC pool.
 * SDK automatically sorts currencies (token0 < token1).
 */
export function getWrmbUsdcPoolKey() {
  return Pool.getPoolKey(WRMB, USDC, FEE, TICK_SPACING, HOOKS)
}

/**
 * Build calldata for initializing the WRMB/USDC pool.
 *
 * Price ratio: 1 USDC = 6 WRMB
 *   -> raw price = 6 * 10^(18-6) = 6 * 10^12
 *   -> sqrtPriceX96 = floor(sqrt(6e12) * 2^96) = 194068512568902838027672377364578304
 *
 * Returns { calldata, value } ready to send to Position Manager.
 */
export function buildInitializePoolParams() {
  const poolKey = getWrmbUsdcPoolKey()
  const sqrtPriceX96 = '194068512568902838027672377364578304'
  return V4PositionManager.createCallParameters(poolKey, sqrtPriceX96)
}
