import { Token } from '@uniswap/sdk-core'
import { CHAIN_ID, WRMB_ADDRESS, USDC_ADDRESS, WETH_ADDRESS } from './constants'

// WRMB: 18 decimals
export const WRMB = new Token(CHAIN_ID, WRMB_ADDRESS, 18, 'WRMB', 'Wrapped Renminbi')

// USDC: 6 decimals (Circle official Sepolia)
export const USDC = new Token(CHAIN_ID, USDC_ADDRESS, 6, 'USDC', 'USD Coin')

// WETH: 18 decimals
export const WETH = new Token(CHAIN_ID, WETH_ADDRESS, 18, 'WETH', 'Wrapped Ether')
