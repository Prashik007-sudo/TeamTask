
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  FolderKanban,
  CalendarDays,
  UserRound,
  Clock,
  AlertCircle,
  RefreshCw,
  Pencil,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import {
  getTaskById,
  updateTask,
  deleteTask,
} from "../services/taskService";
import { useAuth } from "../context/AuthContext";
import EditTaskModal from "../components/tasks/EditTaskModal";
import TaskComments from "../components/tasks/TaskComments";

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statusSuccess, setStatusSuccess] = useState("");

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Fetch individual task details
  const fetchTask = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getTaskById(id);
      const fetchedTask = data.task || data;

      setTask(fetchedTask);
      setSelectedStatus(fetchedTask.status);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load task details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
  }, [id]);

  // Update task status
  const handleStatusUpdate = async () => {
    if (!selectedStatus || selectedStatus === task?.status) {
      return;
    }

    try {
      setStatusSaving(true);
      setStatusError("");
      setStatusSuccess("");

      await updateTask(id, {
        status: selectedStatus,
      });

      await fetchTask();

      setStatusSuccess("Task status updated successfully.");
    } catch (err) {
      setStatusError(
        err.response?.data?.message ||
          "Unable to update task status. Please try again."
      );
    } finally {
      setStatusSaving(false);
    }
  };

  // Delete task after confirmation
  const handleDeleteTask = async () => {
    try {
      setDeleting(true);
      setDeleteError("");

      await deleteTask(id);

      navigate("/tasks", {
        state: {
          message: "Task deleted successfully.",
        },
      });
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
          "Unable to delete this task. Please try again."
      );
      setDeleting(false);
    }
  };

  // Format dates
  const formatDate = (date) => {
    if (!date) return "Not set";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Invalid date";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Get user initials
  const getInitials = (name) => {
    if (!name) return "U";

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // Task status styles
  const getStatusStyle = (status) => {
    const styles = {
      Todo: "bg-slate-100 text-slate-700",
      "In Progress": "bg-blue-100 text-blue-700",
      Review: "bg-amber-100 text-amber-700",
      Done: "bg-emerald-100 text-emerald-700",
    };

    return styles[status] || "bg-slate-100 text-slate-700";
  };

  // Task priority styles
  const getPriorityStyle = (priority) => {
    const styles = {
      Low: "bg-slate-100 text-slate-600",
      Medium: "bg-blue-100 text-blue-700",
      High: "bg-orange-100 text-orange-700",
      Urgent: "bg-red-100 text-red-700",
    };

    return styles[priority] || "bg-slate-100 text-slate-600";
  };

  // Check whether the logged-in user can manage this task
  const canManageTask =
    user?.role === "Admin" ||
    (user?.role === "Manager" &&
      String(task?.project?.manager) === String(user?.id));

  // Check whether the logged-in user can update task status
  const canUpdateStatus =
    canManageTask ||
    (user?.role === "Member" &&
      String(task?.assignedTo?._id) === String(user?.id));

  return (
    <DashboardLayout>
      <div className="space-y-7">
        {/* Back Navigation */}
        <button
          type="button"
          onClick={() => navigate("/tasks")}
          className="flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Tasks
        </button>

        {/* Loading State */}
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center">
            <RefreshCw
              size={30}
              className="mx-auto animate-spin text-indigo-600"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading task details...
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle
              size={32}
              className="mx-auto text-red-500"
            />

            <h2 className="mt-3 text-lg font-bold text-red-800">
              Unable to load task
            </h2>

            <p className="mt-2 text-sm text-red-700">
              {error}
            </p>

            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={fetchTask}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw size={15} />
                Try Again
              </button>

              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
              >
                Back to Tasks
              </button>
            </div>
          </div>
        )}

        {/* Task Details */}
        {!loading && !error && task && (
          <>
            {/* Task Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-indigo-100 p-4 text-indigo-600">
                    <ClipboardList size={30} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-indigo-600">
                      Task Overview
                    </p>

                    <h1 className="mt-1 break-words text-2xl font-bold text-slate-800 sm:text-3xl">
                      {task.title}
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {task.description ||
                        "No description provided for this task."}
                    </p>
                  </div>
                </div>

                {/* Status, Priority and Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${getStatusStyle(task.status)}`}
                  >
                    {task.status}
                  </span>

                  <span
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${getPriorityStyle(task.priority)}`}
                  >
                    {task.priority} Priority
                  </span>

                  {canManageTask && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowEditModal(true)}
                        className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <Pencil size={16} />
                        Edit Task
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError("");
                          setShowDeleteConfirm(true);
                        }}
                        className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        <Trash2 size={16} />
                        Delete Task
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Task Information */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {/* Due Date */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                    <CalendarDays size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Due Date
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {formatDate(task.dueDate)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Project */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-purple-100 p-3 text-purple-600">
                    <FolderKanban size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Project
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {task.project?.name || "Unknown project"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Last Updated */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-amber-100 p-3 text-amber-600">
                    <Clock size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Last Updated
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {formatDate(task.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Assignment Information */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Assigned Member */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-2">
                  <UserRound size={20} className="text-indigo-600" />
                  <h2 className="text-lg font-bold text-slate-800">
                    Assigned To
                  </h2>
                </div>

                {task.assignedTo ? (
                  <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                      {getInitials(task.assignedTo.name)}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">
                        {task.assignedTo.name}
                      </p>

                      <p className="mt-1 truncate text-sm text-slate-500">
                        {task.assignedTo.email}
                      </p>

                      <span className="mt-2 inline-block rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                        {task.assignedTo.role || "Member"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No member assigned.
                  </p>
                )}
              </div>

              {/* Assigned By */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-2">
                  <UserRound size={20} className="text-indigo-600" />
                  <h2 className="text-lg font-bold text-slate-800">
                    Assigned By
                  </h2>
                </div>

                {task.assignedBy ? (
                  <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-700">
                      {getInitials(task.assignedBy.name)}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">
                        {task.assignedBy.name}
                      </p>

                      <p className="mt-1 truncate text-sm text-slate-500">
                        {task.assignedBy.email}
                      </p>

                      <span className="mt-2 inline-block rounded-full bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-700">
                        {task.assignedBy.role || "User"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Unknown task creator.
                  </p>
                )}
              </div>
            </div>

            {/* Task Metadata */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800">
                Task Information
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-slate-400">Task ID</p>
                  <p className="mt-1 break-all font-medium text-slate-700">
                    {task._id}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Created On</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDate(task.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Last Updated</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDate(task.updatedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Task Status</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {task.status}
                  </p>
                </div>
              </div>
            </div>

            {/* Functional Status Update */}
            {canUpdateStatus && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
                <h2 className="font-bold text-indigo-900">
                  Task Status Management
                </h2>

                <p className="mt-1 text-sm text-indigo-700">
                  Update the current progress of this task.
                </p>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="task-status"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Select New Status
                    </label>

                    <select
                      id="task-status"
                      value={selectedStatus}
                      onChange={(e) => {
                        setSelectedStatus(e.target.value);
                        setStatusError("");
                        setStatusSuccess("");
                      }}
                      disabled={statusSaving}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
                    >
                      <option value="Todo">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Review">Review</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleStatusUpdate}
                    disabled={
                      statusSaving ||
                      selectedStatus === task.status ||
                      !selectedStatus
                    }
                    className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {statusSaving ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        Update Status
                      </>
                    )}
                  </button>
                </div>

                {statusError && (
                  <p className="mt-3 flex items-center gap-2 text-sm font-medium text-red-600">
                    <AlertCircle size={16} />
                    {statusError}
                  </p>
                )}

                {statusSuccess && (
                  <p className="mt-3 flex items-center gap-2 text-sm font-medium text-emerald-700">
                    <CheckCircle2 size={16} />
                    {statusSuccess}
                  </p>
                )}
              </div>
            )}

            {/* Task Comments */}
            <TaskComments taskId={task._id} />
          </>
        )}
      </div>

      {/* Edit Task Modal */}
      {showEditModal && task && (
        <EditTaskModal
          task={task}
          onClose={() => setShowEditModal(false)}
          onTaskUpdated={fetchTask}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-red-100 p-3 text-red-600">
                  <Trash2 size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Delete Task
                  </h2>
                  <p className="text-sm text-slate-500">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mt-5 text-sm leading-6 text-slate-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-800">
                "{task?.title}"
              </span>
              ? The task will be permanently removed.
            </p>

            {deleteError && (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={17} />
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteTask}
                disabled={deleting}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Confirm Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TaskDetails;
