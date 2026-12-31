
const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();

    console.log("Deploying WorkspaceManager...");
    console.log("Deployer:", deployer.address);

    const WorkspaceManager =
        await hre.ethers.getContractFactory(
            "WorkspaceManager"
        );

    const manager = await WorkspaceManager.deploy();

    await manager.waitForDeployment();

    const address = await manager.getAddress();

    console.log("--------------------------------");
    console.log("WorkspaceManager deployed!");
    console.log("Contract Address:", address);
    console.log("Network:", hre.network.name);
    console.log("--------------------------------");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
