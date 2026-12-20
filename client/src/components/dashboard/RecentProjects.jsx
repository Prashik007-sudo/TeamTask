
import { FolderKanban, CalendarDays } from "lucide-react";

const RecentProjects = ({ projects = [] }) => {
  const formatDate = (date) => {
    if (!date) return "Recently updated";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusStyle = (status) => {
    const styles = {
      Planning: "bg-purple-50 text-purple-600",
      Active: "bg-green-50 text-green-600",
      Completed: "bg-blue-50 text-blue-600",
      "On Hold": "bg-orange-50 text-orange-600",
    };

    return styles[status] || "bg-slate-100 text-slate-600";
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800">
          Recent Projects
        </h3>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
          {projects.length} Projects
        </span>
      </div>

      {projects.length === 0 ? (
        <div className="py-8 text-center">
          <FolderKanban
            size={32}
            className="mx-auto mb-3 text-slate-300"
          />

          <p className="text-sm font-medium text-slate-500">
            No recent projects
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Your recent projects will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">

          {projects.map((project) => (
            <div
              key={project._id}
              className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
            >

              <div className="flex items-start justify-between gap-3">

                <div className="min-w-0">
                  <h4 className="truncate text-sm font-semibold text-slate-800">
                    {project.name}
                  </h4>

                  <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${getStatusStyle(project.status)}`}
                >
                  {project.status}
                </span>

              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">

                <span>
                  Manager: {project.manager?.name || "Not assigned"}
                </span>

                <span className="flex items-center gap-1">
                  <CalendarDays size={14} />
                  {formatDate(project.updatedAt)}
                </span>

              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  );
};

export default RecentProjects;
