
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  Mail,
  FolderKanban,
  AlertCircle,
  UserRound,
  ShieldCheck,
  BriefcaseBusiness,
  ChevronDown,
  ChevronUp,
  UserCog,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import { getUsers, updateUserRole } from "../services/userService";
import { useAuth } from "../context/AuthContext";

const roleStyles = {
  Admin: "bg-purple-100 text-purple-700",
  Manager: "bg-blue-100 text-blue-700",
  Member: "bg-emerald-100 text-emerald-700",
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const Team = () => {
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedUsers, setExpandedUsers] = useState([]);
  const [updatingUserId, setUpdatingUserId] = useState(null);

  const isAdmin = user?.role === "Admin";

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getUsers();
      setUsers(response.users || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load team members. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleProjects = (userId) => {
    setExpandedUsers((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  const handleRoleChange = async (targetUser) => {
    const newRole =
      targetUser.role === "Member" ? "Manager" : "Member";

    const confirmed = window.confirm(
      `Are you sure you want to change ${targetUser.name}'s role from ${targetUser.role} to ${newRole}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingUserId(targetUser._id);
      setError("");
      setSuccess("");

      const response = await updateUserRole(targetUser._id, newRole);

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          item._id === targetUser._id
            ? { ...item, role: response.user.role }
            : item
        )
      );

      setSuccess(response.message || "User role updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update user role. Please try again."
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        user.name?.toLowerCase().includes(searchValue) ||
        user.email?.toLowerCase().includes(searchValue) ||
        user.projects?.some((project) =>
          project.name?.toLowerCase().includes(searchValue)
        );

      const matchesRole =
        selectedRole === "All" || user.role === selectedRole;

      return matchesSearch && matchesRole;
    });
  }, [users, search, selectedRole]);

  const roleCounts = {
    All: users.length,
    Admin: users.filter((user) => user.role === "Admin").length,
    Manager: users.filter((user) => user.role === "Manager").length,
    Member: users.filter((user) => user.role === "Member").length,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Team Directory
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Discover your team members and the projects they work on.
            </p>
          </div>

          <button
            onClick={fetchUsers}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "Total People",
              value: roleCounts.All,
              icon: Users,
              color: "bg-blue-100 text-blue-600",
            },
            {
              label: "Admins",
              value: roleCounts.Admin,
              icon: ShieldCheck,
              color: "bg-purple-100 text-purple-600",
            },
            {
              label: "Managers",
              value: roleCounts.Manager,
              icon: BriefcaseBusiness,
              color: "bg-amber-100 text-amber-600",
            },
            {
              label: "Members",
              value: roleCounts.Member,
              icon: UserRound,
              color: "bg-emerald-100 text-emerald-600",
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                  >
                    <Icon size={21} />
                  </div>
                  <span className="text-2xl font-bold text-slate-800">
                    {stat.value}
                  </span>
                </div>

                <p className="mt-4 text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or project..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {["All", "Admin", "Manager", "Member"].map((role) => (
              <button
                key={role}
                onClick={() => setSelectedRole(role)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  selectedRole === role
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {role}
                <span className="ml-1 opacity-75">
                  ({roleCounts[role]})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Success Message */}
        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={18} />
            <span className="flex-1">{success}</span>

            <button
              onClick={() => setSuccess("")}
              className="font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Team Members */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
            <RefreshCw
              size={28}
              className="animate-spin text-blue-600"
            />
            <p className="mt-4 text-sm text-slate-500">
              Loading team members...
            </p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <Users size={36} className="mx-auto text-slate-300" />
            <h2 className="mt-4 font-semibold text-slate-800">
              No team members found
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or role filter.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredUsers.map((teamUser) => {
              const projects = teamUser.projects || [];
              const isExpanded = expandedUsers.includes(teamUser._id);
              const isUpdating = updatingUserId === teamUser._id;

              const visibleProjects = isExpanded
                ? projects
                : projects.slice(0, 3);

              return (
                <div
                  key={teamUser._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    {teamUser.avatar ? (
                      <img
                        src={teamUser.avatar}
                        alt={teamUser.name}
                        className="h-14 w-14 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">
                        {getInitials(teamUser.name)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-slate-800">
                        {teamUser.name}
                      </h3>

                      <span
                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          roleStyles[teamUser.role] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {teamUser.role}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                    <Mail size={16} className="shrink-0" />
                    <span className="truncate">{teamUser.email}</span>
                  </div>

                  {/* Admin Role Management */}
                  {isAdmin && teamUser.role !== "Admin" && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => handleRoleChange(teamUser)}
                        disabled={isUpdating || updatingUserId !== null}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          teamUser.role === "Member"
                            ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                            : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        }`}
                      >
                        {isUpdating ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <UserCog size={16} />
                        )}

                        {isUpdating
                          ? "Updating role..."
                          : teamUser.role === "Member"
                            ? "Promote to Manager"
                            : "Demote to Member"}
                      </button>
                    </div>
                  )}

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-600">
                      <FolderKanban size={16} />
                      Projects ({projects.length})
                    </div>

                    {projects.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {visibleProjects.map((project) => (
                          <span
                            key={project._id}
                            className="max-w-full truncate rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
                          >
                            {project.name}
                          </span>
                        ))}

                        {projects.length > 3 && (
                          <button
                            type="button"
                            onClick={() => toggleProjects(teamUser._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600 transition hover:bg-blue-100"
                          >
                            {isExpanded ? (
                              <>
                                Show less
                                <ChevronUp size={13} />
                              </>
                            ) : (
                              <>
                                +{projects.length - 3} more
                                <ChevronDown size={13} />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        No projects assigned
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && filteredUsers.length > 0 && (
          <p className="text-center text-xs text-slate-400">
            Showing {filteredUsers.length} of {users.length} team members
          </p>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Team;
