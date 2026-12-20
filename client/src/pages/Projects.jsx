
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  FolderKanban,
  CalendarDays,
  Users,
  Clock,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  X,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import CreateProjectModal from "../components/projects/CreateProjectModal";
import { getProjects } from "../services/projectService";
import { useAuth } from "../context/AuthContext";

const Projects = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [successMessage, setSuccessMessage] = useState(
    location.state?.message
      ? "Project and all related data deleted successfully."
      : ""
  );

  const [projects, setProjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch projects from backend
  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getProjects();
      setProjects(data.projects || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load projects. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Search and filter projects
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        project.description?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || project.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchTerm, statusFilter]);

  // Navigate to project details
  const handleViewProject = (projectId) => {
    navigate(`/projects/${projectId}`);
  };

  // Project status styles
  const getStatusStyle = (status) => {
    const styles = {
      Planning: "bg-blue-100 text-blue-700",
      Active: "bg-emerald-100 text-emerald-700",
      Completed: "bg-purple-100 text-purple-700",
      "On Hold": "bg-amber-100 text-amber-700",
    };

    return styles[status] || "bg-slate-100 text-slate-700";
  };

  // Format dates
  const formatDate = (date) => {
    if (!date) return "Not set";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">

        {/* Page Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Projects
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage, track and organize your team's projects.
            </p>
          </div>

          {["Admin", "Manager"].includes(user?.role) && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus size={18} />
              Create Project
            </button>
          )}
        </div>

        {/* Project Deletion Success Message */}
        {successMessage && (
          <div
            role="status"
            className="flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                size={20}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
              <div>
                <p className="text-sm font-semibold">
                  {successMessage}
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  All associated tasks, comments, notifications and activity
                  records have been removed.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              aria-label="Dismiss success message"
              className="rounded-lg p-1 text-emerald-700 transition hover:bg-emerald-100"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Project Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Projects",
              value: projects.length,
              icon: FolderKanban,
              color: "bg-indigo-100 text-indigo-600",
            },
            {
              label: "Active",
              value: projects.filter((p) => p.status === "Active").length,
              icon: Clock,
              color: "bg-emerald-100 text-emerald-600",
            },
            {
              label: "Completed",
              value: projects.filter((p) => p.status === "Completed").length,
              icon: CalendarDays,
              color: "bg-purple-100 text-purple-600",
            },
            {
              label: "On Hold",
              value: projects.filter((p) => p.status === "On Hold").length,
              icon: AlertCircle,
              color: "bg-amber-100 text-amber-600",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{item.label}</p>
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
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search projects..."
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
            <option value="Planning">Planning</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="On Hold">On Hold</option>
          </select>

          <button
            type="button"
            onClick={fetchProjects}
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
              Loading projects...
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <AlertCircle className="mx-auto text-red-500" size={28} />
            <p className="mt-3 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={fetchProjects}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Project Cards */}
        {!loading && !error && filteredProjects.length > 0 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => (
              <div
                key={project._id}
                role="button"
                tabIndex={0}
                onClick={() => handleViewProject(project._id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleViewProject(project._id);
                  }
                }}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <FolderKanban size={22} />
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(project.status)}`}
                  >
                    {project.status}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-800">
                  {project.name}
                </h3>

                <p className="mt-2 min-h-10 text-sm leading-6 text-slate-500">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Users size={16} />
                    <span>
                      {project.members?.length || 0} team members
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <CalendarDays size={16} />
                    <span>Due: {formatDate(project.dueDate)}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">
                      Project Manager
                    </p>
                    <p className="truncate text-sm font-semibold text-slate-700">
                      {project.manager?.name || "Not assigned"}
                    </p>
                  </div>

                  <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                    View Details →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredProjects.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <FolderKanban
              className="mx-auto text-slate-300"
              size={42}
            />

            <h3 className="mt-4 text-lg font-semibold text-slate-700">
              No projects found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {searchTerm || statusFilter !== "All"
                ? "Try changing your search or filters."
                : "There are no projects assigned to you yet."}
            </p>
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <CreateProjectModal
          onClose={() => setShowCreateModal(false)}
          onProjectCreated={fetchProjects}
        />
      )}
    </DashboardLayout>
  );
};

export default Projects;
