
import {
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { Contract } from "ethers";

import { WORKSPACE_CONTRACT_ADDRESS } from "../config";
import WorkspaceManagerArtifact from "../abi/WorkspaceManager.json";

// Các Role phải khớp với enum trong Solidity
export const WORKSPACE_ROLE = {
  NONE: 0,
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

export function useWorkspace({
  account,
  signer,
  isConnected,
  isCorrectNetwork,
}) {
  const [workspaces, setWorkspaces] = useState([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const sendingRef = useRef(false);

  // Khởi tạo WorkspaceManager Contract
  const getContract = useCallback(() => {
    if (!signer) return null;

    return new Contract(
      WORKSPACE_CONTRACT_ADDRESS,
      WorkspaceManagerArtifact.abi,
      signer
    );
  }, [signer]);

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
      "Lỗi không xác định."
    );
  };

  // 1. Lấy danh sách Workspace của ví hiện tại
  const loadWorkspaces = useCallback(async () => {
    const contract = getContract();

    if (!contract || !account || !isCorrectNetwork) {
      setWorkspaces([]);
      return [];
    }

    try {
      const ids = await contract.getMyWorkspaces();

      const list = await Promise.all(
        ids.map(async (id) => {
          const workspace = await contract.getWorkspace(id);

          return {
            id: Number(workspace.id),
            name: workspace.name,
            owner: workspace.owner,
            createdAt: Number(workspace.createdAt),
          };
        })
      );

      setWorkspaces(list);

      return list;
    } catch (err) {
      console.error("Load workspaces error:", err);
      setStatus(
        "Không thể tải Workspace: " + getErrorMessage(err)
      );

      return [];
    }
  }, [getContract, account, isCorrectNetwork]);

  // 2. Xem thông tin chi tiết Workspace
  const getWorkspaceDetails = useCallback(
    async (workspaceId) => {
      const contract = getContract();

      if (!contract) return null;

      try {
        const workspace = await contract.getWorkspace(workspaceId);

        return {
          id: Number(workspace.id),
          name: workspace.name,
          owner: workspace.owner,
          createdAt: Number(workspace.createdAt),
        };
      } catch (err) {
        console.error("Get workspace error:", err);
        setStatus(getErrorMessage(err));
        return null;
      }
    },
    [getContract]
  );

  // 3. Kiểm tra vai trò thành viên
  const getMemberRole = useCallback(
    async (workspaceId, memberAddress) => {
      const contract = getContract();

      if (!contract) return WORKSPACE_ROLE.NONE;

      try {
        const role = await contract.getMemberRole(
          workspaceId,
          memberAddress
        );

        return Number(role);
      } catch (err) {
        console.error("Get member role error:", err);
        setStatus(getErrorMessage(err));
        return WORKSPACE_ROLE.NONE;
      }
    },
    [getContract]
  );

  // 4. Kiểm tra một địa chỉ có phải thành viên không
  const isMember = useCallback(
    async (workspaceId, memberAddress) => {
      const contract = getContract();

      if (!contract) return false;

      try {
        return await contract.isMember(
          workspaceId,
          memberAddress
        );
      } catch (err) {
        console.error("Check member error:", err);
        return false;
      }
    },
    [getContract]
  );

  // 5. Đếm số thành viên
  const getMemberCount = useCallback(
    async (workspaceId) => {
      const contract = getContract();

      if (!contract) return 0;

      try {
        const count = await contract.getMemberCount(workspaceId);
        return Number(count);
      } catch (err) {
        console.error("Get member count error:", err);
        return 0;
      }
    },
    [getContract]
  );

  // 6. Lấy danh sách thành viên theo phân trang
  const getMembers = useCallback(
    async (workspaceId, offset = 0, limit = 50) => {
      const contract = getContract();

      if (!contract) return [];

      if (
        !Number.isInteger(offset) ||
        !Number.isInteger(limit) ||
        offset < 0 ||
        limit < 1 ||
        limit > 100
      ) {
        throw new Error("Offset hoặc limit không hợp lệ.");
      }

      try {
        return await contract.getMembers(
          workspaceId,
          offset,
          limit
        );
      } catch (err) {
        console.error("Get members error:", err);
        setStatus(getErrorMessage(err));
        return [];
      }
    },
    [getContract]
  );

  // Hàm chung xử lý giao dịch ghi dữ liệu
  const run = useCallback(
    async (action, message) => {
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

        await loadWorkspaces();

        setStatus("");

        return true;
      } catch (err) {
        console.error("Workspace transaction error:", err);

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
      loadWorkspaces,
    ]
  );

  // 7. Tạo Workspace
  const createWorkspace = useCallback(
    (name) => {
      const value = name.trim();

      if (!value) {
        setStatus("Tên Workspace không được để trống.");
        return Promise.resolve(false);
      }

      return run(
        (contract) => contract.createWorkspace(value),
        "Đang tạo Workspace"
      );
    },
    [run]
  );

  // 8. Thêm thành viên
  const addMember = useCallback(
    (workspaceId, memberAddress, role = WORKSPACE_ROLE.MEMBER) => {
      if (
        ![
          WORKSPACE_ROLE.MEMBER,
          WORKSPACE_ROLE.ADMIN,
        ].includes(role)
      ) {
        setStatus("Role được thêm phải là Member hoặc Admin.");
        return Promise.resolve(false);
      }

      return run(
        (contract) =>
          contract.addMember(
            workspaceId,
            memberAddress,
            role
          ),
        "Đang thêm thành viên"
      );
    },
    [run]
  );

  // 9. Thay đổi quyền thành viên
  const updateMemberRole = useCallback(
    (workspaceId, memberAddress, newRole) => {
      if (
        ![
          WORKSPACE_ROLE.MEMBER,
          WORKSPACE_ROLE.ADMIN,
        ].includes(newRole)
      ) {
        setStatus("Role mới không hợp lệ.");
        return Promise.resolve(false);
      }

      return run(
        (contract) =>
          contract.updateMemberRole(
            workspaceId,
            memberAddress,
            newRole
          ),
        "Đang cập nhật quyền thành viên"
      );
    },
    [run]
  );

  // 10. Xóa thành viên
  const removeMember = useCallback(
    (workspaceId, memberAddress) =>
      run(
        (contract) =>
          contract.removeMember(workspaceId, memberAddress),
        "Đang xóa thành viên"
      ),
    [run]
  );

  // 11. Rời Workspace
  const leaveWorkspace = useCallback(
    (workspaceId) =>
      run(
        (contract) => contract.leaveWorkspace(workspaceId),
        "Đang rời Workspace"
      ),
    [run]
  );

  // 12. Đổi tên Workspace
  const updateWorkspaceName = useCallback(
    (workspaceId, newName) => {
      const value = newName.trim();

      if (!value) {
        setStatus("Tên Workspace không được để trống.");
        return Promise.resolve(false);
      }

      return run(
        (contract) =>
          contract.updateWorkspaceName(workspaceId, value),
        "Đang đổi tên Workspace"
      );
    },
    [run]
  );

  // 13. Chuyển quyền sở hữu
  const transferOwnership = useCallback(
    (workspaceId, newOwner) =>
      run(
        (contract) =>
          contract.transferOwnership(workspaceId, newOwner),
        "Đang chuyển quyền sở hữu"
      ),
    [run]
  );

  // Tự động tải Workspace khi kết nối đúng mạng
  useEffect(() => {
    if (isConnected && isCorrectNetwork && signer && account) {
      loadWorkspaces();
    } else {
      setWorkspaces([]);
    }
  }, [
    isConnected,
    isCorrectNetwork,
    signer,
    account,
    loadWorkspaces,
  ]);

  return {
    workspaces,
    status,
    busy,

    loadWorkspaces,
    getWorkspaceDetails,
    getMemberRole,
    isMember,
    getMemberCount,
    getMembers,

    createWorkspace,
    addMember,
    updateMemberRole,
    removeMember,
    leaveWorkspace,
    updateWorkspaceName,
    transferOwnership,
  };
}
