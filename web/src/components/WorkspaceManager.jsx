
import { useCallback, useEffect, useMemo, useState } from "react";

import { WORKSPACE_ROLE } from "../hooks/useWorkspace";

const ROLE_LABELS = {
  [WORKSPACE_ROLE.NONE]: "None",
  [WORKSPACE_ROLE.MEMBER]: "Member",
  [WORKSPACE_ROLE.ADMIN]: "Admin",
  [WORKSPACE_ROLE.OWNER]: "Owner",
};

const shortAddress = (address) => {
  if (!address) return "Không xác định";

  const value = String(address);

  if (value.length < 12) return value;

  return `${value.slice(0, 6)}...${value.slice(-4)}`;
};

const normalizeAddress = (item) => {
  if (typeof item === "string") return item;

  if (item?.member) return item.member;
  if (item?.account) return item.account;
  if (item?.wallet) return item.wallet;
  if (item?.address) return item.address;

  // Một số ABI trả về tuple có phần tử đầu tiên là địa chỉ
  if (Array.isArray(item) && item.length > 0) {
    return String(item[0]);
  }

  return String(item);
};

const formatDate = (timestamp) => {
  if (!timestamp) return "Không xác định";

  return new Date(Number(timestamp) * 1000).toLocaleString("vi-VN");
};

export default function WorkspaceManager({
  workspaces = [],
  workspaceStatus = "",
  workspaceBusy = false,

  loadWorkspaces,
  getWorkspaceDetails,
  getMemberRole,
  getMemberCount,
  getMembers,

  createWorkspace,
  addMember,
  updateMemberRole,
  removeMember,
  transferOwnership,

  account = "",
   onWorkspaceSelect,
}) {
  // =========================
  // STATE
  // =========================

  const [selectedWorkspace, setSelectedWorkspace] = useState(null);

  const [workspaceDetail, setWorkspaceDetail] = useState(null);
  const [members, setMembers] = useState([]);
  const [memberCount, setMemberCount] = useState(0);

  const [workspaceName, setWorkspaceName] = useState("");
  const [newMemberAddress, setNewMemberAddress] = useState("");
  const [newMemberRole, setNewMemberRole] = useState(
    WORKSPACE_ROLE.MEMBER
  );

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);

  const [detailLoading, setDetailLoading] = useState(false);
  const [message, setMessage] = useState("");

  // =========================
  // CURRENT USER ROLE
  // =========================

  const currentRole = useMemo(() => {
    if (!account) return WORKSPACE_ROLE.NONE;

    const currentMember = members.find(
      (member) =>
        member.address.toLowerCase() === account.toLowerCase()
    );

    return currentMember?.role ?? WORKSPACE_ROLE.NONE;
  }, [members, account]);

  const isOwner = currentRole === WORKSPACE_ROLE.OWNER;
  const isAdmin = currentRole === WORKSPACE_ROLE.ADMIN;
  const isMember = currentRole === WORKSPACE_ROLE.MEMBER;

  // =========================
  // REFRESH WORKSPACE DETAILS
  // =========================

  const refreshWorkspaceDetails = useCallback(
    async (workspace) => {
      if (!workspace) return;

      setDetailLoading(true);
      setMessage("");

      try {
        const [
          detail,
          count,
          memberAddresses,
        ] = await Promise.all([
          getWorkspaceDetails(workspace.id),
          getMemberCount(workspace.id),
          getMembers(workspace.id, 0, 100),
        ]);

        if (!detail) {
          throw new Error("Không lấy được thông tin Workspace.");
        }

        const addresses = Array.from(memberAddresses || [])
          .map(normalizeAddress)
          .filter(
            (address) =>
              address &&
              address !== "undefined" &&
              address !== "null"
          );

        const uniqueAddresses = [
          ...new Set(
            addresses.map((address) => address.toLowerCase())
          ),
        ];

        const membersWithRoles = await Promise.all(
          uniqueAddresses.map(async (address) => {
            const role = await getMemberRole(
              workspace.id,
              address
            );

            return {
              address,
              role: Number(role),
            };
          })
        );

        setWorkspaceDetail(detail);
        setMemberCount(Number(count));
        setMembers(membersWithRoles);

      } catch (error) {
        console.error("Refresh workspace details error:", error);

        setMessage(
          error?.message ||
          "Không thể tải thông tin Workspace."
        );
      } finally {
        setDetailLoading(false);
      }
    },
    [
      getWorkspaceDetails,
      getMemberCount,
      getMembers,
      getMemberRole,
    ]
  );

  // =========================
  // SELECT WORKSPACE
  // =========================

 const handleSelectWorkspace = async (workspace) => {
  setSelectedWorkspace(workspace);
  setShowAddMemberForm(false);

  // Thông báo cho App biết Workspace đang được chọn
  onWorkspaceSelect?.(workspace);

  await refreshWorkspaceDetails(workspace);
};

  // =========================
  // AUTO SELECT WORKSPACE
  // =========================

  useEffect(() => {
    if (!selectedWorkspace || !workspaces.length) return;

    const updatedWorkspace = workspaces.find(
      (workspace) =>
        Number(workspace.id) === Number(selectedWorkspace.id)
    );

    if (updatedWorkspace) {
      setSelectedWorkspace(updatedWorkspace);
    } else {
      setSelectedWorkspace(null);
      setWorkspaceDetail(null);
      setMembers([]);
      setMemberCount(0);
    }
  }, [workspaces]);

  // =========================
  // CREATE WORKSPACE
  // =========================

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();

    const name = workspaceName.trim();

    if (!name) {
      setMessage("Tên Workspace không được để trống.");
      return;
    }

    const success = await createWorkspace(name);

    if (success) {
      setWorkspaceName("");
      setShowCreateForm(false);
      setMessage("Tạo Workspace thành công!");

      const updatedWorkspaces = await loadWorkspaces();

      if (updatedWorkspaces?.length) {
        const latestWorkspace = updatedWorkspaces[
          updatedWorkspaces.length - 1
        ];

        await handleSelectWorkspace(latestWorkspace);
      }
    }
  };

  // =========================
  // ADD MEMBER
  // =========================

  const handleAddMember = async (event) => {
    event.preventDefault();

    if (!selectedWorkspace) return;

    const address = newMemberAddress.trim();

    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setMessage("Địa chỉ ví Ethereum không hợp lệ.");
      return;
    }

    if (address.toLowerCase() === account.toLowerCase()) {
      setMessage("Bạn đã là thành viên của Workspace.");
      return;
    }

    if (
      members.some(
        (member) =>
          member.address.toLowerCase() === address.toLowerCase()
      )
    ) {
      setMessage("Địa chỉ này đã là thành viên Workspace.");
      return;
    }

    if (
      !isOwner &&
      newMemberRole !== WORKSPACE_ROLE.MEMBER
    ) {
      setMessage("Admin chỉ được thêm thành viên Member.");
      return;
    }

    const success = await addMember(
      selectedWorkspace.id,
      address,
      Number(newMemberRole)
    );

    if (success) {
      setNewMemberAddress("");
      setNewMemberRole(WORKSPACE_ROLE.MEMBER);
      setShowAddMemberForm(false);

      setMessage("Thêm thành viên thành công!");

      await refreshWorkspaceDetails(selectedWorkspace);
    }
  };

  // =========================
  // UPDATE MEMBER ROLE
  // =========================

  const handleChangeRole = async (memberAddress, newRole) => {
    if (!selectedWorkspace || !isOwner) return;

    const role = Number(newRole);

    if (
      ![
        WORKSPACE_ROLE.MEMBER,
        WORKSPACE_ROLE.ADMIN,
      ].includes(role)
    ) {
      setMessage("Vai trò mới không hợp lệ.");
      return;
    }

    const success = await updateMemberRole(
      selectedWorkspace.id,
      memberAddress,
      role
    );

    if (success) {
      setMessage("Cập nhật quyền thành viên thành công!");

      await refreshWorkspaceDetails(selectedWorkspace);
    }
  };

  // =========================
  // REMOVE MEMBER
  // =========================

  const handleRemoveMember = async (memberAddress, role) => {
    if (!selectedWorkspace) return;

    if (memberAddress.toLowerCase() === account.toLowerCase()) {
      setMessage("Không thể sử dụng chức năng này để xóa chính bạn.");
      return;
    }

    if (role === WORKSPACE_ROLE.OWNER) {
      setMessage("Không thể xóa Owner hiện tại.");
      return;
    }

    if (isAdmin && role !== WORKSPACE_ROLE.MEMBER) {
      setMessage("Admin chỉ được xóa Member.");
      return;
    }

    if (!isOwner && !isAdmin) {
      setMessage("Bạn không có quyền xóa thành viên.");
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa ${shortAddress(memberAddress)} khỏi Workspace?`
    );

    if (!confirmed) return;

    const success = await removeMember(
      selectedWorkspace.id,
      memberAddress
    );

    if (success) {
      setMessage("Xóa thành viên thành công!");

      await refreshWorkspaceDetails(selectedWorkspace);
    }
  };

  // =========================
  // TRANSFER OWNERSHIP
  // =========================

  const handleTransferOwnership = async (newOwner) => {
    if (!selectedWorkspace || !isOwner) return;

    if (newOwner.toLowerCase() === account.toLowerCase()) {
      setMessage("Bạn đang là Owner của Workspace.");
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn chuyển quyền sở hữu cho ${shortAddress(newOwner)}?\n\nSau khi chuyển, bạn sẽ trở thành Admin.`
    );

    if (!confirmed) return;

    const success = await transferOwnership(
      selectedWorkspace.id,
      newOwner
    );

    if (success) {
      setMessage("Chuyển quyền sở hữu thành công!");

      await loadWorkspaces();

      await refreshWorkspaceDetails(selectedWorkspace);
    }
  };

  // =========================
  // RENDER
  // =========================

  return (
    <div className="w-full space-y-6">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Quản lý Workspace
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Quản lý không gian làm việc và thành viên.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(!showCreateForm)}
          disabled={workspaceBusy}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Tạo Workspace
        </button>
      </div>

      {/* STATUS MESSAGE */}

      {(message || workspaceStatus) && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          {message || workspaceStatus}
        </div>
      )}

      {/* CREATE WORKSPACE FORM */}

      {showCreateForm && (
        <form
          onSubmit={handleCreateWorkspace}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <h3 className="mb-4 font-semibold text-gray-800">
            Tạo Workspace mới
          </h3>

          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={workspaceName}
              onChange={(event) =>
                setWorkspaceName(event.target.value)
              }
              placeholder="Nhập tên Workspace..."
              maxLength={100}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-500"
            />

            <button
              type="submit"
              disabled={workspaceBusy}
              className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {workspaceBusy ? "Đang tạo..." : "Tạo"}
            </button>

            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-gray-600 hover:bg-gray-50"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* WORKSPACE LIST */}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">
              Workspace của tôi
            </h3>

            <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
              {workspaces.length}
            </span>
          </div>

          {workspaces.length === 0 ? (
            <div className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
              Bạn chưa có Workspace nào.
            </div>
          ) : (
            <div className="space-y-2">
              {workspaces.map((workspace) => {
                const active =
                  Number(selectedWorkspace?.id) ===
                  Number(workspace.id);

                return (
                  <button
                    key={workspace.id}
                    type="button"
                    onClick={() =>
                      handleSelectWorkspace(workspace)
                    }
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      active
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
                    }`}
                  >
                    <p className="font-semibold text-gray-800">
                      {workspace.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      ID: {workspace.id}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* WORKSPACE DETAIL */}

        <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-2">

          {!selectedWorkspace ? (
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <div className="mb-3 text-4xl">📁</div>

              <h3 className="font-semibold text-gray-700">
                Chưa chọn Workspace
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Chọn một Workspace để xem thông tin chi tiết.
              </p>
            </div>
          ) : detailLoading ? (
            <div className="flex min-h-64 items-center justify-center text-gray-500">
              Đang tải thông tin Workspace...
            </div>
          ) : (
            <div className="space-y-6">

              {/* WORKSPACE INFORMATION */}

              <div className="border-b border-gray-100 pb-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">
                      {workspaceDetail?.name ||
                        selectedWorkspace.name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      Workspace ID: {selectedWorkspace.id}
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                    {ROLE_LABELS[currentRole] || "Không có quyền"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Chủ sở hữu
                    </p>

                    <p className="mt-1 break-all font-mono text-sm font-medium text-gray-800">
                      {shortAddress(
                        workspaceDetail?.owner ||
                        selectedWorkspace.owner
                      )}
                    </p>
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Số lượng thành viên
                    </p>

                    <p className="mt-1 text-lg font-bold text-gray-800">
                      {memberCount}
                    </p>
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3 sm:col-span-2">
                    <p className="text-xs text-gray-500">
                      Ngày tạo
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {formatDate(workspaceDetail?.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* MEMBER MANAGEMENT */}

              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-gray-800">
                      Thành viên Workspace
                    </h4>

                    <p className="mt-1 text-xs text-gray-500">
                      Quản lý vai trò và quyền truy cập.
                    </p>
                  </div>

                  {(isOwner || isAdmin) && (
                    <button
                      type="button"
                      onClick={() =>
                        setShowAddMemberForm(!showAddMemberForm)
                      }
                      disabled={workspaceBusy}
                      className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      + Thêm thành viên
                    </button>
                  )}
                </div>

                {/* ADD MEMBER FORM */}

                {showAddMemberForm && (isOwner || isAdmin) && (
                  <form
                    onSubmit={handleAddMember}
                    className="mb-5 space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-4"
                  >
                    <h5 className="font-semibold text-gray-800">
                      Thêm thành viên mới
                    </h5>

                    <input
                      type="text"
                      value={newMemberAddress}
                      onChange={(event) =>
                        setNewMemberAddress(event.target.value)
                      }
                      placeholder="Địa chỉ ví 0x..."
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-blue-500"
                    />

                    {isOwner && (
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Vai trò
                        </label>

                        <select
                          value={newMemberRole}
                          onChange={(event) =>
                            setNewMemberRole(
                              Number(event.target.value)
                            )
                          }
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5"
                        >
                          <option value={WORKSPACE_ROLE.MEMBER}>
                            Member
                          </option>

                          <option value={WORKSPACE_ROLE.ADMIN}>
                            Admin
                          </option>
                        </select>
                      </div>
                    )}

                    {isAdmin && (
                      <p className="text-xs text-gray-600">
                        Admin chỉ có thể thêm thành viên với vai trò Member.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={workspaceBusy}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {workspaceBusy
                          ? "Đang xử lý..."
                          : "Xác nhận thêm"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowAddMemberForm(false)}
                        className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                )}

                {/* MEMBER LIST */}

                {members.length === 0 ? (
                  <div className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
                    Không có thành viên nào.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {members.map((member) => {
                      const self =
                        member.address.toLowerCase() ===
                        account.toLowerCase();

                      const memberIsOwner =
                        member.role === WORKSPACE_ROLE.OWNER;

                      const canRemove =
                        !self &&
                        !memberIsOwner &&
                        (
                          isOwner ||
                          (
                            isAdmin &&
                            member.role === WORKSPACE_ROLE.MEMBER
                          )
                        );

                      return (
                        <div
                          key={member.address}
                          className="flex flex-col gap-3 rounded-lg border border-gray-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          {/* MEMBER INFO */}

                          <div className="min-w-0">
                            <p className="break-all font-mono text-sm font-medium text-gray-800">
                              {member.address}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  member.role === WORKSPACE_ROLE.OWNER
                                    ? "bg-amber-100 text-amber-700"
                                    : member.role === WORKSPACE_ROLE.ADMIN
                                      ? "bg-purple-100 text-purple-700"
                                      : "bg-green-100 text-green-700"
                                }`}
                              >
                                {ROLE_LABELS[member.role] || "Unknown"}
                              </span>

                              {self && (
                                <span className="text-xs text-blue-600">
                                  (Bạn)
                                </span>
                              )}
                            </div>
                          </div>

                          {/* MEMBER ACTIONS */}

                          <div className="flex flex-wrap items-center gap-2">

                            {/* UPDATE ROLE - OWNER ONLY */}

                            {isOwner && !memberIsOwner && (
                              <select
                                value={member.role}
                                disabled={workspaceBusy}
                                onChange={(event) =>
                                  handleChangeRole(
                                    member.address,
                                    event.target.value
                                  )
                                }
                                className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
                              >
                                <option
                                  value={WORKSPACE_ROLE.MEMBER}
                                >
                                  Member
                                </option>

                                <option
                                  value={WORKSPACE_ROLE.ADMIN}
                                >
                                  Admin
                                </option>
                              </select>
                            )}

                            {/* TRANSFER OWNERSHIP - OWNER ONLY */}

                            {isOwner &&
                              !self &&
                              !memberIsOwner && (
                                <button
                                  type="button"
                                  disabled={workspaceBusy}
                                  onClick={() =>
                                    handleTransferOwnership(
                                      member.address
                                    )
                                  }
                                  className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
                                >
                                  Chuyển Owner
                                </button>
                              )}

                            {/* REMOVE MEMBER */}

                            {canRemove && (
                              <button
                                type="button"
                                disabled={workspaceBusy}
                                onClick={() =>
                                  handleRemoveMember(
                                    member.address,
                                    member.role
                                  )
                                }
                                className="rounded-lg bg-red-500 px-3 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* PERMISSION INFORMATION */}

              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h4 className="mb-2 text-sm font-semibold text-gray-800">
                  Quyền hạn của bạn
                </h4>

                {isOwner && (
                  <p className="text-sm text-gray-600">
                    Bạn là Owner. Bạn có thể thêm thành viên,
                    thay đổi vai trò, xóa thành viên và chuyển
                    quyền sở hữu Workspace.
                  </p>
                )}

                {isAdmin && (
                  <p className="text-sm text-gray-600">
                    Bạn là Admin. Bạn có thể thêm Member và
                    xóa Member. Bạn không thể thay đổi quyền
                    hoặc chuyển quyền sở hữu.
                  </p>
                )}

                {isMember && (
                  <p className="text-sm text-gray-600">
                    Bạn là Member. Bạn có thể xem thông tin
                    Workspace và danh sách thành viên.
                  </p>
                )}

                {currentRole === WORKSPACE_ROLE.NONE && (
                  <p className="text-sm text-red-600">
                    Ví hiện tại không có quyền truy cập Workspace này.
                  </p>
                )}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
