
import { useMemo } from "react";

import {
  TASK_STATUS,
} from "../hooks/useWorkspaceTask";

export default function WorkspaceDashboard({
  workspace,
  tasks = [],
  busy = false,
}) {
  // Không thống kê những task đã bị xóa
  const statistics = useMemo(() => {
    const activeTasks = tasks.filter(
      (task) => !task.deleted
    );

    const total = activeTasks.length;

    const todo = activeTasks.filter(
      (task) => Number(task.status) === TASK_STATUS.TODO
    ).length;

    const inProgress = activeTasks.filter(
      (task) => Number(task.status) === TASK_STATUS.IN_PROGRESS
    ).length;

    const completed = activeTasks.filter(
      (task) => Number(task.status) === TASK_STATUS.COMPLETED
    ).length;

    const progress =
      total === 0
        ? 0
        : Math.round((completed / total) * 100);

    return {
      total,
      todo,
      inProgress,
      completed,
      progress,
    };
  }, [tasks]);

  if (!workspace) return null;

  const cards = [
    {
      title: "Tổng công việc",
      value: statistics.total,
      description: "Tất cả công việc",
      icon: "📋",
      color: "blue",
      background: "bg-blue-50",
      text: "text-blue-700",
    },
    {
      title: "Chưa bắt đầu",
      value: statistics.todo,
      description: "Đang chờ thực hiện",
      icon: "📝",
      color: "gray",
      background: "bg-gray-100",
      text: "text-gray-700",
    },
    {
      title: "Đang thực hiện",
      value: statistics.inProgress,
      description: "Đang được xử lý",
      icon: "⚡",
      color: "amber",
      background: "bg-amber-50",
      text: "text-amber-700",
    },
    {
      title: "Hoàn thành",
      value: statistics.completed,
      description: "Đã hoàn thành",
      icon: "✅",
      color: "green",
      background: "bg-green-50",
      text: "text-green-700",
    },
  ];

  return (
    <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

      {/* HEADER */}
      <div>
        <h2 className="text-xl font-bold text-gray-800">
          Dashboard Workspace
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Thống kê tình trạng công việc trong{" "}
          <span className="font-semibold text-gray-700">
            {workspace.name}
          </span>
        </p>
      </div>

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className={`rounded-xl border border-gray-100 p-4 ${card.background}`}
          >
            <div className="flex items-center justify-between">
              <p className={`text-sm font-medium ${card.text}`}>
                {card.title}
              </p>

              <span className="text-2xl">
                {card.icon}
              </span>
            </div>

            <p className={`mt-3 text-3xl font-bold ${card.text}`}>
              {card.value}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* PROGRESS */}
      <div className="rounded-xl border border-gray-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-800">
              Tiến độ hoàn thành
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Tỷ lệ công việc đã hoàn thành trên tổng số công việc
            </p>
          </div>

          <span className="text-3xl font-bold text-green-600">
            {statistics.progress}%
          </span>
        </div>

        {/* PROGRESS BAR */}
        <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-green-500 transition-all duration-500"
            style={{
              width: `${statistics.progress}%`,
            }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-gray-500">
            {statistics.completed} / {statistics.total} công việc hoàn thành
          </span>

          <span className="font-medium text-green-600">
            {statistics.total - statistics.completed} công việc còn lại
          </span>
        </div>
      </div>

      {/* STATUS DISTRIBUTION */}
      <div className="rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-800">
          Phân bố trạng thái công việc
        </h3>

        <div className="mt-4 space-y-4">
          {/* TODO */}
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-gray-600">
                Chưa bắt đầu
              </span>

              <span className="font-medium text-gray-700">
                {statistics.todo} công việc
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-gray-400 transition-all duration-500"
                style={{
                  width: `${
                    statistics.total
                      ? (statistics.todo / statistics.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* IN PROGRESS */}
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-amber-700">
                Đang thực hiện
              </span>

              <span className="font-medium text-gray-700">
                {statistics.inProgress} công việc
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-500"
                style={{
                  width: `${
                    statistics.total
                      ? (statistics.inProgress / statistics.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* COMPLETED */}
          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-green-700">
                Hoàn thành
              </span>

              <span className="font-medium text-gray-700">
                {statistics.completed} công việc
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-green-500 transition-all duration-500"
                style={{
                  width: `${
                    statistics.total
                      ? (statistics.completed / statistics.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* EMPTY STATE */}
      {statistics.total === 0 && (
        <div className="rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
          Workspace chưa có công việc nào để thống kê.
        </div>
      )}

      {busy && (
        <p className="text-xs text-gray-400">
          Đang cập nhật dữ liệu công việc...
        </p>
      )}
    </section>
  );
}
