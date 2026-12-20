
import { useEffect, useState } from "react";
import {
  Activity,
  FolderKanban,
  CheckSquare,
  UserPlus,
  Pencil,
  Trash2,
  RefreshCw,
  AlertCircle,
  Loader2,
  Clock,
} from "lucide-react";

import { getActivities } from "../../services/activityService";

const activityConfig = {
  PROJECT_CREATED: {
    label: "Project Created",
    icon: FolderKanban,
    color: "text-blue-600",
    background: "bg-blue-100",
  },
  PROJECT_UPDATED: {
    label: "Project Updated",
    icon: Pencil,
    color: "text-purple-600",
    background: "bg-purple-100",
  },
  PROJECT_DELETED: {
    label: "Project Deleted",
    icon: Trash2,
    color: "text-red-600",
    background: "bg-red-100",
  },
  TASK_CREATED: {
    label: "Task Created",
    icon: CheckSquare,
    color: "text-green-600",
    background: "bg-green-100",
  },
  TASK_UPDATED: {
    label: "Task Updated",
    icon: Pencil,
    color: "text-purple-600",
    background: "bg-purple-100",
  },
  TASK_STATUS_CHANGED: {
    label: "Status Changed",
    icon: RefreshCw,
    color: "text-orange-600",
    background: "bg-orange-100",
  },
  TASK_ASSIGNED: {
    label: "Task Assigned",
    icon: UserPlus,
    color: "text-indigo-600",
    background: "bg-indigo-100",
  },
  TASK_DELETED: {
    label: "Task Deleted",
    icon: Trash2,
    color: "text-red-600",
    background: "bg-red-100",
  },
};

const formatDate = (date) => {
  if (!date) return "Unknown date";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const ActivityFeed = ({ limit = 10, projectId = null }) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const filters = { limit };

      if (projectId) {
        filters.project = projectId;
      }

      const data = await getActivities(filters);

      setActivities(data.activities || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load activity history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, [projectId, limit]);

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-8">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm text-slate-500">
          Loading activity history...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-center gap-2 text-red-600">
          <AlertCircle size={18} />
          <p className="text-sm font-medium">{error}</p>
        </div>

        <button
          onClick={fetchActivities}
          className="mt-3 flex items-center gap-2 text-sm font-medium text-red-700 hover:underline"
        >
          <RefreshCw size={14} />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <Activity size={19} className="text-indigo-600" />
            Activity History
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Recent project and task updates
          </p>
        </div>

        <button
          onClick={fetchActivities}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600"
          title="Refresh activities"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
          <div className="mb-3 rounded-full bg-slate-100 p-4">
            <Activity size={25} className="text-slate-400" />
          </div>

          <p className="text-sm font-medium text-slate-700">
            No activities yet
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Project and task activities will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {activities.map((item) => {
            const config =
              activityConfig[item.action] || {
                label: item.action,
                icon: Activity,
                color: "text-slate-600",
                background: "bg-slate-100",
              };

            const Icon = config.icon;

            return (
              <div
                key={item._id}
                className="flex gap-3 px-5 py-4 transition hover:bg-slate-50"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${config.background}`}
                >
                  <Icon size={18} className={config.color} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${config.color}`}
                    >
                      {config.label}
                    </span>

                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Clock size={12} />
                      {formatDate(item.createdAt)}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-slate-700">
                    {item.description}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2">
                    {item.actor?.name && (
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                        By {item.actor.name}
                      </span>
                    )}

                    {item.project?.name && (
                      <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs text-indigo-700">
                        {item.project.name}
                      </span>
                    )}

                    {item.task?.title && (
                      <span className="rounded-md bg-green-50 px-2 py-1 text-xs text-green-700">
                        {item.task.title}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ActivityFeed;
