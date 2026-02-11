// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {WRMB} from "../src/WRMB.sol";

contract DeployWRMBScript is Script {
    function setUp() public {}

    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployerAddress = vm.addr(deployerPrivateKey);

        console.log("Deploying WRMB with deployer:", deployerAddress);

        vm.startBroadcast(deployerPrivateKey);

        WRMB wrmb = new WRMB();
        console.log("WRMB deployed at:", address(wrmb));

        vm.stopBroadcast();
    }
}
