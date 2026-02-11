// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";

contract CheckBalanceScript is Script {
    function run() public view {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployerAddress = vm.addr(deployerPrivateKey);
        uint256 balance = deployerAddress.balance;
        
        console.log("Deployer Address:", deployerAddress);
        console.log("Balance (Wei):", balance);
        console.log("Balance (Ether):", balance / 1e18);
    }
}
