
import { useEffect, useState } from "react";

import {
  TASK_STATUS,
  TASK_PRIORITY,
} from "../hooks/useWorkspaceTask";

import { WORKSPACE_ROLE } from "../hooks/useWorkspace";
import {
  getDeadlineInfo,
  formatRemainingTime,
  DEADLINE_STATUS,
} from "../utils/deadline";

const STATUS_LABELS = {
  [TASK_STATUS.TODO]: "Chưa bắt đầu",
  [TASK_STATUS.IN_PROGRESS]: "Đang thực hiện",
  [TASK_STATUS.COMPLETED]: "Hoàn thành",
};

const PRIORITY_LABELS = {
  [TASK_PRIORITY.LOW]: "Thấp",
  [TASK_PRIORITY.MEDIUM]: "Trung bình",
  [TASK_PRIORITY.HIGH]: "Cao",
};

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

const formatDate = (timestamp) => {
  if (!timestamp || Number(timestamp) === 0) {
    return "Không có hạn";
  }

  return new Date(Number(timestamp) * 1000).toLocaleDateString("vi-VN");
};

const toDateInput = (timestamp) => {
  if (!timestamp || Number(timestamp) === 0) return "";

  const date = new Date(Number(timestamp) * 1000);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const shortenAddress = (address) => {
  if (!address) return "Chưa phân công";

  if (address.toLowerCase() === ZERO_ADDRESS.toLowerCase()) {
    return "Chưa phân công";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

function DeadlineBadge({ task }) {
  const info = getDeadlineInfo(task);

  const styles = {
    [DEADLINE_STATUS.NO_DEADLINE]:
      "bg-gray-100 text-gray-600",

    [DEADLINE_STATUS.COMPLETED]:
      "bg-green-100 text-green-700",

    [DEADLINE_STATUS.OVERDUE]:
      "bg-red-100 text-red-700",

    [DEADLINE_STATUS.DUE_SOON]:
      "bg-orange-100 text-orange-700",

    [DEADLINE_STATUS.ON_TRACK]:
      "bg-blue-100 text-blue-700",
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="text-xs text-gray-500">
        Hạn: {formatDate(task.deadline)}
      </span>

      <span
        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
          styles[info.type]
        }`}
      >
        {info.label}
      </span>

      {info.remainingSeconds !== null && (
        <span className="text-xs text-gray-500">
          {formatRemainingTime(info.remainingSeconds)}
        </span>
      )}
    </div>
  );
}


const initialForm = {
  content: "",
  description: "",
  category: "",
  priority: TASK_PRIORITY.MEDIUM,
  deadline: "",
  assignee: "",
};

export default function WorkspaceTasks({
  workspace,
  tasks = [],
  status = "",
  busy = false,
  account = "",

  getMemberRole,
  getMembers,

  createTask,
  updateTask,
  assignTask,
  updateTaskStatus,
  deleteTask,
}) {
  // ==========================================
  // 1. STATE
  // ==========================================

  const [role, setRole] = useState(WORKSPACE_ROLE.NONE);

  const [members, setMembers] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingTask, setEditingTask] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");

  const isOwner = role === WORKSPACE_ROLE.OWNER;
  const isAdmin = role === WORKSPACE_ROLE.ADMIN;

  const canManageTasks = isOwner || isAdmin;

  // ==========================================
  // 2. LOAD ROLE AND MEMBERS
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadWorkspaceData = async () => {
      if (!workspace || !account) {
        setRole(WORKSPACE_ROLE.NONE);
        setMembers([]);
        return;
      }

      try {
        const [memberRole, memberAddresses] = await Promise.all([
          getMemberRole(workspace.id, account),
          getMembers(workspace.id, 0, 100),
        ]);

        if (!active) return;

        setRole(Number(memberRole));

        const normalizedMembers = Array.from(memberAddresses || [])
          .map((address) => String(address))
          .filter(
            (address) =>
              address &&
              address.toLowerCase() !== ZERO_ADDRESS.toLowerCase()
          );

        setMembers(normalizedMembers);
      } catch (error) {
        console.error("Load workspace members error:", error);

        if (active) {
          setRole(WORKSPACE_ROLE.NONE);
          setMembers([]);
        }
      }
    };

    loadWorkspaceData();

    return () => {
      active = false;
    };
  }, [workspace?.id, account, getMemberRole, getMembers]);

  // ==========================================
  // 3. TASK DATA
  // ==========================================

  const visibleTasks = tasks.filter((task) => !task.deleted);

  // ==========================================
  // 4. FORM HANDLERS
  // ==========================================

  const updateForm = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingTask(null);
    setShowForm(false);
  };

  // ==========================================
  // 5. CREATE / UPDATE TASK
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!workspace || !form.content.trim()) {
      setMessage("Vui lòng nhập tên công việc.");
      return;
    }

    const deadline = form.deadline
      ? Math.floor(
          new Date(`${form.deadline}T23:59:59`).getTime() / 1000
        )
      : 0;

    if (form.deadline && !Number.isFinite(deadline)) {
      setMessage("Ngày hoàn thành không hợp lệ.");
      return;
    }

    const data = {
      content: form.content.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      priority: Number(form.priority),
      deadline,
    };

    let success;

    if (editingTask) {
      success = await updateTask(
        workspace.id,
        editingTask.id,
        data
      );
    } else {
      success = await createTask(workspace.id, {
        ...data,
        assignee: form.assignee || undefined,
      });
    }

    if (success) {
      setMessage(
        editingTask
          ? "Cập nhật công việc thành công!"
          : "Tạo công việc thành công!"
      );

      resetForm();
    }
  };

  // ==========================================
  // 6. EDIT TASK
  // ==========================================

  const handleEdit = (task) => {
    setEditingTask(task);

    setForm({
      content: task.content,
      description: task.description,
      category: task.category,
      priority: Number(task.priority),
      deadline: toDateInput(task.deadline),
      assignee: task.assignee || "",
    });

    setShowForm(true);
    setMessage("");
  };

  // ==========================================
  // 7. ASSIGN TASK
  // ==========================================

  const handleAssign = async (task, newAssignee) => {
    if (!canManageTasks) {
      setMessage("Bạn không có quyền phân công công việc.");
      return;
    }

    if (!newAssignee) return;

    const currentAssignee = task.assignee || ZERO_ADDRESS;

    if (
      currentAssignee.toLowerCase() === newAssignee.toLowerCase()
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc muốn giao công việc "${task.content}" cho ví ${shortenAddress(newAssignee)}?`
    );

    if (!confirmed) return;

    const success = await assignTask(
      workspace.id,
      task.id,
      newAssignee
    );

    if (success) {
      setMessage("Phân công công việc thành công!");
    }
  };

  // ==========================================
  // 8. DELETE TASK
  // ==========================================

  const handleDelete = async (task) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa công việc "${task.content}"?`
    );

    if (!confirmed) return;

    const success = await deleteTask(
      workspace.id,
      task.id
    );

    if (success) {
      setMessage("Xóa công việc thành công!");
    }
  };

  // ==========================================
  // 9. UPDATE TASK STATUS
  // ==========================================

  const handleStatusChange = async (task, value) => {
    const success = await updateTaskStatus(
      workspace.id,
      task.id,
      Number(value)
    );

    if (success) {
      setMessage("Cập nhật trạng thái thành công!");
    }
  };

  if (!workspace) return null;

  // ==========================================
  // 10. RENDER
  // ==========================================

  return (
    <section className="mt-6 space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Công việc Workspace
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Quản lý công việc trong {workspace.name}.
          </p>
        </div>

        {canManageTasks && (
          <button
            type="button"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setEditingTask(null);
                setForm(initialForm);
                setShowForm(true);
                setMessage("");
              }
            }}
            disabled={busy}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            + Tạo công việc
          </button>
        )}
      </div>

      {/* MESSAGE */}
      {(message || status) && (
        <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">
          {message || status}
        </p>
      )}

      {/* NO ACCESS */}
      {role === WORKSPACE_ROLE.NONE && (
        <p className="text-sm text-red-600">
          Ví hiện tại không có quyền truy cập Workspace này.
        </p>
      )}

      {/* ======================================
          CREATE / EDIT FORM
      ====================================== */}

      {showForm && canManageTasks && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          <h4 className="font-semibold text-gray-800">
            {editingTask ? "Chỉnh sửa công việc" : "Tạo công việc mới"}
          </h4>

          {/* TASK CONTENT */}
          <div>
            <label className="mb-1 block text-sm font-medium">
              Tên công việc *
            </label>

            <input
              value={form.content}
              onChange={(e) => updateForm("content", e.target.value)}
              maxLength={280}
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
              placeholder="Nhập tên công việc..."
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <label className="mb-1 block text-sm font-medium">
              Mô tả
            </label>

            <textarea
              value={form.description}
              onChange={(e) => updateForm("description", e.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
              placeholder="Mô tả công việc..."
            />
          </div>

          {/* CATEGORY / PRIORITY / DEADLINE */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Danh mục
              </label>

              <input
                value={form.category}
                onChange={(e) => updateForm("category", e.target.value)}
                maxLength={50}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                placeholder="Frontend..."
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Ưu tiên
              </label>

              <select
                value={form.priority}
                onChange={(e) =>
                  updateForm("priority", Number(e.target.value))
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
              >
                <option value={TASK_PRIORITY.LOW}>Thấp</option>
                <option value={TASK_PRIORITY.MEDIUM}>Trung bình</option>
                <option value={TASK_PRIORITY.HIGH}>Cao</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Hạn hoàn thành
              </label>

              <input
                type="date"
                value={form.deadline}
                onChange={(e) => updateForm("deadline", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
              />
            </div>
          </div>

          {/* ASSIGNEE */}
          {!editingTask && (
            <div>
              <label className="mb-1 block text-sm font-medium">
                Giao công việc cho thành viên
              </label>

              <select
                value={form.assignee}
                onChange={(e) => updateForm("assignee", e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-sm"
              >
                <option value="">
                  Tự giao cho người tạo công việc
                </option>

                {members.map((address) => (
                  <option key={address} value={address}>
                    {address.toLowerCase() === account.toLowerCase()
                      ? `${shortenAddress(address)} (Bạn)`
                      : shortenAddress(address)}
                  </option>
                ))}
              </select>

              <p className="mt-1 text-xs text-gray-500">
                Chỉ có thể giao công việc cho thành viên của Workspace.
              </p>
            </div>
          )}

          {/* FORM BUTTONS */}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {busy ? "Đang xử lý..." : "Lưu"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* ======================================
          TASK LIST
      ====================================== */}

      {visibleTasks.length === 0 ? (
        <div className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
          Workspace chưa có công việc nào.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleTasks.map((task) => {
            const assignee = task.assignee || ZERO_ADDRESS;

            const isAssignedToMe =
              account &&
              assignee.toLowerCase() === account.toLowerCase();

            const isUnassigned =
              assignee.toLowerCase() === ZERO_ADDRESS.toLowerCase();

            return (
              <article
  key={task.id}
  className={`rounded-lg border p-4 ${
    getDeadlineInfo(task).type === DEADLINE_STATUS.OVERDUE
      ? "border-red-300 bg-red-50/40"
      : getDeadlineInfo(task).type === DEADLINE_STATUS.DUE_SOON
      ? "border-orange-300 bg-orange-50/40"
      : "border-gray-200"
  }`}
>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

                  {/* TASK INFORMATION */}
                  <div className="min-w-0 flex-1">
                    <h4 className="break-words font-semibold text-gray-800">
                      {task.content}
                    </h4>

                    {task.description && (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">
                        {task.description}
                      </p>
                    )}

                    {/* CATEGORY / PRIORITY / DEADLINE */}
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1">
                        {task.category || "Chưa phân loại"}
                      </span>

                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                        Ưu tiên: {PRIORITY_LABELS[task.priority] || "Không xác định"}
                      </span>

                      <DeadlineBadge task={task} />
                    </div>

                    {/* CREATOR */}
                    <p className="mt-3 break-all text-xs text-gray-500">
                      Người tạo: {task.creator}
                    </p>

                    {/* ASSIGNEE */}
                    <div className="mt-2">
                      <p className="mb-1 text-xs font-medium text-gray-600">
                        Người thực hiện:
                      </p>

                      {canManageTasks ? (
                        <select
                          value={isUnassigned ? "" : assignee}
                          disabled={busy}
                          onChange={(e) =>
                            handleAssign(task, e.target.value)
                          }
                          className="w-full max-w-sm rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-xs disabled:opacity-50"
                        >
                          <option value="" disabled>
                            Chưa phân công
                          </option>

                          {members.map((address) => (
                            <option key={address} value={address}>
                              {address.toLowerCase() === account.toLowerCase()
                                ? `${shortenAddress(address)} (Bạn)`
                                : shortenAddress(address)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="break-all text-xs text-gray-500">
                          {isUnassigned
                            ? "Chưa phân công"
                            : `${shortenAddress(assignee)}${isAssignedToMe ? " (Bạn)" : ""}`}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* TASK ACTIONS */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* STATUS */}
                    <select
                      value={task.status}
                      disabled={
                        busy ||
                        (!canManageTasks && !isAssignedToMe)
                      }
                      onChange={(e) =>
                        handleStatusChange(task, e.target.value)
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-50"
                    >
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>

                    {/* EDIT / DELETE */}
                    {canManageTasks && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleEdit(task)}
                          disabled={busy}
                          className="rounded-lg bg-amber-500 px-3 py-2 text-sm text-white hover:bg-amber-600 disabled:opacity-50"
                        >
                          Sửa
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(task)}
                          disabled={busy}
                          className="rounded-lg bg-red-500 px-3 py-2 text-sm text-white hover:bg-red-600 disabled:opacity-50"
                        >
                          Xóa
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
