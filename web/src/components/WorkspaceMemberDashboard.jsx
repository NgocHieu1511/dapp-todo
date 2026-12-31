
import { useState, useEffect, useMemo } from "react";

import {
  WORKSPACE_ROLE,
} from "../hooks/useWorkspace";

import {
  TASK_STATUS,
  TASK_PRIORITY,
} from "../hooks/useWorkspaceTask";

const ZERO_ADDRESS =
  "0x0000000000000000000000000000000000000000";

const ROLE_LABELS = {
  [WORKSPACE_ROLE.OWNER]: "Owner",
  [WORKSPACE_ROLE.ADMIN]: "Admin",
  [WORKSPACE_ROLE.MEMBER]: "Member",
};

const STATUS_LABELS = {
  [TASK_STATUS.TODO]: "Todo",
  [TASK_STATUS.IN_PROGRESS]: "In Progress",
  [TASK_STATUS.COMPLETED]: "Completed",
};

const PRIORITY_LABELS = {
  [TASK_PRIORITY.LOW]: "Low",
  [TASK_PRIORITY.MEDIUM]: "Medium",
  [TASK_PRIORITY.HIGH]: "High",
};

function shortenAddress(address) {
  if (!address) return "Không xác định";

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function StatCard({ label, value, description }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-400">
        {description}
      </p>
    </div>
  );
}

function ProgressBar({ value }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
      <div
        className="h-full rounded-full bg-green-500 transition-all duration-300"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export default function WorkspaceMemberDashboard({
  workspace,
  tasks = [],
  account,
  getMembers,
  getMemberCount,
  getMemberRole,
  busy = false,
}) {
  const [members, setMembers] = useState([]);

  const [viewerRole, setViewerRole] = useState(
    WORKSPACE_ROLE.NONE
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Bộ lọc trạng thái
  const [filterStatus, setFilterStatus] = useState("all");

  // Bộ lọc mức độ ưu tiên
  const [filterPriority, setFilterPriority] = useState("all");

  // ==========================================
  // 1. LOAD MEMBERS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadMembers = async () => {
      if (
        workspace?.id === undefined ||
        workspace?.id === null ||
        !account
      ) {
        setMembers([]);
        return;
      }

      setLoading(true);
      setError("");
      setMembers([]);

      try {
        const role = await getMemberRole(
          workspace.id,
          account
        );

        if (cancelled) return;

        setViewerRole(role);

        // Chỉ Owner và Admin được xem Dashboard
        if (
          role !== WORKSPACE_ROLE.OWNER &&
          role !== WORKSPACE_ROLE.ADMIN
        ) {
          setMembers([]);
          return;
        }

        const count = await getMemberCount(workspace.id);

        if (cancelled) return;

        const allAddresses = [];

        // Lấy danh sách thành viên theo từng trang
        for (let offset = 0; offset < count; offset += 100) {
          const page = await getMembers(
            workspace.id,
            offset,
            Math.min(100, count - offset)
          );

          allAddresses.push(...page);

          if (cancelled) return;
        }

        // Lấy role của từng thành viên
        const memberList = await Promise.all(
          allAddresses.map(async (address) => {
            const memberRole = await getMemberRole(
              workspace.id,
              address
            );

            return {
              address,
              role: memberRole,
            };
          })
        );

        if (!cancelled) {
          setMembers(memberList);
        }
      } catch (err) {
        console.error("Load member dashboard error:", err);

        if (!cancelled) {
          setError(
            err?.message ||
            "Không thể tải thống kê thành viên."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [
    workspace?.id,
    account,
    getMembers,
    getMemberCount,
    getMemberRole,
  ]);

  // ==========================================
  // 2. FILTER TASKS
  // ==========================================

  const activeTasks = useMemo(() => {
    return tasks.filter(
      (task) => !task.deleted
    );
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return activeTasks.filter((task) => {
      const matchStatus =
        filterStatus === "all" ||
        Number(task.status) === Number(filterStatus);

      const matchPriority =
        filterPriority === "all" ||
        Number(task.priority) === Number(filterPriority);

      return matchStatus && matchPriority;
    });
  }, [
    activeTasks,
    filterStatus,
    filterPriority,
  ]);

  // ==========================================
  // 3. MEMBER STATISTICS
  // ==========================================

  const memberStatistics = useMemo(() => {
    return members.map((member) => {
      const assignedTasks = filteredTasks.filter(
        (task) =>
          task.assignee?.toLowerCase() ===
          member.address.toLowerCase()
      );

      const todo = assignedTasks.filter(
        (task) =>
          Number(task.status) === TASK_STATUS.TODO
      ).length;

      const inProgress = assignedTasks.filter(
        (task) =>
          Number(task.status) === TASK_STATUS.IN_PROGRESS
      ).length;

      const completed = assignedTasks.filter(
        (task) =>
          Number(task.status) === TASK_STATUS.COMPLETED
      ).length;

      const total = assignedTasks.length;

      const progress =
        total === 0
          ? 0
          : Math.round((completed / total) * 100);

      return {
        ...member,
        total,
        todo,
        inProgress,
        completed,
        progress,
      };
    }).sort((a, b) => {
      return b.total - a.total;
    });
  }, [members, filteredTasks]);

  // ==========================================
  // 4. GENERAL STATISTICS
  // ==========================================

  const summary = useMemo(() => {
    const total = filteredTasks.length;

    const todo = filteredTasks.filter(
      (task) =>
        Number(task.status) === TASK_STATUS.TODO
    ).length;

    const inProgress = filteredTasks.filter(
      (task) =>
        Number(task.status) === TASK_STATUS.IN_PROGRESS
    ).length;

    const completed = filteredTasks.filter(
      (task) =>
        Number(task.status) === TASK_STATUS.COMPLETED
    ).length;

    return {
      total,
      todo,
      inProgress,
      completed,
    };
  }, [filteredTasks]);

  // ==========================================
  // 5. UNASSIGNED TASKS
  // ==========================================

  const unassignedCount = filteredTasks.filter(
    (task) =>
      !task.assignee ||
      task.assignee.toLowerCase() === ZERO_ADDRESS
  ).length;

  // ==========================================
  // 6. CHART DATA
  // ==========================================

  const maxTasks = Math.max(
    1,
    ...memberStatistics.map((member) => member.total)
  );

  // ==========================================
  // 7. RENDER
  // ==========================================

  if (!workspace) return null;

  if (
    !loading &&
    viewerRole !== WORKSPACE_ROLE.OWNER &&
    viewerRole !== WORKSPACE_ROLE.ADMIN
  ) {
    return null;
  }

  return (
    <section className="space-y-6">

      {/* HEADER */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Thống kê công việc theo thành viên
        </h2>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Theo dõi khối lượng và hiệu suất làm việc trong Workspace{" "}
          <span className="font-semibold">
            {workspace.name}
          </span>
        </p>
      </div>

      {loading && (
        <div className="rounded-xl bg-white p-6 text-center text-gray-500 shadow dark:bg-gray-800">
          Đang tải thống kê thành viên...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>

          {/* ==================================
              FILTERS
          ================================== */}

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <div className="mb-3">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Bộ lọc công việc
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Lọc dữ liệu thống kê theo trạng thái và độ ưu tiên.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">

              {/* FILTER STATUS */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Trạng thái
                </label>

                <select
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                >
                  <option value="all">
                    Tất cả trạng thái
                  </option>

                  <option value={TASK_STATUS.TODO}>
                    Todo
                  </option>

                  <option value={TASK_STATUS.IN_PROGRESS}>
                    In Progress
                  </option>

                  <option value={TASK_STATUS.COMPLETED}>
                    Completed
                  </option>
                </select>
              </div>

              {/* FILTER PRIORITY */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Mức độ ưu tiên
                </label>

                <select
                  value={filterPriority}
                  onChange={(e) =>
                    setFilterPriority(e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                >
                  <option value="all">
                    Tất cả mức độ
                  </option>

                  <option value={TASK_PRIORITY.LOW}>
                    Low
                  </option>

                  <option value={TASK_PRIORITY.MEDIUM}>
                    Medium
                  </option>

                  <option value={TASK_PRIORITY.HIGH}>
                    High
                  </option>
                </select>
              </div>

            </div>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("all");
                setFilterPriority("all");
              }}
              className="mt-4 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Xóa bộ lọc
            </button>
          </div>

          {/* ==================================
              GENERAL STATISTICS
          ================================== */}

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

            <StatCard
              label="Tổng công việc"
              value={summary.total}
              description="Theo bộ lọc hiện tại"
            />

            <StatCard
              label="Chưa thực hiện"
              value={summary.todo}
              description="Trạng thái Todo"
            />

            <StatCard
              label="Đang thực hiện"
              value={summary.inProgress}
              description="Trạng thái In Progress"
            />

            <StatCard
              label="Đã hoàn thành"
              value={summary.completed}
              description="Trạng thái Completed"
            />

          </div>

          {/* ==================================
              MEMBER PERFORMANCE CHART
          ================================== */}

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">

            <div className="mb-5">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Biểu đồ so sánh hiệu suất
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                So sánh tổng công việc và số công việc hoàn thành.
              </p>
            </div>

            {/* LEGEND */}
            <div className="mb-5 flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300">

              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-gray-300" />
                Tổng công việc
              </div>

              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-green-500" />
                Đã hoàn thành
              </div>

            </div>

            {memberStatistics.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Chưa có dữ liệu thành viên.
              </p>
            ) : (
              <div className="space-y-5">

                {memberStatistics.map((member) => {
                  const totalWidth =
                    (member.total / maxTasks) * 100;

                  const completedWidth =
                    member.total === 0
                      ? 0
                      : (member.completed / member.total) * 100;

                  return (
                    <div key={member.address}>

                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">

                        <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                          {shortenAddress(member.address)}
                        </span>

                        <span className="text-xs text-gray-500">
                          {member.completed}/{member.total} hoàn thành
                        </span>

                      </div>

                      <div className="h-5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">

                        <div
                          className="h-full overflow-hidden rounded-full bg-gray-300 transition-all duration-300 dark:bg-gray-500"
                          style={{
                            width: `${totalWidth}%`,
                          }}
                        >
                          <div
                            className="h-full rounded-full bg-green-500 transition-all duration-300"
                            style={{
                              width: `${completedWidth}%`,
                            }}
                          />
                        </div>

                      </div>

                      <div className="mt-1 text-right text-xs text-gray-500">
                        {member.progress}% hoàn thành
                      </div>

                    </div>
                  );
                })}

              </div>
            )}
          </div>

          {/* ==================================
              MEMBER DETAIL TABLE
          ================================== */}

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">

            <div className="border-b border-gray-200 p-4 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Chi tiết hiệu suất thành viên
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                {members.length} thành viên trong Workspace
              </p>
            </div>

            {memberStatistics.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Chưa có thành viên trong Workspace.
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">

                {memberStatistics.map((member) => (
                  <div
                    key={member.address}
                    className="space-y-4 p-4"
                  >

                    {/* MEMBER INFO */}
                    <div className="flex flex-wrap items-center justify-between gap-3">

                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {shortenAddress(member.address)}

                          {member.address.toLowerCase() ===
                            account?.toLowerCase() && (
                            <span className="ml-2 text-xs text-blue-500">
                              Bạn
                            </span>
                          )}
                        </p>

                        <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {ROLE_LABELS[member.role] || "Unknown"}
                        </span>
                      </div>

                      <div className="text-right">
                        <p className="text-xl font-bold text-gray-900 dark:text-white">
                          {member.progress}%
                        </p>

                        <p className="text-xs text-gray-500">
                          Hoàn thành
                        </p>
                      </div>

                    </div>

                    {/* PROGRESS */}
                    <ProgressBar value={member.progress} />

                    {/* TASK STATISTICS */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                      <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900">
                        <p className="text-xs text-gray-500">
                          Tổng công việc
                        </p>

                        <p className="mt-1 font-bold text-gray-900 dark:text-white">
                          {member.total}
                        </p>
                      </div>

                      <div className="rounded-lg bg-yellow-50 p-3 dark:bg-yellow-950">
                        <p className="text-xs text-yellow-700 dark:text-yellow-300">
                          Todo
                        </p>

                        <p className="mt-1 font-bold text-yellow-700 dark:text-yellow-300">
                          {member.todo}
                        </p>
                      </div>

                      <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-950">
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                          In Progress
                        </p>

                        <p className="mt-1 font-bold text-blue-700 dark:text-blue-300">
                          {member.inProgress}
                        </p>
                      </div>

                      <div className="rounded-lg bg-green-50 p-3 dark:bg-green-950">
                        <p className="text-xs text-green-700 dark:text-green-300">
                          Completed
                        </p>

                        <p className="mt-1 font-bold text-green-700 dark:text-green-300">
                          {member.completed}
                        </p>
                      </div>

                    </div>

                  </div>
                ))}

              </div>
            )}
          </div>

          {/* ==================================
              UNASSIGNED TASKS
          ================================== */}

          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-900 dark:bg-orange-950">

            <div className="flex items-center justify-between">

              <div>
                <p className="font-semibold text-orange-800 dark:text-orange-300">
                  Công việc chưa phân công
                </p>

                <p className="mt-1 text-sm text-orange-700 dark:text-orange-400">
                  Các task chưa được giao cho thành viên.
                </p>
              </div>

              <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                {unassignedCount}
              </p>

            </div>

          </div>

          {busy && (
            <p className="text-sm text-gray-500">
              Đang cập nhật dữ liệu công việc...
            </p>
          )}

        </>
      )}

    </section>
  );
}
