require("dotenv").config();
require("@nomicfoundation/hardhat-toolbox");

const {
  SEPOLIA_RPC_URL = "https://ethereum-sepolia-rpc.publicnode.com",
  SEPOLIA_PRIVATE_KEY,
  ETHERSCAN_API_KEY = "",
} = process.env;

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },
  networks: {
    sepolia: {
      url: SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
      chainId: 11155111,
      // Để trống khi chưa có khóa: compile và test local vẫn chạy được
      accounts: SEPOLIA_PRIVATE_KEY ? [SEPOLIA_PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY,
  },
};