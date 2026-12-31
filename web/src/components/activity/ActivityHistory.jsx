
import { useMemo, useState } from "react";

// ==========================================
// 1. ACTION LABELS
// ==========================================

const ACTION_LABELS = {
  1: "Đã tạo Workspace",
  2: "Đã đổi tên Workspace",
  3: "Đã thêm thành viên",
  4: "Đã xóa thành viên",
  5: "Đã rời Workspace",
  6: "Đã thay đổi quyền thành viên",
  7: "Đã chuyển quyền sở hữu",
  8: "Đã tạo công việc",
  9: "Đã cập nhật công việc",
  10: "Đã giao công việc",
  11: "Đã thay đổi trạng thái công việc",
  12: "Đã xóa công việc",
};

// ==========================================
// 2. HELPER FUNCTIONS
// ==========================================

const shortenAddress = (address) => {
  if (!address) return "Không xác định";

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

const formatDate = (timestamp) => {
  if (!timestamp) return "Không xác định";

  return new Date(timestamp * 1000).toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "medium",
  });
};

const getActionIcon = (action) => {
  if (action === 1 || action === 8) return "➕";

  if (action === 2 || action === 9) return "✏️";

  if (action === 3) return "👤";

  if (action === 4 || action === 5) return "🚪";

  if (action === 6 || action === 7) return "🔐";

  if (action === 10) return "📌";

  if (action === 11) return "🔄";

  if (action === 12) return "🗑️";

  return "📋";
};

// ==========================================
// 3. ACTIVITY HISTORY COMPONENT
// ==========================================

function ActivityHistory({
  activities = [],
  loading,
  error,
  onRefresh,
}) {
  // ==========================================
  // FILTER STATES
  // ==========================================

  // Lọc theo loại hoạt động
  const [selectedAction, setSelectedAction] = useState("all");

  // Lọc theo thành viên thực hiện
  const [selectedMember, setSelectedMember] = useState("all");

  // Lọc theo ngày bắt đầu
  const [startDate, setStartDate] = useState("");

  // Lọc theo ngày kết thúc
  const [endDate, setEndDate] = useState("");

  // ==========================================
  // 4. GET UNIQUE MEMBERS
  // ==========================================

  const members = useMemo(() => {
    const uniqueMembers = new Map();

    activities.forEach((activity) => {
      if (activity.actor) {
        const address = activity.actor.toLowerCase();

        if (!uniqueMembers.has(address)) {
          uniqueMembers.set(address, activity.actor);
        }
      }
    });

    return Array.from(uniqueMembers.values()).sort((a, b) =>
      a.toLowerCase().localeCompare(b.toLowerCase())
    );
  }, [activities]);

  // ==========================================
  // 5. FILTER ACTIVITIES
  // ==========================================

  const filteredActivities = useMemo(() => {
    // Ngày bắt đầu không được lớn hơn ngày kết thúc
    if (startDate && endDate && startDate > endDate) {
      return [];
    }

    return activities.filter((activity) => {
      // ------------------------------
      // FILTER BY ACTION
      // ------------------------------

      if (
        selectedAction !== "all" &&
        activity.action !== Number(selectedAction)
      ) {
        return false;
      }

      // ------------------------------
      // FILTER BY MEMBER
      // ------------------------------

      if (
        selectedMember !== "all" &&
        activity.actor?.toLowerCase() !== selectedMember.toLowerCase()
      ) {
        return false;
      }

      // ------------------------------
      // FILTER BY START DATE
      // ------------------------------

      if (startDate) {
        const startTimestamp =
          new Date(`${startDate}T00:00:00`).getTime() / 1000;

        if (activity.timestamp < startTimestamp) {
          return false;
        }
      }

      // ------------------------------
      // FILTER BY END DATE
      // ------------------------------

      if (endDate) {
        const endTimestamp =
          new Date(`${endDate}T23:59:59.999`).getTime() / 1000;

        if (activity.timestamp > endTimestamp) {
          return false;
        }
      }

      return true;
    });
  }, [
    activities,
    selectedAction,
    selectedMember,
    startDate,
    endDate,
  ]);

  // ==========================================
  // 6. RESET FILTERS
  // ==========================================

  const handleResetFilters = () => {
    setSelectedAction("all");
    setSelectedMember("all");
    setStartDate("");
    setEndDate("");
  };

  // ==========================================
  // 7. CHECK FILTER VALIDITY
  // ==========================================

  const invalidDateRange =
    startDate && endDate && startDate > endDate;

  const hasActiveFilters =
    selectedAction !== "all" ||
    selectedMember !== "all" ||
    startDate !== "" ||
    endDate !== "";

  // ==========================================
  // 8. RENDER
  // ==========================================

  return (
    <section className="rounded-xl bg-white p-6 shadow">

      {/* ================================== */}
      {/* HEADER */}
      {/* ================================== */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Activity History
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Lịch sử hoạt động của Workspace được lưu trên Blockchain.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Đang tải..." : "Làm mới"}
        </button>

      </div>

      {/* ================================== */}
      {/* FILTER SECTION */}
      {/* ================================== */}

      <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4">

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">

          <div className="flex items-center gap-2">
            <span className="text-lg">🔎</span>

            <h3 className="font-semibold text-gray-800">
              Bộ lọc hoạt động
            </h3>
          </div>

          <button
            onClick={handleResetFilters}
            disabled={!hasActiveFilters}
            className="text-sm font-medium text-blue-600 transition hover:text-blue-800 disabled:cursor-not-allowed disabled:text-gray-400"
          >
            Đặt lại bộ lọc
          </button>

        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

          {/* FILTER BY ACTION */}
          <div>
            <label
              htmlFor="activity-action"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Loại hoạt động
            </label>

            <select
              id="activity-action"
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">
                Tất cả hoạt động
              </option>

              {Object.entries(ACTION_LABELS).map(([action, label]) => (
                <option key={action} value={action}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* FILTER BY MEMBER */}
          <div>
            <label
              htmlFor="activity-member"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Thành viên thực hiện
            </label>

            <select
              id="activity-member"
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">
                Tất cả thành viên
              </option>

              {members.map((member) => (
                <option
                  key={member.toLowerCase()}
                  value={member}
                >
                  {shortenAddress(member)}
                </option>
              ))}
            </select>
          </div>

          {/* FILTER BY START DATE */}
          <div>
            <label
              htmlFor="activity-start-date"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Từ ngày
            </label>

            <input
              id="activity-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* FILTER BY END DATE */}
          <div>
            <label
              htmlFor="activity-end-date"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Đến ngày
            </label>

            <input
              id="activity-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

        </div>

        {/* INVALID DATE RANGE */}
        {invalidDateRange && (
          <p className="mt-3 text-sm text-red-600">
            Ngày bắt đầu không được lớn hơn ngày kết thúc.
          </p>
        )}

        {/* FILTER RESULT COUNT */}
        <div className="mt-4 border-t border-gray-200 pt-3">

          <p className="text-sm text-gray-600">
            Tìm thấy{" "}
            <span className="font-semibold text-blue-600">
              {filteredActivities.length}
            </span>{" "}
            / {activities.length} hoạt động
          </p>

        </div>

      </div>

      {/* ================================== */}
      {/* ERROR */}
      {/* ================================== */}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ================================== */}
      {/* LOADING */}
      {/* ================================== */}

      {loading && activities.length === 0 && (
        <div className="py-10 text-center text-gray-500">
          Đang tải lịch sử hoạt động...
        </div>
      )}

      {/* ================================== */}
      {/* EMPTY DATA */}
      {/* ================================== */}

      {!loading && !error && activities.length === 0 && (
        <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">

          <p className="font-medium text-gray-500">
            Chưa có hoạt động nào
          </p>

          <p className="mt-1 text-sm text-gray-400">
            Các hoạt động mới sẽ xuất hiện tại đây.
          </p>

        </div>
      )}

      {/* ================================== */}
      {/* NO FILTER RESULTS */}
      {/* ================================== */}

      {!loading &&
        !error &&
        activities.length > 0 &&
        filteredActivities.length === 0 && (
          <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">

            <p className="font-medium text-gray-500">
              Không tìm thấy hoạt động phù hợp
            </p>

            <p className="mt-1 text-sm text-gray-400">
              Hãy thay đổi điều kiện lọc hoặc đặt lại bộ lọc.
            </p>

            <button
              onClick={handleResetFilters}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Xóa bộ lọc
            </button>

          </div>
        )}

      {/* ================================== */}
      {/* ACTIVITY LIST */}
      {/* ================================== */}

      {filteredActivities.length > 0 && (
        <div className="space-y-4">

          {filteredActivities.map((activity) => (
            <div
              key={`${activity.transactionHash}-${activity.logIndex}`}
              className="flex gap-4 border-b border-gray-100 pb-4 last:border-0 last:pb-0"
            >

              {/* ICON */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg">
                {getActionIcon(activity.action)}
              </div>

              {/* CONTENT */}
              <div className="min-w-0 flex-1">

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <p className="font-semibold text-gray-800">
                    {ACTION_LABELS[activity.action] ||
                      "Hoạt động khác"}
                  </p>

                  <span className="text-xs text-gray-400">
                    {formatDate(activity.timestamp)}
                  </span>

                </div>

                {/* ACTOR */}
                <p className="mt-1 text-sm text-gray-600">
                  Người thực hiện:{" "}
                  <span className="font-medium text-gray-800">
                    {shortenAddress(activity.actor)}
                  </span>
                </p>

                {/* DETAILS */}
                {activity.details && (
                  <p className="mt-1 break-words text-sm text-gray-500">
                    {activity.details}
                  </p>
                )}

                {/* TARGET */}
                {activity.targetType === 3 && (
                  <p className="mt-1 text-xs text-gray-400">
                    Task ID: {activity.targetId}
                  </p>
                )}

                {activity.targetType === 2 && (
                  <p className="mt-1 text-xs text-gray-400">
                    Thành viên liên quan:{" "}
                    {shortenAddress(activity.subject)}
                  </p>
                )}

                {/* BLOCK NUMBER */}
                <p className="mt-1 text-xs text-gray-400">
                  Block: {activity.blockNumber}
                </p>

                {/* TRANSACTION LINK */}
                <a
                  href={`https://sepolia.etherscan.io/tx/${activity.transactionHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-medium text-blue-600 hover:underline"
                >
                  Xem giao dịch trên Etherscan ↗
                </a>

              </div>

            </div>
          ))}

        </div>
      )}

      {/* ================================== */}
      {/* FOOTER COUNT */}
      {/* ================================== */}

      {filteredActivities.length > 0 && (
        <p className="mt-5 text-right text-xs text-gray-400">
          Đang hiển thị {filteredActivities.length} hoạt động
        </p>
      )}

    </section>
  );
}

export default ActivityHistory;
