
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  FolderKanban,
  CalendarDays,
  Users,
  UserRound,
  Clock,
  AlertCircle,
  RefreshCw,
  Mail,
  Pencil,
  Trash2,
  X,
  Loader2,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import {
  getProjectById,
  deleteProject,
} from "../services/projectService";
import { useAuth } from "../context/AuthContext";
import EditProjectModal from "../components/projects/EditProjectModal";

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Fetch individual project details
  const fetchProject = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getProjectById(id);
      setProject(data.project);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load project details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id]);

  // Delete project
  const handleDeleteProject = async () => {
    try {
      setDeleting(true);
      setDeleteError("");

      await deleteProject(id);

      navigate("/projects", {
        replace: true,
        state: {
          message: "Project deleted successfully.",
        },
      });
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
          "Unable to delete project. Please try again."
      );
    } finally {
      setDeleting(false);
    }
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

  // Check whether the logged-in user can edit this project
  const canEdit =
    user?.role === "Admin" ||
    (user?.role === "Manager" &&
      String(project?.manager?._id) === String(user?.id));

  return (
    <DashboardLayout>
      <div className="space-y-7">

        {/* Back Navigation */}
        <button
          type="button"
          onClick={() => navigate("/projects")}
          className="flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Projects
        </button>

        {/* Loading State */}
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center">
            <RefreshCw
              size={30}
              className="mx-auto animate-spin text-indigo-600"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading project details...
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
              Unable to load project
            </h2>

            <p className="mt-2 text-sm text-red-700">
              {error}
            </p>

            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={fetchProject}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw size={15} />
                Try Again
              </button>

              <button
                type="button"
                onClick={() => navigate("/projects")}
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
              >
                Back to Projects
              </button>
            </div>
          </div>
        )}

        {/* Project Details */}
        {!loading && !error && project && (
          <>
            {/* Project Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-indigo-100 p-4 text-indigo-600">
                    <FolderKanban size={30} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-indigo-600">
                      Project Overview
                    </p>

                    <h1 className="mt-1 break-words text-2xl font-bold text-slate-800 sm:text-3xl">
                      {project.name}
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {project.description ||
                        "No description provided for this project."}
                    </p>
                  </div>
                </div>

                {/* Status and Action Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`w-fit shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${getStatusStyle(project.status)}`}
                  >
                    {project.status}
                  </span>

                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowEditModal(true)}
                        className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <Pencil size={16} />
                        Edit Project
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
                        Delete Project
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Project Information */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

              {/* Start Date */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                    <CalendarDays size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Start Date
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {formatDate(project.startDate)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Due Date */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-amber-100 p-3 text-amber-600">
                    <Clock size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Due Date
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {formatDate(project.dueDate)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Team Members Count */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-purple-100 p-3 text-purple-600">
                    <Users size={21} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Team Members
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {project.members?.length || 0} Members
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Manager and Team */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

              {/* Project Manager */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-2">
                  <UserRound size={20} className="text-indigo-600" />

                  <h2 className="text-lg font-bold text-slate-800">
                    Project Manager
                  </h2>
                </div>

                {project.manager ? (
                  <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                      {getInitials(project.manager.name)}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">
                        {project.manager.name}
                      </p>

                      <p className="mt-1 flex items-center gap-2 truncate text-sm text-slate-500">
                        <Mail size={14} />
                        {project.manager.email}
                      </p>

                      <span className="mt-2 inline-block rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                        {project.manager.role}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No manager assigned.
                  </p>
                )}
              </div>

              {/* Team Members */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={20} className="text-indigo-600" />

                    <h2 className="text-lg font-bold text-slate-800">
                      Project Team
                    </h2>
                  </div>

                  <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                    {project.members?.length || 0} Members
                  </span>
                </div>

                {project.members?.length > 0 ? (
                  <div className="max-h-64 space-y-3 overflow-y-auto">
                    {project.members.map((member) => (
                      <div
                        key={member._id}
                        className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 font-semibold text-purple-700">
                          {getInitials(member.name)}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {member.name}
                          </p>

                          <p className="truncate text-xs text-slate-500">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 py-8 text-center">
                    <Users
                      size={28}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-2 text-sm text-slate-500">
                      No team members assigned yet.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Project Metadata */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800">
                Project Information
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-slate-400">Project ID</p>
                  <p className="mt-1 break-all font-medium text-slate-700">
                    {project._id}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Created On</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDate(project.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Last Updated</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDate(project.updatedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-400">Project Status</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {project.status}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Delete Project Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <Trash2 size={23} />
              </div>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-800">
              Delete Project?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to delete
              <span className="font-semibold text-slate-800">
                {" "}{project?.name}
              </span>
              ? This action cannot be undone.
            </p>

            {deleteError && (
              <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteProject}
                disabled={deleting}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Delete Project
                  </>
                )}
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      {showEditModal && project && (
        <EditProjectModal
          project={project}
          onClose={() => setShowEditModal(false)}
          onProjectUpdated={fetchProject}
        />
      )}
    </DashboardLayout>
  );
};

export default ProjectDetails;
