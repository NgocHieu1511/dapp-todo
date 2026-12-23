import { useState } from "react";

export default function TaskItem({ task, busy, onToggle, onDelete, onEdit }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.content);
  const [error, setError] = useState("");

  const startEditing = () => {
    setDraft(task.content);
    setError("");
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(task.content);
    setError("");
    setEditing(false);
  };

  const save = async () => {
    const content = draft.trim();
    if (!content) {
      setError("Nội dung không được để trống.");
      return;
    }
    if (Array.from(content).length > 280) {
      setError("Nội dung không được vượt quá 280 ký tự.");
      return;
    }

    setError("");
    const updated = await onEdit(task.id, content);
    if (updated) setEditing(false);
  };

  return (
    <li className="rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm transition hover:shadow-md">
      {editing ? (
        <div className="space-y-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={busy}
            autoFocus
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={cancelEditing} disabled={busy} className="rounded-md px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50">
              Hủy
            </button>
            <button type="button" onClick={save} disabled={busy || !draft.trim()} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              Lưu
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={task.completed}
              disabled={busy}
              onChange={() => onToggle(task.id)}
              className="h-5 w-5 shrink-0 cursor-pointer rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <span className={`break-words [overflow-wrap:anywhere] ${task.completed ? "text-gray-400 line-through" : "text-gray-800"}`}>
              {task.content}
            </span>
          </label>
          <button type="button" disabled={busy} onClick={startEditing} className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50">
            Sửa
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(task.id)}
            aria-label={`Xóa công việc: ${task.content}`}
            className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Xóa
          </button>
        </div>
      )}
    </li>
  );
}