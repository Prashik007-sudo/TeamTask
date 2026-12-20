import { useEffect, useMemo, useState } from "react";
import {
  X,
  FolderPlus,
  Loader2,
  Users,
  Search,
  UserRound,
} from "lucide-react";

import { createProject } from "../../services/projectService";
import { getUsers } from "../../services/userService";

const CreateProjectModal = ({ onClose, onProjectCreated }) => {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "Planning",
    startDate: "",
    dueDate: "",
  });

  const [users, setUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");

  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch active users when the modal opens
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setUsersLoading(true);
        setUsersError("");

        const data = await getUsers();

        // Only Member accounts can be assigned to projects
        const members = (data.users || []).filter(
          (user) => user.role === "Member"
        );

        setUsers(members);
      } catch (err) {
        setUsersError(
          err.response?.data?.message ||
            "Unable to load team members."
        );
      } finally {
        setUsersLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Filter members using the search input
  const filteredMembers = useMemo(() => {
    const search = memberSearch.toLowerCase().trim();

    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search)
    );
  }, [users, memberSearch]);

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Select or deselect a team member
  const handleMemberToggle = (memberId) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  // Submit project form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name.trim()) {
      setError("Project name is required.");
      return;
    }

    if (
      formData.startDate &&
      formData.dueDate &&
      new Date(formData.dueDate) < new Date(formData.startDate)
    ) {
      setError("Due date cannot be earlier than the start date.");
      return;
    }

    try {
      setLoading(true);

      const projectData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        status: formData.status,
        members: selectedMembers,
        ...(formData.startDate && {
          startDate: formData.startDate,
        }),
        ...(formData.dueDate && {
          dueDate: formData.dueDate,
        }),
      };

      await createProject(projectData);

      onProjectCreated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create project. Please try again."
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
              <FolderPlus size={22} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Create New Project
              </h2>
              <p className="text-sm text-slate-500">
                Add a new project to your workspace.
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

          {/* Project Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Project Name <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter project name"
              maxLength={100}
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
              placeholder="Describe the project..."
              rows={4}
              maxLength={1000}
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Status */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Project Status
            </label>

            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="Planning">Planning</option>
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Start Date
              </label>

              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Due Date
              </label>

              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                min={formData.startDate || undefined}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {/* Team Members */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Users size={17} />
                  Team Members
                </label>

                <p className="mt-1 text-xs text-slate-500">
                  Select members who will work on this project.
                </p>
              </div>

              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                {selectedMembers.length} Selected
              </span>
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
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {/* Member List */}
            <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">

              {usersLoading ? (
                <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500">
                  <Loader2 size={18} className="animate-spin" />
                  Loading team members...
                </div>
              ) : usersError ? (
                <div className="p-5 text-center text-sm text-red-600">
                  {usersError}
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  {users.length === 0
                    ? "No active team members available."
                    : "No members match your search."}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredMembers.map((member) => {
                    const isSelected = selectedMembers.includes(
                      member._id
                    );

                    return (
                      <label
                        key={member._id}
                        className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-slate-50 ${
                          isSelected ? "bg-indigo-50/70" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() =>
                            handleMemberToggle(member._id)
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />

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

                        <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">
                          Member
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <p className="mt-2 text-xs text-slate-500">
              The project creator will automatically be assigned as the manager.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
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
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <FolderPlus size={17} />
                  Create Project
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProjectModal;