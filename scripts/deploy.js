const hre = require("hardhat");

async function main() {
  const todo = await hre.ethers.deployContract("TodoList");
  await todo.waitForDeployment();
  console.log("TodoList deployed tại:", await todo.getAddress());
}

main().catch((e) => { console.error(e); process.exitCode = 1; });