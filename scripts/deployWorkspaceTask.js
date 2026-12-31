
require("dotenv").config();

const { ethers } = require("hardhat");

async function main() {
  // Địa chỉ WorkspaceManager đã deploy
  const workspaceManagerAddress =
    process.env.WORKSPACE_CONTRACT_ADDRESS;

  if (!workspaceManagerAddress) {
    throw new Error(
      "Chưa cấu hình WORKSPACE_CONTRACT_ADDRESS trong .env"
    );
  }

  if (!ethers.isAddress(workspaceManagerAddress)) {
    throw new Error(
      "WORKSPACE_CONTRACT_ADDRESS không phải địa chỉ Ethereum hợp lệ"
    );
  }

  // Deploy WorkspaceTaskManager
  const WorkspaceTaskManager =
    await ethers.getContractFactory("WorkspaceTaskManager");

  const workspaceTaskManager =
    await WorkspaceTaskManager.deploy(workspaceManagerAddress);

  await workspaceTaskManager.waitForDeployment();

  const address =
    await workspaceTaskManager.getAddress();

  console.log(
    "WorkspaceTaskManager deployed at:",
    address
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
