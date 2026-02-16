
import { sepolia } from 'wagmi/chains'

//chain
export const CHAIN_ID = sepolia.id

//token addresses (sepolia)
export const WRMB_ADDRESS = '0x6c8BDA2908Adb5d608Ad8eb8D98BbA12E8B1D2cd' as const
export const USDC_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as const
export const WETH_ADDRESS = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14' as const
export const ETH_ADDRESS = '0x0000000000000000000000000000000000000000' as const

//uniswap contract address (sepolia)
export const POSITION_MANAGER_ADDRESS = '0x429ba70129df741B2Ca2a85BC3A2a3328e5c09b4' as const
export const UNIVERSAL_ROUTER_ADDRESS = '0x3A9D48AB9751398BbFa63ad67599Bb04e4BdF98b' as const
export const PERMIT2_ADDRESS = '0x000000000022D473030F116dDEE9F6B43aC78BA3' as const
export const QUOTER_ADDRESS = '0x61b3f2011a92d183c7dbadbda940a7555ccf9227' as const


//pool parameters - WRMB/USDC 1% Fee
export const FEE = 10000
export const TICK_SPACING = 200
export const HOOKS = '0x0000000000000000000000000000000000000000' as const


//pool parameters - WRMB/USDC 0.3% Fee
export const FEE_HOP_2 = 3000
export const TICK_SPACING_HOP_2 = 60