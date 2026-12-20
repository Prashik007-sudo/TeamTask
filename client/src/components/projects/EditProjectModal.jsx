
import { useEffect, useState } from "react";
import {
  X,
  Save,
  Loader2,
  Users,
  Search,
  UserRound,
} from "lucide-react";

import { updateProject } from "../../services/projectService";
import { getUsers } from "../../services/userService";

const EditProjectModal = ({
  project,
  onClose,
  onProjectUpdated,
}) => {
  const [formData, setFormData] = useState({
    name: project.name || "",
    description: project.description || "",
    status: project.status || "Planning",
    startDate: project.startDate
      ? project.startDate.slice(0, 10)
      : "",
    dueDate: project.dueDate
      ? project.dueDate.slice(0, 10)
      : "",
  });

  const [users, setUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState(
    project.members?.map((member) => member._id) || []
  );

  const [memberSearch, setMemberSearch] = useState("");
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch active team members
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setUsersLoading(true);
        const data = await getUsers();

        setUsers(
          (data.users || []).filter(
            (user) => user.role === "Member"
          )
        );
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

  // Filter members
  const filteredMembers = users.filter((member) => {
    const search = memberSearch.toLowerCase().trim();

    return (
      member.name.toLowerCase().includes(search) ||
      member.email.toLowerCase().includes(search)
    );
  });

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Toggle team member selection
  const handleMemberToggle = (memberId) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  // Save project changes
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
      new Date(formData.dueDate) <
        new Date(formData.startDate)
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
        startDate: formData.startDate || null,
        dueDate: formData.dueDate || null,
      };

      await updateProject(project._id, projectData);

      await onProjectUpdated();
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update project. Please try again."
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
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Edit Project
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Update project information and team members.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={21} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">

          {/* Project Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Project Name *
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              maxLength={100}
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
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
              rows={4}
              maxLength={1000}
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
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
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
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
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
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
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Team Members */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Users size={17} />
                Assigned Team Members
              </label>

              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                {selectedMembers.length} Selected
              </span>
            </div>

            {/* Search */}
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
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            {/* Members List */}
            <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">
              {usersLoading ? (
                <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500">
                  <Loader2 size={18} className="animate-spin" />
                  Loading members...
                </div>
              ) : usersError ? (
                <p className="p-5 text-center text-sm text-red-600">
                  {usersError}
                </p>
              ) : filteredMembers.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  No members found.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredMembers.map((member) => {
                    const isSelected = selectedMembers.includes(
                      member._id
                    );

                    return (
                      <label
                        key={member._id}
                        className={`flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-slate-50 ${
                          isSelected ? "bg-indigo-50/70" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() =>
                            handleMemberToggle(member._id)
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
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
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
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
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || usersLoading || Boolean(usersError)}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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

export default EditProjectModal;
