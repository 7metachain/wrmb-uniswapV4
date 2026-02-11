// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract VerifyState is Script {
    address constant WRMB = 0x6c8BDA2908Adb5d608Ad8eb8D98BbA12E8B1D2cd;
    address constant USDC = 0xDc55ffed0a0cF445091638f7815Df81b3cFD82Ad;

    function run() public view {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(privateKey);

        console.log("=== Verification State ===");
        console.log("User:", deployer);
        console.log("ETH Balance:", deployer.balance);
        console.log("WRMB Balance:", IERC20(WRMB).balanceOf(deployer));
        console.log("USDC Balance:", IERC20(USDC).balanceOf(deployer));
        console.log("==========================");
    }
}
