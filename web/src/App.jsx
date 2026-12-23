import { useState } from "react";
import { useTodo } from "./hooks/useTodo";
import TaskItem from "./components/TaskItem";

const short = (a) => a.slice(0, 6) + "..." + a.slice(-4);

export default function App() {
  const { account, tasks, status, busy, connect, addTask, updateTask, toggleTask, deleteTask } =
    useTodo();
  const [text, setText] = useState("");
  const [validationStatus, setValidationStatus] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const v = text.trim();
    if (!v || busy) return;
    if (Array.from(v).length > 280) {
      setValidationStatus("Nội dung không được vượt quá 280 ký tự.");
      return;
    }
    setValidationStatus("");
    const added = await addTask(v);
    if (added) setText("");
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="mb-6 text-center text-2xl font-bold text-gray-800">
          📝 To-Do List phi tập trung
        </h1>

        {account ? (
          <p className="mb-4 text-center">
            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 font-mono text-sm text-blue-700">
              Ví: {short(account)}
            </span>
          </p>
        ) : (
          <div className="mb-4 flex justify-center">
            <button
              type="button"
              onClick={connect}
              className="rounded-lg bg-orange-500 px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-2"
            >
              Kết nối MetaMask
            </button>
          </div>
        )}

        {(validationStatus || status) && (
          <p
            role="status"
            className="mb-4 rounded-lg bg-amber-50 px-4 py-2 text-center text-sm text-amber-800"
          >
            {validationStatus || status}
          </p>
        )}

        {account && (
          <>
            <form onSubmit={submit} className="mb-6 flex gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Nhập công việc..."
                disabled={busy}
                className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-800 placeholder-gray-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
              />
              <button
                type="submit"
                disabled={busy || !text.trim()}
                className="shrink-0 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Thêm
              </button>
            </form>

            <ul className="space-y-2">
              {tasks.map((t) => (
                <TaskItem
                  key={t.id}
                  task={t}
                  busy={busy}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                  onEdit={updateTask}
                />
              ))}
            </ul>

            {tasks.length === 0 && !busy && (
              <p className="mt-6 text-center text-sm text-gray-500">
                Chưa có công việc nào.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}