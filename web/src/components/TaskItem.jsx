export default function TaskItem({ task, busy, onToggle, onDelete }) {
  return (
    <li className="task">
      <input
        type="checkbox"
        checked={task.completed}
        disabled={busy}
        onChange={() => onToggle(task.id)}
      />
      {/* React tự escape nội dung nên an toàn trước XSS */}
      <span className={task.completed ? "done" : ""}>{task.content}</span>
      <button disabled={busy} onClick={() => onDelete(task.id)}>
        Xóa
      </button>
    </li>
  );
}