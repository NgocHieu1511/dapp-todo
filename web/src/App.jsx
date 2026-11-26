import { useState } from "react";
import { useTodo } from "./hooks/useTodo";
import TaskItem from "./components/TaskItem";
import "./App.css";

const short = (a) => a.slice(0, 6) + "..." + a.slice(-4);

export default function App() {
  const { account, tasks, status, busy, connect, addTask, toggleTask, deleteTask } =
    useTodo();
  const [text, setText] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const v = text.trim();
    if (!v || busy) return;
    setText("");
    addTask(v);
  };

  return (
    <div className="app">
      <h1>📝 To-Do List phi tập trung</h1>

      {account ? (
        <p className="account">Ví: {short(account)}</p>
      ) : (
        <button onClick={connect}>Kết nối MetaMask</button>
      )}

      {status && <p className="status">{status}</p>}

      {account && (
        <>
          <form onSubmit={submit} className="add">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập công việc..."
              maxLength={280}
              disabled={busy}
            />
            <button type="submit" disabled={busy || !text.trim()}>
              Thêm
            </button>
          </form>

          <ul>
            {tasks.map((t) => (
              <TaskItem
                key={t.id}
                task={t}
                busy={busy}
                onToggle={toggleTask}
                onDelete={deleteTask}
              />
            ))}
          </ul>

          {tasks.length === 0 && !busy && <p className="status">Chưa có công việc nào.</p>}
        </>
      )}
    </div>
  );
}