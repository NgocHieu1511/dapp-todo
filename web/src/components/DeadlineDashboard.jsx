
import { useEffect, useMemo, useState } from "react";

import {
  getDeadlineInfo,
  formatDeadline,
  formatRemainingTime,
  DEADLINE_STATUS,
} from "../utils/deadline";

import { TASK_STATUS } from "../hooks/useWorkspaceTask";

const formatDate = (timestamp) => {
  return formatDeadline(timestamp);
};

function StatCard({ title, value, description, color }) {
  const colors = {
    red: "border-red-200 bg-red-50 text-red-700",
    orange: "border-orange-200 bg-orange-50 text-orange-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    green: "border-green-200 bg-green-50 text-green-700",
    gray: "border-gray-200 bg-gray-50 text-gray-700",
  };

  return (
    <div
      className={`rounded-xl border p-4 ${colors[color] || colors.gray}`}
    >
      <p className="text-sm font-medium opacity-80">{title}</p>

      <p className="mt-2 text-3xl font-bold">{value}</p>

      <p className="mt-1 text-xs opacity-75">{description}</p>
    </div>
  );
}

function TaskDeadlineItem({ task, now }) {
  const info = getDeadlineInfo(task, now);

  const isOverdue = info.type === DEADLINE_STATUS.OVERDUE;

  return (
    <div
      className={`rounded-lg border p-3 ${
        isOverdue
          ? "border-red-200 bg-red-50/50"
          : "border-orange-200 bg-orange-50/50"
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h4 className="break-words font-semibold text-gray-800">
            {task.content}
          </h4>

          <p className="mt-1 text-xs text-gray-500">
            Người thực hiện:{" "}
            <span className="break-all font-mono">
              {task.assignee}
            </span>
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Hạn hoàn thành: {formatDate(task.deadline)}
          </p>
        </div>

        <div className="shrink-0">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
              isOverdue
                ? "bg-red-100 text-red-700"
                : "bg-orange-100 text-orange-700"
            }`}
          >
            {info.label}
          </span>

          <p
            className={`mt-1 text-right text-xs font-medium ${
              isOverdue ? "text-red-600" : "text-orange-600"
            }`}
          >
            {formatRemainingTime(info.remainingSeconds)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function DeadlineDashboard({
  workspace,
  tasks = [],
  busy = false,
}) {
  // Cập nhật thời gian mỗi phút để deadline thay đổi tự động.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60 * 1000);

    return () => clearInterval(timer);
  }, []);

  // Chỉ lấy Task chưa bị xóa.
  const activeTasks = useMemo(
    () => tasks.filter((task) => !task.deleted),
    [tasks]
  );

  // Phân loại Task theo deadline.
  const statistics = useMemo(() => {
    const result = {
      overdue: [],
      dueSoon: [],
      onTrack: [],
      completed: [],
      noDeadline: [],
    };

    activeTasks.forEach((task) => {
      const info = getDeadlineInfo(task, now);

      switch (info.type) {
        case DEADLINE_STATUS.OVERDUE:
          result.overdue.push(task);
          break;

        case DEADLINE_STATUS.DUE_SOON:
          result.dueSoon.push(task);
          break;

        case DEADLINE_STATUS.ON_TRACK:
          result.onTrack.push(task);
          break;

        case DEADLINE_STATUS.COMPLETED:
          result.completed.push(task);
          break;

        case DEADLINE_STATUS.NO_DEADLINE:
          result.noDeadline.push(task);
          break;

        default:
          break;
      }
    });

    // Sắp xếp Task có deadline gần nhất lên đầu.
    result.overdue.sort(
      (a, b) => a.deadline - b.deadline
    );

    result.dueSoon.sort(
      (a, b) => a.deadline - b.deadline
    );

    return result;
  }, [activeTasks, now]);

  const totalTasks = activeTasks.length;

  const completedPercent =
    totalTasks > 0
      ? Math.round(
          (statistics.completed.length / totalTasks) * 100
        )
      : 0;

  if (!workspace) return null;

  return (
    <section className="mt-6 space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Deadline Dashboard
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Theo dõi thời hạn công việc trong {workspace.name}.
          </p>
        </div>

        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-600">
          {totalTasks} công việc
        </span>
      </div>

      {busy && (
        <p className="rounded-lg bg-blue-50 px-4 py-2 text-sm text-blue-700">
          Đang cập nhật dữ liệu công việc...
        </p>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Công việc quá hạn"
          value={statistics.overdue.length}
          description="Chưa hoàn thành và đã quá deadline"
          color="red"
        />

        <StatCard
          title="Sắp đến hạn"
          value={statistics.dueSoon.length}
          description="Còn tối đa 3 ngày"
          color="orange"
        />

        <StatCard
          title="Còn thời gian"
          value={statistics.onTrack.length}
          description="Còn hơn 3 ngày"
          color="blue"
        />

        <StatCard
          title="Đã hoàn thành"
          value={statistics.completed.length}
          description="Task có trạng thái Completed"
          color="green"
        />
      </div>

      {/* COMPLETION PROGRESS */}
      <div className="rounded-xl border border-gray-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-semibold text-gray-800">
              Tiến độ hoàn thành công việc
            </h4>

            <p className="mt-1 text-xs text-gray-500">
              Tỷ lệ Task đã hoàn thành trên tổng số Task.
            </p>
          </div>

          <span className="text-xl font-bold text-green-600">
            {completedPercent}%
          </span>
        </div>

        <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-green-500 transition-all duration-300"
            style={{ width: `${completedPercent}%` }}
          />
        </div>

        <p className="mt-2 text-xs text-gray-500">
          {statistics.completed.length} / {totalTasks} công việc đã hoàn thành
        </p>
      </div>

      {/* OVERDUE TASKS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-gray-800">
            <span className="text-red-600">●</span> Công việc quá hạn
          </h4>

          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
            {statistics.overdue.length}
          </span>
        </div>

        {statistics.overdue.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
            Không có công việc nào quá hạn.
          </p>
        ) : (
          <div className="space-y-2">
            {statistics.overdue.map((task) => (
              <TaskDeadlineItem
                key={task.id}
                task={task}
                now={now}
              />
            ))}
          </div>
        )}
      </div>

      {/* DUE SOON TASKS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-gray-800">
            <span className="text-orange-500">●</span> Sắp đến hạn
          </h4>

          <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700">
            {statistics.dueSoon.length}
          </span>
        </div>

        {statistics.dueSoon.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
            Không có công việc nào sắp đến hạn.
          </p>
        ) : (
          <div className="space-y-2">
            {statistics.dueSoon.map((task) => (
              <TaskDeadlineItem
                key={task.id}
                task={task}
                now={now}
              />
            ))}
          </div>
        )}
      </div>

      {/* OTHER INFORMATION */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-sm text-gray-500">
            Chưa đặt deadline
          </p>

          <p className="mt-1 text-xl font-bold text-gray-700">
            {statistics.noDeadline.length}
          </p>
        </div>

        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-sm text-gray-500">
            Tổng số công việc đang theo dõi
          </p>

          <p className="mt-1 text-xl font-bold text-gray-700">
            {statistics.overdue.length +
              statistics.dueSoon.length +
              statistics.onTrack.length}
          </p>
        </div>
      </div>

      {/* NOTE */}
      <p className="text-xs text-gray-400">
        Thống kê được tính từ dữ liệu Task hiện tại trên Smart Contract.
        Tỷ lệ hoàn thành đúng hạn sẽ được bổ sung khi có dữ liệu
        thời điểm hoàn thành thực tế.
      </p>
    </section>
  );
}
