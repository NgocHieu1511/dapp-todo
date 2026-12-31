
import {
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { Contract, ZeroAddress } from "ethers";

import {
  WORKSPACE_TASK_CONTRACT_ADDRESS,
} from "../config";

import WorkspaceTaskManagerArtifact from "../abi/WorkspaceTaskManager.json";

// Các trạng thái công việc phải khớp với enum Status trong Solidity
export const TASK_STATUS = {
  TODO: 0,
  IN_PROGRESS: 1,
  COMPLETED: 2,
};

// Mức độ ưu tiên
export const TASK_PRIORITY = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
};

export function useWorkspaceTask({
  account,
  signer,
  isConnected,
  isCorrectNetwork,
}) {
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const sendingRef = useRef(false);

  // 1. Khởi tạo WorkspaceTaskManager Contract
  const getContract = useCallback(() => {
    if (!signer) return null;

    if (!WORKSPACE_TASK_CONTRACT_ADDRESS) {
      throw new Error(
        "Chưa cấu hình địa chỉ WorkspaceTaskManager trong file .env."
      );
    }

    return new Contract(
      WORKSPACE_TASK_CONTRACT_ADDRESS,
      WorkspaceTaskManagerArtifact.abi,
      signer
    );
  }, [signer]);

  // 2. Chuyển lỗi thành thông báo dễ hiểu
  const getErrorMessage = (err) => {
    if (err?.code === "ACTION_REJECTED") {
      return "Bạn đã từ chối giao dịch.";
    }

    return (
      err?.info?.error?.message ||
      err?.error?.message ||
      err?.reason ||
      err?.shortMessage ||
      err?.message ||
      "Lỗi không xác định."
    );
  };

  // 3. Chuẩn hóa dữ liệu Task từ Smart Contract
  const formatTask = (task) => {
    return {
      id: Number(task.id),
      workspaceId: Number(task.workspaceId),

      content: task.content,
      description: task.description,
      category: task.category,

      priority: Number(task.priority),
      status: Number(task.status),

      deadline: Number(task.deadline),
      createdAt: Number(task.createdAt),
      updatedAt: Number(task.updatedAt),

      creator: task.creator,
      assignee: task.assignee,

      deleted: task.deleted,
    };
  };

  // 4. Chuẩn hóa deadline
  // Nhận timestamp (giây), chuỗi ngày hoặc giá trị rỗng
  const normalizeDeadline = (deadline) => {
    if (
      deadline === undefined ||
      deadline === null ||
      deadline === ""
    ) {
      return 0;
    }

    if (typeof deadline === "number") {
      return Math.floor(deadline);
    }

    if (typeof deadline === "string") {
      // Nếu là chuỗi số thì hiểu là Unix timestamp
      if (/^\d+$/.test(deadline)) {
        return Number(deadline);
      }

      const timestamp = Math.floor(
        new Date(deadline).getTime() / 1000
      );

      if (!Number.isFinite(timestamp)) {
        throw new Error("Deadline không hợp lệ.");
      }

      return timestamp;
    }

    throw new Error("Deadline không hợp lệ.");
  };

  // 5. Lấy danh sách Task của một Workspace
  const loadTasks = useCallback(
    async (workspaceId) => {
      const contract = getContract();

      if (
        !contract ||
        !account ||
        !isCorrectNetwork ||
        workspaceId === undefined || workspaceId === null
      ) {
        setTasks([]);
        return [];
      }

      try {
        const result = await contract.getWorkspaceTasks(
          workspaceId
        );

        const list = result.map(formatTask);

        setTasks(list);

        return list;
      } catch (err) {
        console.error("Load workspace tasks error:", err);

        setStatus(
          "Không thể tải công việc: " + getErrorMessage(err)
        );

        return [];
      }
    },
    [getContract, account, isCorrectNetwork]
  );

  // 6. Lấy thông tin một Task
  const getTask = useCallback(
    async (workspaceId, taskId) => {
      const contract = getContract();

      if (!contract) return null;

      try {
        const task = await contract.getTask(
          workspaceId,
          taskId
        );

        return formatTask(task);
      } catch (err) {
        console.error("Get workspace task error:", err);

        setStatus(getErrorMessage(err));

        return null;
      }
    },
    [getContract]
  );

  // 7. Đếm số Task trong Workspace
  const getTaskCount = useCallback(
    async (workspaceId) => {
      const contract = getContract();

      if (!contract) return 0;

      try {
        const count = await contract.getTaskCount(
          workspaceId
        );

        return Number(count);
      } catch (err) {
        console.error("Get task count error:", err);
        return 0;
      }
    },
    [getContract]
  );

  // 8. Hàm chung xử lý giao dịch ghi dữ liệu
  const run = useCallback(
    async (action, message, workspaceId) => {
      if (
        !signer ||
        !isConnected ||
        !isCorrectNetwork ||
        sendingRef.current
      ) {
        return false;
      }

      sendingRef.current = true;
      setBusy(true);

      try {
        const contract = getContract();

        setStatus(
          message + " (hãy xác nhận giao dịch trong MetaMask)"
        );

        const tx = await action(contract);

        setStatus("Đang chờ giao dịch vào block...");

        await tx.wait(1);

        if (workspaceId !== undefined && workspaceId !== null) {
          await loadTasks(workspaceId);
        }

        setStatus("");

        return true;
      } catch (err) {
        console.error("Workspace task transaction error:", err);

        setStatus("Thất bại: " + getErrorMessage(err));

        return false;
      } finally {
        sendingRef.current = false;
        setBusy(false);
      }
    },
    [
      signer,
      isConnected,
      isCorrectNetwork,
      getContract,
      loadTasks,
    ]
  );

  // 9. Tạo Task trong Workspace
  const createTask = useCallback(
    (
      workspaceId,
      {
        content,
        description = "",
        category = "",
        priority = TASK_PRIORITY.MEDIUM,
        deadline = 0,
        assignee,
      }
    ) => {
      const value = content?.trim();

      if (!value) {
        setStatus("Tên công việc không được để trống.");
        return Promise.resolve(false);
      }

      if (Array.from(value).length > 280) {
        setStatus("Tên công việc không được vượt quá 280 ký tự.");
        return Promise.resolve(false);
      }

      if (
        ![
          TASK_PRIORITY.LOW,
          TASK_PRIORITY.MEDIUM,
          TASK_PRIORITY.HIGH,
        ].includes(Number(priority))
      ) {
        setStatus("Mức độ ưu tiên không hợp lệ.");
        return Promise.resolve(false);
      }

      let deadlineValue;

      try {
        deadlineValue = normalizeDeadline(deadline);
      } catch (err) {
        setStatus(err.message);
        return Promise.resolve(false);
      }

      const assignedAddress = assignee || ZeroAddress;

      return run(
        (contract) =>
          contract.createTask(
            workspaceId,
            value,
            description,
            category,
            priority,
            deadlineValue,
            assignedAddress
          ),
        "Đang tạo công việc",
        workspaceId
      );
    },
    [run]
  );

  // 10. Cập nhật thông tin Task
  const updateTask = useCallback(
    (
      workspaceId,
      taskId,
      {
        content,
        description = "",
        category = "",
        priority = TASK_PRIORITY.MEDIUM,
        deadline = 0,
      }
    ) => {
      const value = content?.trim();

      if (!value) {
        setStatus("Tên công việc không được để trống.");
        return Promise.resolve(false);
      }

      if (Array.from(value).length > 280) {
        setStatus("Tên công việc không được vượt quá 280 ký tự.");
        return Promise.resolve(false);
      }

      if (
        ![
          TASK_PRIORITY.LOW,
          TASK_PRIORITY.MEDIUM,
          TASK_PRIORITY.HIGH,
        ].includes(Number(priority))
      ) {
        setStatus("Mức độ ưu tiên không hợp lệ.");
        return Promise.resolve(false);
      }

      let deadlineValue;

      try {
        deadlineValue = normalizeDeadline(deadline);
      } catch (err) {
        setStatus(err.message);
        return Promise.resolve(false);
      }

      return run(
        (contract) =>
          contract.updateTask(
            workspaceId,
            taskId,
            value,
            description,
            category,
            priority,
            deadlineValue
          ),
        "Đang cập nhật công việc",
        workspaceId
      );
    },
    [run]
  );

  // 11. Giao Task cho thành viên
  const assignTask = useCallback(
    (workspaceId, taskId, assignee) => {
      if (!assignee) {
        setStatus("Vui lòng nhập địa chỉ ví thành viên.");
        return Promise.resolve(false);
      }

      return run(
        (contract) =>
          contract.assignTask(
            workspaceId,
            taskId,
            assignee
          ),
        "Đang giao công việc",
        workspaceId
      );
    },
    [run]
  );

  // 12. Cập nhật trạng thái Task
  const updateTaskStatus = useCallback(
    (workspaceId, taskId, newStatus) => {
      if (
        ![
          TASK_STATUS.TODO,
          TASK_STATUS.IN_PROGRESS,
          TASK_STATUS.COMPLETED,
        ].includes(Number(newStatus))
      ) {
        setStatus("Trạng thái công việc không hợp lệ.");
        return Promise.resolve(false);
      }

      return run(
        (contract) =>
          contract.updateTaskStatus(
            workspaceId,
            taskId,
            newStatus
          ),
        "Đang cập nhật trạng thái công việc",
        workspaceId
      );
    },
    [run]
  );

  // 13. Xóa Task
  const deleteTask = useCallback(
    (workspaceId, taskId) =>
      run(
        (contract) =>
          contract.deleteTask(workspaceId, taskId),
        "Đang xóa công việc",
        workspaceId
      ),
    [run]
  );

  // 14. Tự động xóa danh sách Task khi ví hoặc mạng thay đổi
  useEffect(() => {
    setTasks([]);
    setStatus("");
  }, [account, isCorrectNetwork]);

  return {
    tasks,
    status,
    busy,

    loadTasks,
    getTask,
    getTaskCount,

    createTask,
    updateTask,
    assignTask,
    updateTaskStatus,
    deleteTask,
  };
}
