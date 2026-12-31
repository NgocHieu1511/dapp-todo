
import { useState, useCallback, useEffect } from "react";
import { Contract } from "ethers";

import {
  WORKSPACE_CONTRACT_ADDRESS,
  WORKSPACE_TASK_CONTRACT_ADDRESS,
} from "../config";

import WorkspaceManagerArtifact from "../abi/WorkspaceManager.json";
import WorkspaceTaskManagerArtifact from "../abi/WorkspaceTaskManager.json";

// Số block đọc trong mỗi lần truy vấn
const BLOCK_RANGE = 5000;

// Block bắt đầu đọc lịch sử.
// Có thể cấu hình VITE_ACTIVITY_FROM_BLOCK trong file .env.
const ACTIVITY_FROM_BLOCK = Math.max(
  0,
  Number(import.meta.env.VITE_ACTIVITY_FROM_BLOCK || 12399510)
);

export function useActivityHistory({
  provider,
  workspaceId,
  isConnected,
  isCorrectNetwork,
}) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Đọc toàn bộ event ActivityRecorded trong một khoảng block
  const readEvents = useCallback(
    async (contract, workspaceId, fromBlock, toBlock) => {
      const events = [];
      const filter = contract.filters.ActivityRecorded(workspaceId);
      const ranges = [];

      for (let start = fromBlock; start <= toBlock; start += BLOCK_RANGE) {
        const end = Math.min(
          start + BLOCK_RANGE - 1,
          toBlock
        );
        ranges.push([start, end]);
      }

      for (let index = 0; index < ranges.length; index += 4) {
        const batch = ranges
          .slice(index, index + 4)
          .map(([start, end]) =>
            contract.queryFilter(filter, start, end)
          );

        const batchLogs = await Promise.all(batch);
        batchLogs.forEach((logs) => events.push(...logs));
      }

      return events;
    },
    []
  );

  // Tải lịch sử hoạt động của Workspace
  const loadActivities = useCallback(async () => {
    if (
      !provider ||
      !isConnected ||
      !isCorrectNetwork ||
      workspaceId === undefined ||
      workspaceId === null
    ) {
      setActivities([]);
      setError("");
      return [];
    }

    if (
      !WORKSPACE_CONTRACT_ADDRESS ||
      !WORKSPACE_TASK_CONTRACT_ADDRESS
    ) {
      setError("Chưa cấu hình địa chỉ Smart Contract.");
      setActivities([]);
      return [];
    }

    setLoading(true);
    setError("");

    try {
      // Khởi tạo hai Contract ở chế độ chỉ đọc
      const workspaceContract = new Contract(
        WORKSPACE_CONTRACT_ADDRESS,
        WorkspaceManagerArtifact.abi,
        provider
      );

      const taskContract = new Contract(
        WORKSPACE_TASK_CONTRACT_ADDRESS,
        WorkspaceTaskManagerArtifact.abi,
        provider
      );

      const latestBlock = await provider.getBlockNumber();

      if (ACTIVITY_FROM_BLOCK > latestBlock) {
        setActivities([]);
        return [];
      }

      // Đọc event từ cả hai Smart Contract
      const [workspaceEvents, taskEvents] = await Promise.all([
        readEvents(
          workspaceContract,
          workspaceId,
          ACTIVITY_FROM_BLOCK,
          latestBlock
        ),

        readEvents(
          taskContract,
          workspaceId,
          ACTIVITY_FROM_BLOCK,
          latestBlock
        ),
      ]);

      // Gộp hai danh sách event
      const allEvents = [
        ...workspaceEvents,
        ...taskEvents,
      ];

      // Lấy timestamp của các block, tránh gọi trùng block
      const blockNumbers = [
        ...new Set(allEvents.map((event) => event.blockNumber)),
      ];

      const blockTimestamps = new Map();

      await Promise.all(
        blockNumbers.map(async (blockNumber) => {
          const block = await provider.getBlock(blockNumber);

          blockTimestamps.set(
            blockNumber,
            block ? Number(block.timestamp) : 0
          );
        })
      );

      // Chuẩn hóa dữ liệu event
      const formattedActivities = allEvents.map((event) => {
        const args = event.args;

        return {
          workspaceId: Number(args.workspaceId),
          actor: args.actor,
          action: Number(args.action),
          targetType: Number(args.targetType),
          targetId: Number(args.targetId),
          subject: args.subject,
          oldValue: args.oldValue.toString(),
          newValue: args.newValue.toString(),
          details: args.details,

          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash,
          logIndex: event.index,

          timestamp:
            blockTimestamps.get(event.blockNumber) || 0,
        };
      });

      // Hoạt động mới nhất đứng đầu
      formattedActivities.sort((a, b) => {
        if (b.blockNumber !== a.blockNumber) {
          return b.blockNumber - a.blockNumber;
        }

        return b.logIndex - a.logIndex;
      });

      setActivities(formattedActivities);

      return formattedActivities;
    } catch (err) {
      console.error("Load Activity History error:", err);

      setError(
        err?.shortMessage ||
        err?.reason ||
        err?.message ||
        "Không thể tải lịch sử hoạt động."
      );

      setActivities([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [
    provider,
    workspaceId,
    isConnected,
    isCorrectNetwork,
    readEvents,
  ]);

  // Tự động tải khi Workspace hoặc kết nối ví thay đổi
  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  // Xóa lịch sử cũ khi đổi Workspace hoặc mạng
  useEffect(() => {
    if (!isConnected || !isCorrectNetwork) {
      setActivities([]);
      setError("");
    }
  }, [isConnected, isCorrectNetwork]);

  return {
    activities,
    loading,
    error,
    loadActivities,
  };
}
