// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";
import {Currency, CurrencyLibrary} from "v4-core/types/Currency.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {IPositionManager} from "v4-periphery/interfaces/IPositionManager.sol";
import {LiquidityAmounts} from "v4-periphery/libraries/LiquidityAmounts.sol";
import {Actions} from "v4-periphery/libraries/Actions.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {IERC20} from "openzeppelin-contracts/token/ERC20/IERC20.sol";

import {WRMB} from "../src/WRMB.sol";
import {MockUSDC} from "../src/MockUSDC.sol";

contract AddLiquidityScript is Script {
    using CurrencyLibrary for Currency;

    address constant POOL_MANAGER = 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543;
    address constant POSITION_MANAGER = 0x429ba70129df741B2Ca2a85BC3A2a3328e5c09b4;
    
    struct MintParams {
        PoolKey key;
        int24 tickLower;
        int24 tickUpper;
        uint256 amount0Desired;
        uint256 amount1Desired;
    }

    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployerAddress = vm.addr(deployerPrivateKey);
        address wrmbAddress = vm.envAddress("WRMB_ADDRESS");
        address usdcAddress = vm.envAddress("USDC_ADDRESS");

        vm.startBroadcast(deployerPrivateKey);

        // Mint tokens
        WRMB(wrmbAddress).mint(deployerAddress, 1000 ether);
        MockUSDC(usdcAddress).mint(deployerAddress, 1000 ether);

        // Sort
        address token0 = wrmbAddress < usdcAddress ? wrmbAddress : usdcAddress;
        address token1 = wrmbAddress < usdcAddress ? usdcAddress : wrmbAddress;

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(token0),
            currency1: Currency.wrap(token1),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });
        
        // Approve Permit2
        address PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;
        IERC20(token0).approve(PERMIT2, type(uint256).max);
        IERC20(token1).approve(PERMIT2, type(uint256).max);
        
        (bool success0, ) = PERMIT2.call(abi.encodeWithSignature("approve(address,address,uint160,uint48)", token0, POSITION_MANAGER, type(uint160).max, uint48(block.timestamp + 1000)));
        require(success0, "Permit2 approve 0 failed");
        (bool success1, ) = PERMIT2.call(abi.encodeWithSignature("approve(address,address,uint160,uint48)", token1, POSITION_MANAGER, type(uint160).max, uint48(block.timestamp + 1000)));
        require(success1, "Permit2 approve 1 failed");

        MintParams memory mParams = MintParams({
            key: key,
            tickLower: -600,
            tickUpper: 600,
            amount0Desired: 100 ether,
            amount1Desired: 100 ether
        });

        _mintLiquidity(mParams, deployerAddress);

        vm.stopBroadcast();
    }

    function _mintLiquidity(MintParams memory params, address recipient) internal {
        uint160 sqrtPriceX96 = 79228162514264337593543950336; // 1:1
        uint160 sqrtPriceAX96 = TickMath.getSqrtPriceAtTick(params.tickLower);
        uint160 sqrtPriceBX96 = TickMath.getSqrtPriceAtTick(params.tickUpper);
        
        uint128 liquidity = LiquidityAmounts.getLiquidityForAmounts(
            sqrtPriceX96,
            sqrtPriceAX96,
            sqrtPriceBX96,
            params.amount0Desired,
            params.amount1Desired
        );

        console.log("Liquidity:", liquidity);

        bytes[] memory callParams = new bytes[](2);
        callParams[0] = abi.encode(
            params.key,
            params.tickLower,
            params.tickUpper,
            liquidity,
            uint128(params.amount0Desired * 2), 
            uint128(params.amount1Desired * 2),
            recipient,
            new bytes(0)
        );
        callParams[1] = abi.encode(params.key.currency0, params.key.currency1);
        
        bytes memory actions = abi.encodePacked(uint8(Actions.MINT_POSITION), uint8(Actions.SETTLE_PAIR));
        
        IPositionManager(POSITION_MANAGER).modifyLiquidities(
            abi.encode(actions, callParams),
            block.timestamp + 1000
        );
        
        console.log("Liquidity Added");
    }
}
