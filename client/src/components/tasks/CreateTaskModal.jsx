
import { useEffect, useMemo, useState } from "react";
import {
  X,
  ClipboardPlus,
  Loader2,
  FolderKanban,
  Search,
  UserRound,
  CalendarDays,
} from "lucide-react";

import { createTask } from "../../services/taskService";
import { getProjects } from "../../services/projectService";

const CreateTaskModal = ({ onClose, onTaskCreated }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    project: "",
    assignedTo: "",
    priority: "Medium",
    status: "Todo",
    dueDate: "",
  });

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");

  const [memberSearch, setMemberSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch projects accessible to the logged-in user
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setProjectsLoading(true);
        setProjectsError("");

        const data = await getProjects();
        setProjects(data.projects || []);
      } catch (err) {
        setProjectsError(
          err.response?.data?.message ||
            "Unable to load projects."
        );
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // Get the currently selected project
  const selectedProject = useMemo(() => {
    return projects.find(
      (project) => project._id === formData.project
    );
  }, [projects, formData.project]);

  // Get members belonging to the selected project
  const projectMembers = useMemo(() => {
    return selectedProject?.members || [];
  }, [selectedProject]);

  // Search members by name or email
  const filteredMembers = useMemo(() => {
    const search = memberSearch.toLowerCase().trim();

    return projectMembers.filter((member) => {
      const name = member.name?.toLowerCase() || "";
      const email = member.email?.toLowerCase() || "";

      return name.includes(search) || email.includes(search);
    });
  }, [projectMembers, memberSearch]);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // Handle project selection
  const handleProjectChange = (e) => {
    const projectId = e.target.value;

    setFormData((prev) => ({
      ...prev,
      project: projectId,
      assignedTo: "",
    }));

    setMemberSearch("");
    setError("");
  };

  // Submit task form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.title.trim()) {
      setError("Task title is required.");
      return;
    }

    if (!formData.project) {
      setError("Please select a project.");
      return;
    }

    if (!formData.assignedTo) {
      setError("Please select a team member.");
      return;
    }

    try {
      setLoading(true);

      const taskData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        project: formData.project,
        assignedTo: formData.assignedTo,
        priority: formData.priority,
        status: formData.status,
        ...(formData.dueDate && {
          dueDate: formData.dueDate,
        }),
      };

      await createTask(taskData);

      await onTaskCreated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create task. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
              <ClipboardPlus size={22} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Create New Task
              </h2>

              <p className="text-sm text-slate-500">
                Assign work to a project team member.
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

        {/* Task Form */}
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
              rows={3}
              maxLength={2000}
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Project Selection */}
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <FolderKanban size={17} />
              Select Project <span className="text-red-500">*</span>
            </label>

            {projectsLoading ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
                <Loader2 size={17} className="animate-spin" />
                Loading projects...
              </div>
            ) : projectsError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {projectsError}
              </div>
            ) : (
              <select
                name="project"
                value={formData.project}
                onChange={handleProjectChange}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Choose a project</option>

                {projects.map((project) => (
                  <option key={project._id} value={project._id}>
                    {project.name}
                  </option>
                ))}
              </select>
            )}

            {!projectsLoading &&
              !projectsError &&
              projects.length === 0 && (
                <p className="mt-2 text-xs text-amber-600">
                  No accessible projects found. Create or join a project first.
                </p>
              )}
          </div>

          {/* Member Selection */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <UserRound size={17} />
                  Assign To <span className="text-red-500">*</span>
                </label>

                <p className="mt-1 text-xs text-slate-500">
                  Select a member from the chosen project.
                </p>
              </div>
            </div>

            {/* Member Search */}
            <div className="relative mb-3">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search members by name or email..."
                disabled={!selectedProject}
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50"
              />
            </div>

            {/* Member List */}
            <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">

              {!selectedProject ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Select a project to view its team members.
                </div>
              ) : projectMembers.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No team members are assigned to this project.
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No members match your search.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredMembers.map((member) => {
                    const isSelected =
                      formData.assignedTo === member._id;

                    return (
                      <button
                        key={member._id}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({
                            ...prev,
                            assignedTo: member._id,
                          }));
                          setError("");
                        }}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                          isSelected ? "bg-indigo-50" : ""
                        }`}
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                          {member.avatar ? (
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          ) : (
                            <UserRound size={18} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-700">
                            {member.name}
                          </p>

                          <p className="truncate text-xs text-slate-500">
                            {member.email}
                          </p>
                        </div>

                        {isSelected && (
                          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                            Selected
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {formData.assignedTo && (
              <p className="mt-2 text-xs font-medium text-emerald-600">
                Team member selected successfully.
              </p>
            )}
          </div>

          {/* Priority and Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Priority
              </label>

              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Status
              </label>

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="Todo">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <CalendarDays size={17} />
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

          {/* Error Message */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Form Actions */}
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
                projectsLoading ||
                Boolean(projectsError) ||
                projects.length === 0
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <ClipboardPlus size={17} />
                  Create Task
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTaskModal;
