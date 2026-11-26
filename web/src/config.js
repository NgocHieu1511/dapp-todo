export const CONTRACT_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

// Đổi giữa "local" và "sepolia"
const ACTIVE = "local";

const NETWORKS = {
  local: {
    chainId: "0x7a69", // 31337
    chainName: "Hardhat Local",
    rpcUrls: ["http://127.0.0.1:8545"],
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  },
  sepolia: {
    chainId: "0xaa36a7", // 11155111
    chainName: "Sepolia",
    rpcUrls: ["https://rpc.sepolia.org"],
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    blockExplorerUrls: ["https://sepolia.etherscan.io"],
  },
};

export const NETWORK = NETWORKS[ACTIVE];

export const ABI = [
  "function createTask(string _content)",
  "function toggleTask(uint256 _id)",
  "function deleteTask(uint256 _id)",
  "function getMyTasks() view returns (tuple(uint256 id, string content, bool completed, bool deleted, uint256 createdAt)[])",
];