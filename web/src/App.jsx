
import { useState, useEffect } from "react";

import useWallet from "./hooks/useWallet";
import { useTodo } from "./hooks/useTodo";
import { useWorkspace } from "./hooks/useWorkspace";
import { useWorkspaceTask } from "./hooks/useWorkspaceTask";
import { useActivityHistory } from "./hooks/useActivityHistory";
import { useNotifications } from "./hooks/useNotifications";

import TaskItem from "./components/TaskItem";
import WorkspaceManager from "./components/WorkspaceManager";
import WorkspaceTasks from "./components/WorkspaceTasks";
import WorkspaceDashboard from "./components/WorkspaceDashboard";
import WorkspaceMemberDashboard from "./components/WorkspaceMemberDashboard";
import DeadlineDashboard from "./components/DeadlineDashboard";
import ActivityHistory from "./components/activity/ActivityHistory";
import NotificationCenter from "./components/notifications/NotificationCenter";

function App() {
  // ==========================================
  // 1. WALLET
  // ==========================================

  const {
    account,
    provider,
    signer,
    isConnected,
    isCorrectNetwork,
    connectWallet,
    disconnectWallet,
    switchNetwork,
    error: walletError,
  } = useWallet();

  // ==========================================
  // 2. PERSONAL TODO
  // ==========================================

  const {
    tasks,
    status,
    busy,
    loadTasks,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
  } = useTodo({
    account,
    signer,
    isConnected,
    isCorrectNetwork,
  });

  const [newTask, setNewTask] = useState("");

  // ==========================================
  // 3. WORKSPACE MANAGEMENT
  // ==========================================

  const {
    workspaces,
    status: workspaceStatus,
    busy: workspaceBusy,

    loadWorkspaces,
    getWorkspaceDetails,
    getMemberRole,
    isMember,
    getMemberCount,
    getMembers,

    createWorkspace,
    addMember,
    updateMemberRole,
    removeMember,
    leaveWorkspace,
    updateWorkspaceName,
    transferOwnership,
  } = useWorkspace({
    account,
    signer,
    isConnected,
    isCorrectNetwork,
  });

  const [selectedWorkspace, setSelectedWorkspace] = useState(null);

  // ==========================================
  // 4. WORKSPACE TASK MANAGEMENT
  // ==========================================

  const {
    tasks: workspaceTasks,
    status: workspaceTaskStatus,
    busy: workspaceTaskBusy,

    loadTasks: loadWorkspaceTasks,
    getTask,
    getTaskCount,

    createTask: createWorkspaceTask,
    updateTask: updateWorkspaceTask,
    assignTask: assignWorkspaceTask,
    updateTaskStatus: updateWorkspaceTaskStatus,
    deleteTask: deleteWorkspaceTask,
  } = useWorkspaceTask({
    account,
    signer,
    isConnected,
    isCorrectNetwork,
  });

  // ==========================================
  // 5. ACTIVITY HISTORY
  // ==========================================

  const {
    activities,
    loading: activityLoading,
    error: activityError,
    loadActivities,
  } = useActivityHistory({
    provider,
    workspaceId: selectedWorkspace?.id,
    isConnected,
    isCorrectNetwork,
  });

  // ==========================================
  // 6. NOTIFICATION SYSTEM
  // ==========================================

  const {
    notifications,
    unreadCount,
    loading: notificationLoading,

    loadEventNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications({
    provider,
    account,
    workspaceId: selectedWorkspace?.id,
    tasks: workspaceTasks,
    isConnected,
    isCorrectNetwork,
  });

  // ==========================================
  // 7. LOAD DATA WHEN WALLET CONNECTS
  // ==========================================

  useEffect(() => {
    if (!isConnected || !isCorrectNetwork || !account) {
      return;
    }

    loadTasks();
    loadWorkspaces();
  }, [
    isConnected,
    isCorrectNetwork,
    account,
    loadTasks,
    loadWorkspaces,
  ]);

  // ==========================================
  // 8. LOAD WORKSPACE TASKS WHEN SELECTED
  // ==========================================

  useEffect(() => {
    if (
      !selectedWorkspace ||
      selectedWorkspace.id === undefined ||
      selectedWorkspace.id === null ||
      !isConnected ||
      !isCorrectNetwork
    ) {
      return;
    }

    loadWorkspaceTasks(selectedWorkspace.id);
  }, [
    selectedWorkspace,
    isConnected,
    isCorrectNetwork,
    loadWorkspaceTasks,
  ]);

  // ==========================================
  // 9. RESET SELECTED WORKSPACE WHEN WALLET CHANGES
  // ==========================================

  useEffect(() => {
    setSelectedWorkspace(null);
  }, [account]);

  // ==========================================
  // 10. PERSONAL TODO HANDLERS
  // ==========================================

  const handleAddTask = async (e) => {
    e.preventDefault();

    const content = newTask.trim();

    if (!content) {
      return;
    }

    const result = await addTask(content);

    if (result !== false) {
      setNewTask("");
    }
  };

  // ==========================================
  // 11. RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">

      {/* HEADER */}
      <header className="bg-gray-900 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

          {/* LOGO */}
          <div>
            <h1 className="text-2xl font-bold">
              DApp Todo
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Decentralized Task Management
            </p>
          </div>

          {/* WALLET + NOTIFICATION */}
          <div className="flex flex-wrap items-center gap-3">

            {!isConnected ? (
              <button
                onClick={connectWallet}
                className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white transition hover:bg-blue-700"
              >
                Connect Wallet
              </button>
            ) : (
              <>
                {/* WALLET ADDRESS */}
                <div className="rounded-lg bg-gray-800 px-4 py-2 text-sm">
                  <span className="text-gray-400">
                    Wallet:
                  </span>{" "}

                  <span className="font-medium">
                    {account?.slice(0, 6)}...
                    {account?.slice(-4)}
                  </span>
                </div>

                {/* SWITCH NETWORK */}
                {!isCorrectNetwork && (
                  <button
                    onClick={switchNetwork}
                    className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-medium text-black transition hover:bg-yellow-400"
                  >
                    Switch Network
                  </button>
                )}

                {/* NOTIFICATION CENTER */}
                <NotificationCenter
                  notifications={notifications}
                  unreadCount={unreadCount}
                  loading={notificationLoading}
                  onMarkAsRead={markAsRead}
                  onMarkAllAsRead={markAllAsRead}
                  onDelete={deleteNotification}
                />

                {/* DISCONNECT WALLET */}
                <button
                  onClick={disconnectWallet}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium transition hover:bg-red-700"
                >
                  Disconnect
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">

        {/* WALLET ERROR */}
        {walletError && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {walletError}
          </div>
        )}

        {/* NOT CONNECTED */}
        {!isConnected && (
          <div className="rounded-xl bg-white p-8 text-center shadow">

            <h2 className="text-xl font-bold">
              Welcome to DApp Todo
            </h2>

            <p className="mt-2 text-gray-500">
              Connect your MetaMask wallet to manage your tasks
              and workspaces.
            </p>

            <button
              onClick={connectWallet}
              className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700"
            >
              Connect MetaMask
            </button>

          </div>
        )}

        {/* WRONG NETWORK */}
        {isConnected && !isCorrectNetwork && (
          <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-6">

            <h2 className="font-bold text-yellow-800">
              Wrong Network
            </h2>

            <p className="mt-2 text-sm text-yellow-700">
              Please switch MetaMask to the configured network
              before using the application.
            </p>

            <button
              onClick={switchNetwork}
              className="mt-4 rounded-lg bg-yellow-500 px-5 py-2 font-medium text-black transition hover:bg-yellow-400"
            >
              Switch Network
            </button>

          </div>
        )}

        {/* APPLICATION */}
        {isConnected && isCorrectNetwork && (
          <>

            {/* 1. WORKSPACE MANAGEMENT */}
            <section>
              <WorkspaceManager
                workspaces={workspaces}
                workspaceStatus={workspaceStatus}
                workspaceBusy={workspaceBusy}

                loadWorkspaces={loadWorkspaces}
                getWorkspaceDetails={getWorkspaceDetails}
                getMemberRole={getMemberRole}
                getMemberCount={getMemberCount}
                getMembers={getMembers}

                createWorkspace={createWorkspace}
                addMember={addMember}
                updateMemberRole={updateMemberRole}
                removeMember={removeMember}
                leaveWorkspace={leaveWorkspace}
                updateWorkspaceName={updateWorkspaceName}
                transferOwnership={transferOwnership}

                account={account}

                onWorkspaceSelect={setSelectedWorkspace}
              />
            </section>

            {/* 2. WORKSPACE DASHBOARDS */}
            {selectedWorkspace && (
              <section className="space-y-6">

                {/* WORKSPACE DASHBOARD */}
                <WorkspaceDashboard
                  workspace={selectedWorkspace}
                  tasks={workspaceTasks}
                  busy={workspaceTaskBusy}
                />

                {/* MEMBER DASHBOARD */}
                <WorkspaceMemberDashboard
                  workspace={selectedWorkspace}
                  tasks={workspaceTasks}
                  account={account}

                  getMembers={getMembers}
                  getMemberCount={getMemberCount}
                  getMemberRole={getMemberRole}

                  busy={workspaceTaskBusy}
                />

                {/* DEADLINE DASHBOARD */}
                <DeadlineDashboard
                  workspace={selectedWorkspace}
                  tasks={workspaceTasks}
                  busy={workspaceTaskBusy}
                />

                {/* ACTIVITY HISTORY */}
                <ActivityHistory
                  activities={activities}
                  loading={activityLoading}
                  error={activityError}
                  onRefresh={loadActivities}
                />

              </section>
            )}

            {/* 3. WORKSPACE TASKS */}
            {selectedWorkspace && (
              <section>
                <WorkspaceTasks
                  workspace={selectedWorkspace}
                  account={account}

                  tasks={workspaceTasks}
                  status={workspaceTaskStatus}
                  busy={workspaceTaskBusy}

                  loadTasks={loadWorkspaceTasks}
                  getTask={getTask}
                  getTaskCount={getTaskCount}

                  createTask={createWorkspaceTask}
                  updateTask={updateWorkspaceTask}
                  assignTask={assignWorkspaceTask}
                  updateTaskStatus={updateWorkspaceTaskStatus}
                  deleteTask={deleteWorkspaceTask}

                  getMemberRole={getMemberRole}
                  getMembers={getMembers}
                />
              </section>
            )}

            {/* 4. PERSONAL TODO */}
            <section className="rounded-xl bg-white p-6 shadow">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="text-xl font-bold">
                    Personal Tasks
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Manage your private tasks independently
                    from workspaces.
                  </p>
                </div>

                <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                  {tasks?.length || 0} tasks
                </span>

              </div>

              {/* ADD PERSONAL TASK */}
              <form
                onSubmit={handleAddTask}
                className="mb-5 flex flex-col gap-3 sm:flex-row"
              >

                <input
                  type="text"
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="Enter a new task..."
                  maxLength={280}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <button
                  type="submit"
                  disabled={busy || !newTask.trim()}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? "Adding..." : "Add Task"}
                </button>

              </form>

              {/* PERSONAL TODO STATUS */}
              {status && (
                <div className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                  {status}
                </div>
              )}

              {/* PERSONAL TODO LIST */}
              {tasks?.length > 0 ? (
                <div className="space-y-3">

                  {tasks.map((task, index) => (
                    <TaskItem
                      key={task.id ?? index}
                      task={task}
                      onUpdate={updateTask}
                      onToggle={toggleTask}
                      onDelete={deleteTask}
                      busy={busy}
                    />
                  ))}

                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">

                  <p className="font-medium text-gray-500">
                    No personal tasks yet
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Add your first task to get started.
                  </p>

                </div>
              )}

            </section>

          </>
        )}

      </main>

      {/* FOOTER */}
      <footer className="border-t bg-white py-5 text-center text-sm text-gray-500">
        DApp Todo - Decentralized Task Management
      </footer>

    </div>
  );
}

export default App;
