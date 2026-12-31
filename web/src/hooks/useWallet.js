import { useState, useEffect, useCallback } from "react";
import { BrowserProvider } from "ethers";
import { NETWORK } from "../config";

const getEthereum = () => {
  if (typeof window !== "undefined" && window.ethereum) {
    return window.ethereum;
  }

  return null;
};

// Ghi nhớ việc người dùng đã bấm "Ngắt kết nối" (giữ cả khi tải lại trang)
const DISCONNECT_KEY = "walletDisconnected";

const getErrorMessage = (error) => {
  if (error.code === 4001) {
    return "Bạn đã từ chối yêu cầu kết nối MetaMask.";
  }

  if (error.code === -32002) {
    return "MetaMask đang xử lý một yêu cầu khác. Vui lòng kiểm tra MetaMask.";
  }

  return error.message || "Đã xảy ra lỗi khi kết nối ví.";
};

export default function useWallet() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  const [chainId, setChainId] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState("");

  // Kiểm tra mạng hiện tại có đúng mạng cấu hình không
  const isCorrectNetwork =
    chainId?.toLowerCase() === NETWORK.chainId.toLowerCase();

  // Cập nhật thông tin ví
  const updateWallet = useCallback(async (address) => {
    if (!address) {
      setAccount(null);
      setProvider(null);
      setSigner(null);
      setIsConnected(false);
      return;
    }

    const ethereum = getEthereum();

    if (!ethereum) return;

    try {
      const browserProvider = new BrowserProvider(ethereum);

      const walletSigner = await browserProvider.getSigner(address);

      const network = await browserProvider.getNetwork();

      // Người dùng có thể đã bấm ngắt kết nối trong lúc đang chờ
      if (localStorage.getItem(DISCONNECT_KEY)) return;

      setAccount(address);
      setProvider(browserProvider);
      setSigner(walletSigner);
      setChainId("0x" + network.chainId.toString(16));
      setIsConnected(true);
      setError("");
    } catch (err) {
      console.error("Update wallet error:", err);
      setError(getErrorMessage(err));
    }
  }, []);

  // Kết nối MetaMask
  const connectWallet = useCallback(async () => {
    const ethereum = getEthereum();

    if (!ethereum) {
      setError("Bạn chưa cài đặt MetaMask.");
      return;
    }

    try {
      setIsConnecting(true);
      setError("");

      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });

      if (!accounts || accounts.length === 0) {
        throw new Error("Không tìm thấy tài khoản MetaMask.");
      }

      localStorage.removeItem(DISCONNECT_KEY);

      await updateWallet(accounts[0]);
    } catch (err) {
      console.error("Connect wallet error:", err);
      setError(getErrorMessage(err));
    } finally {
      setIsConnecting(false);
    }
  }, [updateWallet]);

  // Ngắt kết nối ở giao diện ứng dụng
  const disconnectWallet = useCallback(() => {
    localStorage.setItem(DISCONNECT_KEY, "1");
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setIsConnected(false);
    setError("");
  }, []);

  // Chuyển mạng Blockchain
  const switchNetwork = useCallback(async () => {
    const ethereum = getEthereum();

    if (!ethereum) {
      setError("Bạn chưa cài đặt MetaMask.");
      return;
    }

    try {
      setError("");

      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [
          {
            chainId: NETWORK.chainId,
          },
        ],
      });
    } catch (err) {
      // Mạng chưa được thêm vào MetaMask
      if (err.code === 4902) {
        try {
          await ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: NETWORK.chainId,
                chainName: NETWORK.chainName,
                rpcUrls: NETWORK.rpcUrls,
                nativeCurrency: NETWORK.nativeCurrency,
                ...(NETWORK.blockExplorerUrls
                  ? {
                      blockExplorerUrls: NETWORK.blockExplorerUrls,
                    }
                  : {}),
              },
            ],
          });
        } catch (addError) {
          console.error("Add network error:", addError);
          setError(getErrorMessage(addError));
        }
      } else {
        console.error("Switch network error:", err);
        setError(getErrorMessage(err));
      }
    }
  }, []);

  // Kiểm tra ví khi mở ứng dụng
  useEffect(() => {
    const ethereum = getEthereum();

    if (!ethereum) {
      return;
    }

    let active = true;

    const checkWallet = async () => {
      try {
        const accounts = await ethereum.request({
          method: "eth_accounts",
        });

        const currentChainId = await ethereum.request({
          method: "eth_chainId",
        });

        if (!active) return;

        setChainId(currentChainId);

        if (
          !localStorage.getItem(DISCONNECT_KEY) &&
          accounts &&
          accounts.length > 0
        ) {
          await updateWallet(accounts[0]);
        }
      } catch (err) {
        console.error("Check wallet error:", err);
      }
    };

    // Khi người dùng đổi tài khoản
    const handleAccountsChanged = async (accounts) => {
      if (!active || localStorage.getItem(DISCONNECT_KEY)) return;

      if (accounts.length === 0) {
        disconnectWallet();
      } else {
        await updateWallet(accounts[0]);
      }
    };

    // Khi người dùng đổi mạng
    const handleChainChanged = (newChainId) => {
      if (!active) return;

      setChainId(newChainId);

      // Tạo lại provider và signer theo mạng mới
      setProvider(new BrowserProvider(ethereum));
      setSigner(null);

      if (account) {
        updateWallet(account);
      }
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    checkWallet();

    return () => {
      active = false;

      ethereum.removeListener(
        "accountsChanged",
        handleAccountsChanged
      );

      ethereum.removeListener(
        "chainChanged",
        handleChainChanged
      );
    };
  }, [account, updateWallet, disconnectWallet]);

  return {
    account,
    provider,
    signer,
    chainId,
    isConnected,
    isConnecting,
    isCorrectNetwork,
    error,

    connectWallet,
    disconnectWallet,
    switchNetwork,
  };
}