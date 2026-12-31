
import {
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { Contract } from "ethers";
import {
  TODO_CONTRACT_ADDRESS,
  ABI,
} from "../config";

export function useTodo({ account, signer, isConnected, isCorrectNetwork }) {
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const sendingRef = useRef(false);

  // Chuyển lỗi thành thông báo dễ hiểu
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
      "Lỗi không xác định"
    );
  };

  // Khởi tạo Contract từ signer của useWallet
  const contract = signer
    ? new Contract(TODO_CONTRACT_ADDRESS, ABI, signer)
    : null;

  // Lấy danh sách công việc
  const loadTasks = useCallback(async (c) => {
    if (!c) return;

    try {
      const raw = await c.getMyTasks();

      const list = raw
        .map((t) => ({
          id: Number(t.id),
          content: t.content,
          description: t.description,
          category: t.category,
          priority: Number(t.priority),
          status: Number(t.status),
          completed: Number(t.status) === 2,
          deadline: Number(t.deadline),
          createdAt: Number(t.createdAt),
          updatedAt: Number(t.updatedAt),
          owner: t.owner,
          assignee: t.assignee,
          deleted: t.deleted,
        }))
        .filter((t) => !t.deleted);

      setTasks(list);
    } catch (err) {
      console.error("Load tasks error:", err);
      setStatus("Không thể tải danh sách công việc: " + getErrorMessage(err));
    }
  }, []);

  // Tự tải lại khi ví hoặc mạng thay đổi
  useEffect(() => {
    if (!isConnected || !isCorrectNetwork || !signer || !account) {
      setTasks([]);
      return;
    }

    const c = new Contract(TODO_CONTRACT_ADDRESS, ABI, signer);

    loadTasks(c);
  }, [
    account,
    signer,
    isConnected,
    isCorrectNetwork,
    loadTasks,
  ]);

  // Hàm chung để gửi giao dịch
  const run = useCallback(
    async (fn, msg) => {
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
        const c = new Contract(
          TODO_CONTRACT_ADDRESS,
          ABI,
          signer
        );

        setStatus(msg + " (hãy xác nhận trong MetaMask)");

        const tx = await fn(c);

        setStatus("Đang chờ giao dịch vào block...");

        await tx.wait(1);

        await loadTasks(c);

        setStatus("");

        return true;
      } catch (err) {
        console.error(err);

        const detail = getErrorMessage(err);

        const nonceMismatch =
          /nonce\s+(too\s+high|too\s+low)|nonce.*mismatch|expected nonce/i.test(
            detail
          );

        setStatus(
          nonceMismatch
            ? "Nonce của MetaMask bị lệch. Hãy kiểm tra lại tài khoản và mạng Hardhat Local."
            : "Thất bại: " + detail
        );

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
      loadTasks,
    ]
  );

  // Thêm công việc
  const addTask = useCallback(
    (content) =>
      run(
        (c) => c.createTask(content),
        "Đang thêm công việc"
      ),
    [run]
  );

  // Sửa công việc
  const updateTask = useCallback(
    (id, content) =>
      run(
        (c) => c.updateTask(id, content),
        "Đang sửa công việc"
      ),
    [run]
  );

  // Hoàn thành công việc
  const toggleTask = useCallback(
    (id) =>
      run(
        (c) => c.toggleTask(id),
        "Đang cập nhật công việc"
      ),
    [run]
  );

  // Xóa công việc
  const deleteTask = useCallback(
    (id) =>
      run(
        (c) => c.deleteTask(id),
        "Đang xóa công việc"
      ),
    [run]
  );

  const refreshTasks = useCallback(async () => {
    if (
      !signer ||
      !isConnected ||
      !isCorrectNetwork ||
      !account
    ) {
      setTasks([]);
      return;
    }

    const c = new Contract(
      TODO_CONTRACT_ADDRESS,
      ABI,
      signer
    );

    await loadTasks(c);
  }, [
    signer,
    isConnected,
    isCorrectNetwork,
    account,
    loadTasks,
  ]);

  return {
    tasks,
    status,
    busy,
    loadTasks: refreshTasks,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    refreshTasks,
  };
}
