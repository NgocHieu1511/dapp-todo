export const TODO_CONTRACT_ADDRESS =
  import.meta.env.VITE_TODO_CONTRACT_ADDRESS;

export const WORKSPACE_CONTRACT_ADDRESS =
  import.meta.env.VITE_WORKSPACE_CONTRACT_ADDRESS;

export const WORKSPACE_TASK_CONTRACT_ADDRESS =
  import.meta.env.VITE_WORKSPACE_TASK_CONTRACT_ADDRESS;

// Đổi giữa "local" và "sepolia"
// const ACTIVE = "local";
const ACTIVE = "sepolia";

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
    rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    blockExplorerUrls: ["https://sepolia.etherscan.io"],
  },
};

export const NETWORK = NETWORKS[ACTIVE];


export const ABI = [
  "function createTask(string content)",

  "function createTaskAdvanced(string content, string description, string category, uint8 priority, uint256 deadline)",

  "function updateTask(uint256 taskId, string content)",

  "function updateTaskDetails(uint256 taskId, string description, string category, uint8 priority, uint256 deadline)",

  "function toggleTask(uint256 taskId)",

  "function updateTaskStatus(uint256 taskId, uint8 newStatus)",

  "function assignTask(uint256 taskId, address assignee)",

  "function deleteTask(uint256 taskId)",

  "function restoreTask(uint256 taskId)",

  "function getMyTasks() view returns (tuple(uint256 id, string content, string description, string category, uint8 priority, uint8 status, bool completed, uint256 deadline, uint256 createdAt, uint256 updatedAt, address owner, address assignee, bool deleted)[])",

  "function getTask(uint256 taskId) view returns (tuple(uint256 id, string content, string description, string category, uint8 priority, uint8 status, bool completed, uint256 deadline, uint256 createdAt, uint256 updatedAt, address owner, address assignee, bool deleted))",

  "function getTaskCount() view returns (uint256)",

  "event TaskCreated(address indexed owner, uint256 indexed taskId, string content)",

  "event TaskUpdated(address indexed owner, uint256 indexed taskId)",

  "event TaskStatusUpdated(address indexed owner, uint256 indexed taskId, uint8 status)",

  "event TaskAssigned(address indexed owner, uint256 indexed taskId, address indexed assignee)",

  "event TaskDeleted(address indexed owner, uint256 indexed taskId)",

  "event TaskRestored(address indexed owner, uint256 indexed taskId)"
];
