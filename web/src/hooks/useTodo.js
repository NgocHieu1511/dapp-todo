import { useState, useCallback, useEffect, useRef } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, NETWORK, ABI } from "../config";

export function useTodo() {
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const sendingRef = useRef(false);
  const getErrorMessage = (err) => {
    if (err?.code === "ACTION_REJECTED") return "Bạn đã từ chối giao dịch.";
    return (
      err?.info?.error?.message ||
      err?.error?.message ||
      err?.reason ||
      err?.shortMessage ||
      err?.message ||
      "Lỗi không xác định"
    );
  };

  const loadTasks = useCallback(async (c) => {
    const raw = await c.getMyTasks();
    // Chuyển kết quả của ethers (Result, BigInt) sang object JS thường
    const list = raw
      .map((t) => ({
        id: Number(t.id),
        content: t.content,
        completed: t.completed,
        deleted: t.deleted,
      }))
      .filter((t) => !t.deleted);
    setTasks(list);
  }, []);

  const switchNetwork = async () => {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: NETWORK.chainId }],
      });
    } catch (err) {
      // 4902 = mạng chưa có trong MetaMask -> thêm mới
      if (err.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [NETWORK],
        });
      } else {
        throw err;
      }
    }
  };

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setStatus("Hãy cài MetaMask trước.");
      return;
    }
    try {
      setStatus("Đang kết nối...");
      await window.ethereum.request({ method: "eth_requestAccounts" });
      await switchNetwork();

      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const c = new Contract(CONTRACT_ADDRESS, ABI, signer);

      setAccount(await signer.getAddress());
      setContract(c);
      await loadTasks(c);
      setStatus("");
    } catch (err) {
      setStatus("Lỗi kết nối: " + (err.shortMessage || err.message));
      
    }
  }, [loadTasks]);

  // Hàm chung để gửi giao dịch ghi dữ liệu
  const run = useCallback(
    async (fn, msg) => {
      if (!contract || sendingRef.current) return false;
      sendingRef.current = true;
      setBusy(true);
      try {
        setStatus(msg + " (hãy xác nhận trong MetaMask)");
        // Không ép hoặc chặn nonce thủ công; để MetaMask quản lý nonce cho ví.
        const tx = await fn(contract);
        setStatus("Đang chờ giao dịch vào block...");
        await tx.wait(1);
        await loadTasks(contract);
        setStatus("");
        return true;
      } catch (err) {
        console.error(err);
        const detail = getErrorMessage(err);
        const nonceMismatch =
          /nonce\s+(too\s+high|too\s+low)|nonce.*mismatch|expected nonce/i.test(detail);

        setStatus(
          nonceMismatch
            ? "Nonce của MetaMask bị lệch. Vào MetaMask > Settings > Advanced > Clear activity tab data cho mạng Hardhat Local, rồi tải lại trang."
            : "Thất bại: " + detail
        );
        return false;
      } finally {
        sendingRef.current = false;
        setBusy(false);
      }
    },
    [contract, loadTasks]
  );

  const addTask = (content) =>
    run((c) => c.createTask(content), "Đang thêm");
  const updateTask = (id, content) =>
    run((c) => c.updateTask(id, content), "Đang sửa");
  const toggleTask = (id) =>
    run((c) => c.toggleTask(id), "Đang cập nhật");
  const deleteTask = (id) =>
    run((c) => c.deleteTask(id), "Đang xóa");

  // Tự kết nối lại nếu trang đã được cấp quyền trước đó
  useEffect(() => {
    if (!window.ethereum) return;
    window.ethereum.request({ method: "eth_accounts" }).then((accs) => {
      if (accs.length) connect();
    });
    const reload = () => window.location.reload();
    window.ethereum.on("accountsChanged", reload);
    window.ethereum.on("chainChanged", reload);
    return () => {
      window.ethereum.removeListener("accountsChanged", reload);
      window.ethereum.removeListener("chainChanged", reload);
    };
  }, [connect]);

  return { account, tasks, status, busy, connect, addTask, updateTask, toggleTask, deleteTask };
}