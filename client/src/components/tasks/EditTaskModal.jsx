
import { useEffect, useMemo, useState } from "react";
import {
  X,
  Save,
  Loader2,
  Search,
  UserRound,
  CalendarDays,
  ClipboardEdit,
} from "lucide-react";

import { updateTask } from "../../services/taskService";
import { getProjectById } from "../../services/projectService";

const EditTaskModal = ({ task, onClose, onTaskUpdated }) => {
  const [formData, setFormData] = useState({
    title: task.title || "",
    description: task.description || "",
    status: task.status || "Todo",
    priority: task.priority || "Medium",
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
  });

  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState(
    task.assignedTo?._id || ""
  );
  const [memberSearch, setMemberSearch] = useState("");

  const [membersLoading, setMembersLoading] = useState(true);
  const [membersError, setMembersError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch members belonging to this task's project
  useEffect(() => {
    const fetchProjectMembers = async () => {
      try {
        setMembersLoading(true);
        setMembersError("");

        const projectId =
          task.project?._id || task.project;

        if (!projectId) {
          throw new Error("Task project information is missing.");
        }

        const data = await getProjectById(projectId);
        const project = data.project;

        if (!project) {
          throw new Error("Unable to find the task's project.");
        }

        const projectMembers = project.members || [];

        setMembers(projectMembers);

        // Keep the existing assignee selected if still in the project
        const currentAssignee = projectMembers.find(
          (member) =>
            String(member._id) === String(task.assignedTo?._id)
        );

        if (currentAssignee) {
          setSelectedMember(currentAssignee._id);
        } else if (projectMembers.length > 0) {
          setSelectedMember(projectMembers[0]._id);
        } else {
          setSelectedMember("");
        }
      } catch (err) {
        setMembersError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load project members."
        );
      } finally {
        setMembersLoading(false);
      }
    };

    fetchProjectMembers();
  }, [task]);

  // Search project members
  const filteredMembers = useMemo(() => {
    const search = memberSearch.toLowerCase().trim();

    return members.filter(
      (member) =>
        member.name?.toLowerCase().includes(search) ||
        member.email?.toLowerCase().includes(search)
    );
  }, [members, memberSearch]);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Save task changes
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.title.trim()) {
      setError("Task title is required.");
      return;
    }

    if (!selectedMember) {
      setError("Please select a team member.");
      return;
    }

    try {
      setLoading(true);

      const taskData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        status: formData.status,
        priority: formData.priority,
        assignedTo: selectedMember,
        dueDate: formData.dueDate || null,
      };

      await updateTask(task._id, taskData);

      await onTaskUpdated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update task. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
              <ClipboardEdit size={22} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Edit Task
              </h2>
              <p className="text-sm text-slate-500">
                Update task details and assignment.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={21} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">

          {/* Task Title */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Task Title <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter task title"
              maxLength={150}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the task..."
              rows={4}
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Status and Priority */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Task Status
              </label>

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Todo">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Done">Done</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Priority
              </label>

              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <CalendarDays size={16} />
              Due Date
            </label>

            <input
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Assign Team Member */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <UserRound size={16} />
                Assign To <span className="text-red-500">*</span>
              </label>

              <span className="text-xs text-slate-400">
                Project members only
              </span>
            </div>

            <div className="relative mb-3">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search team members..."
                disabled={membersLoading || membersError !== ""}
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
              />
            </div>

            {membersLoading && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 py-8 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin" />
                Loading project members...
              </div>
            )}

            {membersError && (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {membersError}
              </div>
            )}

            {!membersLoading && !membersError && members.length === 0 && (
              <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                This project has no team members assigned.
              </div>
            )}

            {!membersLoading && !membersError && members.length > 0 && (
              <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                {filteredMembers.length > 0 ? (
                  filteredMembers.map((member) => {
                    const isSelected =
                      String(selectedMember) === String(member._id);

                    return (
                      <button
                        key={member._id}
                        type="button"
                        onClick={() => setSelectedMember(member._id)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-indigo-300 bg-indigo-50"
                            : "border-transparent bg-slate-50 hover:border-slate-200"
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 font-semibold text-purple-700">
                          {member.name
                            ?.split(" ")
                            .map((part) => part[0])
                            .join("")
                            .substring(0, 2)
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {member.name}
                          </p>

                          <p className="truncate text-xs text-slate-500">
                            {member.email}
                          </p>
                        </div>

                        {isSelected && (
                          <span className="text-xs font-semibold text-indigo-600">
                            Selected
                          </span>
                        )}
                      </button>
                    );
                  })
                ) : (
                  <p className="py-5 text-center text-sm text-slate-500">
                    No matching team members found.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                membersLoading ||
                Boolean(membersError) ||
                members.length === 0
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTaskModal;
