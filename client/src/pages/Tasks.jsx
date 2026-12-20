
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ListTodo,
  Clock,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  RefreshCw,
  User,
  FolderKanban,
  Plus,
  ArrowUpRight,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import CreateTaskModal from "../components/tasks/CreateTaskModal";
import { getTasks } from "../services/taskService";
import { useAuth } from "../context/AuthContext";

const Tasks = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch tasks from backend
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const filters = {};

      if (statusFilter !== "All") {
        filters.status = statusFilter;
      }

      if (priorityFilter !== "All") {
        filters.priority = priorityFilter;
      }

      const data = await getTasks(filters);
      setTasks(data.tasks || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load tasks. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch tasks when filters change
  useEffect(() => {
    fetchTasks();
  }, [statusFilter, priorityFilter]);

  // Search tasks by title, description and project
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        task.title?.toLowerCase().includes(search) ||
        task.description?.toLowerCase().includes(search) ||
        task.project?.name?.toLowerCase().includes(search);

      return matchesSearch;
    });
  }, [tasks, searchTerm]);

  // Format dates safely
  const formatDate = (date) => {
    if (!date) return "No due date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Invalid date";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Status badge styles
  const getStatusStyle = (status) => {
    const styles = {
      Todo: "bg-slate-100 text-slate-700",
      "In Progress": "bg-blue-100 text-blue-700",
      Review: "bg-amber-100 text-amber-700",
      Done: "bg-emerald-100 text-emerald-700",
    };

    return styles[status] || "bg-slate-100 text-slate-700";
  };

  // Priority badge styles
  const getPriorityStyle = (priority) => {
    const styles = {
      Low: "bg-slate-100 text-slate-600",
      Medium: "bg-blue-100 text-blue-700",
      High: "bg-orange-100 text-orange-700",
      Urgent: "bg-red-100 text-red-700",
    };

    return styles[priority] || "bg-slate-100 text-slate-600";
  };

  // Summary information
  const summaryCards = [
    {
      label: "Total Tasks",
      value: tasks.length,
      icon: ListTodo,
      color: "bg-indigo-100 text-indigo-600",
    },
    {
      label: "To Do",
      value: tasks.filter((task) => task.status === "Todo").length,
      icon: Clock,
      color: "bg-slate-100 text-slate-600",
    },
    {
      label: "In Progress",
      value: tasks.filter(
        (task) => task.status === "In Progress"
      ).length,
      icon: AlertCircle,
      color: "bg-blue-100 text-blue-600",
    },
    {
      label: "Completed",
      value: tasks.filter((task) => task.status === "Done").length,
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-600",
    },
  ];

  // Open task details
  const openTaskDetails = (taskId) => {
    navigate(`/tasks/${taskId}`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">

        {/* Page Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              My Tasks
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View, organize and track your assigned tasks.
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Logged in as: {user?.name} ({user?.role})
            </p>
          </div>

          {/* Only Admin and Manager can create tasks */}
          {["Admin", "Manager"].includes(user?.role) && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Create Task
            </button>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">
                      {item.label}
                    </p>

                    <h2 className="mt-2 text-2xl font-bold text-slate-800">
                      {loading ? "—" : item.value}
                    </h2>
                  </div>

                  <div className={`rounded-xl p-3 ${item.color}`}>
                    <Icon size={21} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search tasks or projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400"
          >
            <option value="All">All Statuses</option>
            <option value="Todo">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Review">Review</option>
            <option value="Done">Done</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400"
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>

          <button
            type="button"
            onClick={fetchTasks}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center">
            <RefreshCw
              className="mx-auto animate-spin text-indigo-600"
              size={28}
            />

            <p className="mt-3 text-sm text-slate-500">
              Loading tasks...
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <AlertCircle
              className="mx-auto text-red-500"
              size={28}
            />

            <p className="mt-3 text-sm text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={fetchTasks}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Task Cards */}
        {!loading && !error && filteredTasks.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredTasks.map((task) => (
              <button
                key={task._id}
                type="button"
                onClick={() => openTaskDetails(task._id)}
                className="group w-full rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(task.status)}`}
                  >
                    {task.status}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(task.priority)}`}
                  >
                    {task.priority}
                  </span>
                </div>

                <div className="mt-5 flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-slate-800 transition group-hover:text-indigo-600">
                    {task.title}
                  </h3>

                  <ArrowUpRight
                    size={19}
                    className="shrink-0 text-slate-300 transition group-hover:text-indigo-600"
                  />
                </div>

                <p className="mt-2 min-h-10 text-sm leading-6 text-slate-500">
                  {task.description || "No description provided."}
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <FolderKanban size={16} />
                    <span className="truncate">
                      {task.project?.name || "Unknown project"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <User size={16} />
                    <span className="truncate">
                      {task.assignedTo?.name || "Unassigned"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <CalendarDays size={16} />
                    <span>
                      Due: {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs text-slate-400">
                    Assigned by
                  </p>

                  <p className="mt-1 truncate text-sm font-semibold text-slate-700">
                    {task.assignedBy?.name || "Unknown"}
                  </p>
                </div>

                <p className="mt-4 text-xs font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100">
                  View task details →
                </p>
              </button>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredTasks.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <ListTodo
              className="mx-auto text-slate-300"
              size={42}
            />

            <h3 className="mt-4 text-lg font-semibold text-slate-700">
              No tasks found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {searchTerm ||
              statusFilter !== "All" ||
              priorityFilter !== "All"
                ? "Try changing your search or filters."
                : "There are no tasks assigned to you yet."}
            </p>
          </div>
        )}
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onTaskCreated={fetchTasks}
        />
      )}
    </DashboardLayout>
  );
};

export default Tasks;
