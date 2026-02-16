import { V4Planner, Actions, Pool } from '@uniswap/v4-sdk'
import { Token } from '@uniswap/sdk-core'
import { encodePacked, encodeAbiParameters, parseAbiParameters } from 'viem'
import { WRMB, USDC, WETH } from './tokens'
import {
  FEE, TICK_SPACING, HOOKS,
  FEE_HOP_2, TICK_SPACING_HOP_2,
  WRMB_ADDRESS, USDC_ADDRESS, WETH_ADDRESS, ETH_ADDRESS
} from './constants'

/**
 * Build V4_SWAP calldata for single-hop: WRMB → USDC
 * Uses SDK V4Planner + Actions constants instead of magic numbers
 */
export function buildSingleHopSwap(amountIn: bigint): { commands: `0x${string}`; inputs: readonly `0x${string}`[] } {
  const poolKey = Pool.getPoolKey(WRMB, USDC, FEE, TICK_SPACING, HOOKS)
  const zeroForOne = WRMB_ADDRESS.toLowerCase() < USDC_ADDRESS.toLowerCase()
  const amountOutMin = BigInt(0)

  // Use SDK Actions constants instead of magic numbers (6, 12, 15)
  const actions = encodePacked(
    ['uint8', 'uint8', 'uint8'],
    [Actions.SWAP_EXACT_IN_SINGLE, Actions.SETTLE_ALL, Actions.TAKE_ALL]
  )

  const exactInputSingleParams = [
    [poolKey.currency0, poolKey.currency1, poolKey.fee, poolKey.tickSpacing, poolKey.hooks],
    zeroForOne,
    amountIn,
    amountOutMin,
    "0x"
  ]

  const params: `0x${string}`[] = [
    encodeAbiParameters(
      parseAbiParameters('((address, address, uint24, int24, address), bool, uint128, uint128, bytes)'),
      [exactInputSingleParams]
    ),
    encodeAbiParameters(parseAbiParameters('address, uint256'), [WRMB_ADDRESS, amountIn]),
    encodeAbiParameters(parseAbiParameters('address, uint256'), [USDC_ADDRESS, amountOutMin])
  ]

  const v4SwapInput = encodeAbiParameters(
    parseAbiParameters('bytes, bytes[]'),
    [actions, params]
  )

  const commands = encodePacked(['uint8'], [0x10]) as `0x${string}` // V4_SWAP
  return { commands, inputs: [v4SwapInput] }
}

/**
 * Build V4_SWAP calldata for multi-hop: WRMB → USDC → target
 * Uses SDK Actions constants
 */
export function buildMultiHopSwap(
  amountIn: bigint,
  targetToken: string,
  recipient: string
): { commands: `0x${string}`; inputs: readonly `0x${string}`[] } {
  const isNativeETH = targetToken === ETH_ADDRESS
  const actualTargetToken = isNativeETH ? WETH_ADDRESS : targetToken
  const amountOutMin = BigInt(0)

  // Use SDK Actions constants instead of magic numbers (7, 12, 15)
  const actions = encodePacked(
    ['uint8', 'uint8', 'uint8'],
    [Actions.SWAP_EXACT_IN, Actions.SETTLE_ALL, Actions.TAKE_ALL]
  )

  const path = [
    { intermediateCurrency: USDC_ADDRESS, fee: FEE, tickSpacing: TICK_SPACING, hooks: HOOKS, hookData: "0x" },
    { intermediateCurrency: actualTargetToken, fee: FEE_HOP_2, tickSpacing: TICK_SPACING_HOP_2, hooks: HOOKS, hookData: "0x" }
  ]

  const exactInputParams = {
    currencyIn: WRMB_ADDRESS,
    path: path,
    amountIn: amountIn,
    amountOutMinimum: amountOutMin
  }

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
  } as const

  const params: `0x${string}`[] = [
    encodeAbiParameters([exactInputParamsSchema], [exactInputParams]),
    encodeAbiParameters(parseAbiParameters('address, uint256'), [WRMB_ADDRESS, amountIn]),
    encodeAbiParameters(parseAbiParameters('address, uint256'), [actualTargetToken, amountOutMin])
  ]

  const v4SwapInput = encodeAbiParameters(
    parseAbiParameters('bytes, bytes[]'),
    [actions, params]
  )

  let commands: `0x${string}`
  let inputs: `0x${string}`[]

  if (isNativeETH) {
    commands = encodePacked(['uint8', 'uint8'], [0x10, 0x0b]) as `0x${string}` // V4_SWAP + UNWRAP_WETH
    const unwrapInput = encodeAbiParameters(
      parseAbiParameters('address, uint256'),
      [recipient as `0x${string}`, amountOutMin]
    )
    inputs = [v4SwapInput, unwrapInput]
  } else {
    commands = encodePacked(['uint8', 'uint8'], [0x10, 0x04]) as `0x${string}` // V4_SWAP + SWEEP
    const sweepInput = encodeAbiParameters(
      parseAbiParameters('address, address, uint256'),
      [actualTargetToken as `0x${string}`, recipient as `0x${string}`, amountOutMin]
    )
    inputs = [v4SwapInput, sweepInput]
  }

  return { commands, inputs }
}
