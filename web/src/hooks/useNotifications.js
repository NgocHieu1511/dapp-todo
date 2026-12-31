import { useState, useCallback, useEffect, useRef } from "react";
import { Contract } from "ethers";

import {
  WORKSPACE_TASK_CONTRACT_ADDRESS,
} from "../config";

import WorkspaceTaskManagerArtifact from "../abi/WorkspaceTaskManager.json";

const ACTION = {
  TASK_ASSIGNED: 10,
  TASK_STATUS_CHANGED: 11,
};

const TASK_STATUS_LABELS = {
  0: "Todo",
  1: "In Progress",
  2: "Completed",
};

const REMINDER_BEFORE_DEADLINE = 24 * 60 * 60;
const BLOCK_RANGE = 5000;

const ACTIVITY_FROM_BLOCK = Math.max(
  0,
  Number(import.meta.env.VITE_ACTIVITY_FROM_BLOCK || 12399510)
);

const getStorageKey = (account) =>
  `dappTodo_notifications_${account?.toLowerCase()}`;

const getCursorKey = (account, workspaceId) =>
  `dappTodo_notification_cursor_${account?.toLowerCase()}_${workspaceId}`;

const shortenAddress = (address) => {
  if (!address) return "Unknown";

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

const getAssignedAddress = (value) => {
  try {
    return `0x${BigInt(value).toString(16).padStart(40, "0").slice(-40)}`;
  } catch {
    return "";
  }
};

export function useNotifications({
  provider,
  account,
  workspaceId,
  tasks = [],
  isConnected,
  isCorrectNetwork,
}) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const scanningRef = useRef(false);

  const accountKey = account?.toLowerCase();

  // Lưu thông báo vào localStorage
  const saveNotifications = useCallback(
    (list) => {
      if (!accountKey) return;

      localStorage.setItem(
        getStorageKey(accountKey),
        JSON.stringify(list)
      );

      setNotifications(list);
    },
    [accountKey]
  );

  // Thêm thông báo nhưng không tạo bản ghi trùng
  const addNotification = useCallback(
    (notification) => {
      if (!accountKey) return;

      setNotifications((previous) => {
        if (previous.some((item) => item.id === notification.id)) {
          return previous;
        }

        const updated = [notification, ...previous].slice(0, 200);

        localStorage.setItem(
          getStorageKey(accountKey),
          JSON.stringify(updated)
        );

        return updated;
      });
    },
    [accountKey]
  );

  // Tải thông báo đã lưu của ví hiện tại
  useEffect(() => {
    if (!accountKey) {
      setNotifications([]);
      return;
    }

    try {
      const saved = localStorage.getItem(
        getStorageKey(accountKey)
      );

      setNotifications(saved ? JSON.parse(saved) : []);
    } catch (error) {
      console.error("Load notifications error:", error);
      setNotifications([]);
    }
  }, [accountKey]);

  // Đọc Event từ WorkspaceTaskManager
  const loadEventNotifications = useCallback(async () => {
    if (
      !provider ||
      !account ||
      !workspaceId ||
      !isConnected ||
      !isCorrectNetwork ||
      !WORKSPACE_TASK_CONTRACT_ADDRESS ||
      scanningRef.current
    ) {
      return;
    }

    scanningRef.current = true;
    setLoading(true);

    try {
      const contract = new Contract(
        WORKSPACE_TASK_CONTRACT_ADDRESS,
        WorkspaceTaskManagerArtifact.abi,
        provider
      );

      const cursorKey = getCursorKey(accountKey, workspaceId);

      const savedCursor = Number(
        localStorage.getItem(cursorKey) || ACTIVITY_FROM_BLOCK
      );

      const latestBlock = await provider.getBlockNumber();

      if (savedCursor > latestBlock) {
        localStorage.setItem(cursorKey, String(latestBlock));
        return;
      }

      const filter = contract.filters.ActivityRecorded(workspaceId);
      const events = [];

      for (
        let start = savedCursor;
        start <= latestBlock;
        start += BLOCK_RANGE
      ) {
        const end = Math.min(
          start + BLOCK_RANGE - 1,
          latestBlock
        );

        const logs = await contract.queryFilter(
          filter,
          start,
          end
        );

        events.push(...logs);
      }

      const currentAccount = account.toLowerCase();

      for (const event of events) {
        const args = event.args;

        const action = Number(args.action);
        const actor = args.actor?.toLowerCase();
        const subject = args.subject?.toLowerCase();
        const taskId = Number(args.targetId);

        const notificationId =
          `${event.transactionHash}_${event.index}`;

        // 1. Thành viên được giao công việc
        if (action === ACTION.TASK_ASSIGNED) {
          const newAssignee = getAssignedAddress(
            args.newValue
          ).toLowerCase();

          if (
            newAssignee === currentAccount &&
            actor !== currentAccount
          ) {
            addNotification({
              id: notificationId,
              type: "assigned",
              title: "Bạn được giao công việc mới",
              message: `Bạn vừa được giao Task #${taskId}.`,
              workspaceId: Number(args.workspaceId),
              taskId,
              actor: args.actor,
              timestamp: Date.now(),
              read: false,
            });
          }
        }

        // 2. Trạng thái công việc thay đổi
        if (
          action === ACTION.TASK_STATUS_CHANGED &&
          subject === currentAccount &&
          actor !== currentAccount
        ) {
          const oldStatus = Number(args.oldValue);
          const newStatus = Number(args.newValue);

          addNotification({
            id: notificationId,
            type: "status",
            title: "Trạng thái công việc thay đổi",
            message:
              `Task #${taskId} đã chuyển từ ` +
              `${TASK_STATUS_LABELS[oldStatus] || "Unknown"} ` +
              `sang ${TASK_STATUS_LABELS[newStatus] || "Unknown"}.`,
            workspaceId: Number(args.workspaceId),
            taskId,
            actor: args.actor,
            timestamp: Date.now(),
            read: false,
          });
        }
      }

      // Lưu block đã quét để lần sau chỉ đọc Event mới
      localStorage.setItem(
        cursorKey,
        String(latestBlock + 1)
      );
    } catch (error) {
      console.error("Load event notifications error:", error);
    } finally {
      scanningRef.current = false;
      setLoading(false);
    }
  }, [
    provider,
    account,
    accountKey,
    workspaceId,
    isConnected,
    isCorrectNetwork,
    addNotification,
  ]);

  useEffect(() => {
    loadEventNotifications();
  }, [loadEventNotifications]);

  // 3. Kiểm tra Deadline
  useEffect(() => {
    if (
      !accountKey ||
      !workspaceId ||
      !isConnected ||
      !isCorrectNetwork ||
      !Array.isArray(tasks)
    ) {
      return;
    }

    const now = Math.floor(Date.now() / 1000);

    const saved = (() => {
      try {
        return JSON.parse(
          localStorage.getItem(getStorageKey(accountKey)) || "[]"
        );
      } catch {
        return [];
      }
    })();

    const newNotifications = [];

    tasks.forEach((task) => {
      const deadline = Number(task.deadline);
      const assignee = task.assignee?.toLowerCase();

      if (
        !deadline ||
        task.deleted ||
        Number(task.status) === 2 ||
        assignee !== accountKey
      ) {
        return;
      }

      const remaining = deadline - now;

      let type = "";
      let title = "";
      let message = "";

      if (
        remaining > 0 &&
        remaining <= REMINDER_BEFORE_DEADLINE
      ) {
        type = "deadline";
        title = "Công việc sắp đến hạn";
        message = `Task #${task.id} còn ${Math.max(
          1,
          Math.ceil(remaining / 3600)
        )} giờ trước Deadline.`;
      } else if (remaining <= 0) {
        type = "overdue";
        title = "Công việc đã quá hạn";
        message = `Task #${task.id} đã quá Deadline.`;
      }

      if (!type) return;

      // Deadline thay đổi sẽ tạo một mốc nhắc mới
      const notificationId =
        `deadline_${workspaceId}_${task.id}_${deadline}_${type}`;

      const alreadyExists = saved.some(
        (item) => item.id === notificationId
      );

      if (alreadyExists) return;

      newNotifications.push({
        id: notificationId,
        type,
        title,
        message,
        workspaceId: Number(workspaceId),
        taskId: Number(task.id),
        actor: "",
        timestamp: Date.now(),
        read: false,
      });
    });

    if (newNotifications.length > 0) {
      saveNotifications([
        ...newNotifications,
        ...saved,
      ].slice(0, 200));
    }
  }, [
    accountKey,
    workspaceId,
    tasks,
    isConnected,
    isCorrectNetwork,
    saveNotifications,
  ]);

  // Đánh dấu một thông báo đã đọc
  const markAsRead = useCallback(
    (notificationId) => {
      const updated = notifications.map((item) =>
        item.id === notificationId
          ? { ...item, read: true }
          : item
      );

      saveNotifications(updated);
    },
    [notifications, saveNotifications]
  );

  // Đánh dấu tất cả đã đọc
  const markAllAsRead = useCallback(() => {
    saveNotifications(
      notifications.map((item) => ({
        ...item,
        read: true,
      }))
    );
  }, [notifications, saveNotifications]);

  // Xóa một thông báo
  const deleteNotification = useCallback(
    (notificationId) => {
      saveNotifications(
        notifications.filter(
          (item) => item.id !== notificationId
        )
      );
    },
    [notifications, saveNotifications]
  );

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  return {
    notifications,
    unreadCount,
    loading,

    loadEventNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };
}