
const DAY_SECONDS = 24 * 60 * 60;
const THREE_DAYS_SECONDS = 3 * DAY_SECONDS;

export const DEADLINE_STATUS = {
  NO_DEADLINE: "no_deadline",
  COMPLETED: "completed",
  OVERDUE: "overdue",
  DUE_SOON: "due_soon",
  ON_TRACK: "on_track",
};

// Phân loại deadline của một Task
export function getDeadlineInfo(task, now = Date.now()) {
  const deadline = Number(task?.deadline || 0);
  const status = Number(task?.status);

  // Không có deadline
  if (deadline === 0) {
    return {
      type: DEADLINE_STATUS.NO_DEADLINE,
      label: "Không có thời hạn",
      remainingSeconds: null,
    };
  }

  // Đã hoàn thành
  if (status === 2) {
    return {
      type: DEADLINE_STATUS.COMPLETED,
      label: "Đã hoàn thành",
      remainingSeconds: null,
    };
  }

  // Chuyển thời gian hiện tại sang giây
  const nowSeconds = Math.floor(now / 1000);

  const remainingSeconds = deadline - nowSeconds;

  // Đã quá deadline
  if (remainingSeconds < 0) {
    return {
      type: DEADLINE_STATUS.OVERDUE,
      label: "Quá hạn",
      remainingSeconds,
    };
  }

  // Còn tối đa 3 ngày
  if (remainingSeconds <= THREE_DAYS_SECONDS) {
    return {
      type: DEADLINE_STATUS.DUE_SOON,
      label: "Sắp đến hạn",
      remainingSeconds,
    };
  }

  // Còn nhiều thời gian
  return {
    type: DEADLINE_STATUS.ON_TRACK,
    label: "Còn thời gian",
    remainingSeconds,
  };
}

// Định dạng deadline để hiển thị
export function formatDeadline(deadline) {
  if (!deadline || Number(deadline) === 0) {
    return "Không có thời hạn";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(Number(deadline) * 1000));
}

// Hiển thị thời gian còn lại
export function formatRemainingTime(seconds) {
  if (seconds === null || seconds === undefined) {
    return "";
  }

  const absoluteSeconds = Math.abs(seconds);

  const days = Math.floor(absoluteSeconds / DAY_SECONDS);
  const hours = Math.floor(
    (absoluteSeconds % DAY_SECONDS) / 3600
  );

  if (seconds < 0) {
    return days > 0
      ? `Quá hạn ${days} ngày`
      : `Quá hạn ${hours} giờ`;
  }

  if (days > 0) {
    return `Còn ${days} ngày`;
  }

  if (hours > 0) {
    return `Còn ${hours} giờ`;
  }

  const minutes = Math.floor(
    (absoluteSeconds % 3600) / 60
  );

  return minutes > 0
    ? `Còn ${minutes} phút`
    : "Đến hạn ngay";
}
