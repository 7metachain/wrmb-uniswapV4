// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";
import {Currency, CurrencyLibrary} from "v4-core/types/Currency.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";

contract InitializePoolScript is Script {
    using CurrencyLibrary for Currency;

    address constant POOL_MANAGER = 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543;
    
    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address wrmbAddress = vm.envAddress("WRMB_ADDRESS");
        address usdcAddress = vm.envAddress("USDC_ADDRESS");

        vm.startBroadcast(deployerPrivateKey);

        // Sort tokens
        address token0 = wrmbAddress < usdcAddress ? wrmbAddress : usdcAddress;
        address token1 = wrmbAddress < usdcAddress ? usdcAddress : wrmbAddress;

        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(token0),
            currency1: Currency.wrap(token1),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(0))
        });

        IPoolManager manager = IPoolManager(POOL_MANAGER);
        
        // 1:1 price roughly (sqrtPriceX96 = 2^96)
        uint160 sqrtPriceX96 = 79228162514264337593543950336; 

        manager.initialize(key, sqrtPriceX96);
        
        console.log("Pool initialized for key:");
        console.log("Token0:", token0);
        console.log("Token1:", token1);

        vm.stopBroadcast();
    }
}
