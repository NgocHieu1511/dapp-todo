import { useState } from "react";

const getNotificationIcon = (type) => {
  switch (type) {
    case "assigned":
      return "👤";
    case "status":
      return "🔄";
    case "deadline":
      return "⏰";
    case "overdue":
      return "⚠️";
    default:
      return "🔔";
  }
};

const getNotificationColor = (type) => {
  switch (type) {
    case "assigned":
      return "bg-blue-50 border-blue-200";
    case "status":
      return "bg-green-50 border-green-200";
    case "deadline":
      return "bg-yellow-50 border-yellow-200";
    case "overdue":
      return "bg-red-50 border-red-200";
    default:
      return "bg-gray-50 border-gray-200";
  }
};

const formatTime = (timestamp) => {
  if (!timestamp) return "";

  return new Date(timestamp).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function NotificationCenter({
  notifications = [],
  unreadCount = 0,
  loading = false,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-gray-800 text-xl transition hover:bg-gray-700"
        title="Thông báo"
      >
        🔔

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown */}
      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Đóng thông báo"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute right-0 z-50 mt-3 w-[min(90vw,420px)] overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-900 shadow-2xl">

            {/* Header */}
            <div className="flex items-center justify-between border-b px-4 py-4">
              <div>
                <h3 className="font-bold">
                  Thông báo
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {unreadCount} thông báo chưa đọc
                </p>
              </div>

              <button
                type="button"
                onClick={onMarkAllAsRead}
                disabled={unreadCount === 0}
                className="text-xs font-medium text-blue-600 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Đánh dấu tất cả đã đọc
              </button>
            </div>

            {/* Notification List */}
            <div className="max-h-[450px] overflow-y-auto">

              {loading && (
                <div className="border-b px-4 py-3 text-center text-xs text-gray-500">
                  Đang đồng bộ thông báo...
                </div>
              )}

              {notifications.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <div className="text-4xl">🔔</div>

                  <p className="mt-3 font-medium text-gray-700">
                    Chưa có thông báo
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Các thông báo công việc sẽ xuất hiện tại đây.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`border-l-4 p-4 transition hover:bg-gray-50 ${
                        notification.read
                          ? "border-transparent bg-white"
                          : getNotificationColor(notification.type)
                      }`}
                    >
                      <div className="flex items-start gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xl shadow-sm">
                          {getNotificationIcon(notification.type)}
                        </div>

                        <div className="min-w-0 flex-1">

                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold">
                              {notification.title}
                            </h4>

                            {!notification.read && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                            )}
                          </div>

                          <p className="mt-1 text-sm text-gray-600">
                            {notification.message}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                            <span>
                              {formatTime(notification.timestamp)}
                            </span>

                            {notification.taskId !== undefined && (
                              <span>
                                Task #{notification.taskId}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex items-center gap-3">
                            {!notification.read && (
                              <button
                                type="button"
                                onClick={() =>
                                  onMarkAsRead?.(notification.id)
                                }
                                className="text-xs font-medium text-blue-600 hover:underline"
                              >
                                Đánh dấu đã đọc
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                onDelete?.(notification.id)
                              }
                              className="text-xs text-red-500 hover:underline"
                            >
                              Xóa
                            </button>
                          </div>

                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t bg-gray-50 px-4 py-3 text-center">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-sm font-medium text-gray-600 hover:text-gray-900"
              >
                Đóng
              </button>
            </div>

          </div>
        </>
      )}
    </div>
  );
}

export default NotificationCenter;