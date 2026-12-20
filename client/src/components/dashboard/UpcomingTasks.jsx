
import { CalendarDays, Clock } from "lucide-react";

const UpcomingTasks = ({ tasks = [] }) => {
  const formatDate = (date) => {
    if (!date) return "No deadline";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800">
          Upcoming Tasks
        </h3>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
          {tasks.length} Tasks
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="py-8 text-center">
          <CalendarDays
            size={32}
            className="mx-auto mb-3 text-slate-300"
          />

          <p className="text-sm font-medium text-slate-500">
            No upcoming tasks
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Your upcoming deadlines will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">

          {tasks.map((task) => (
            <div
              key={task._id}
              className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
            >

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-semibold text-slate-800">
                    {task.title}
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    {task.project?.name || "No project"}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-orange-50 px-2 py-1 text-xs font-medium text-orange-600">
                  {task.priority || "Normal"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">

                <span className="flex items-center gap-1">
                  <CalendarDays size={14} />
                  {formatDate(task.dueDate)}
                </span>

                <span className="flex items-center gap-1">
                  <Clock size={14} />
                  {task.status || "Todo"}
                </span>

              </div>

            </div>
          ))}

        </div>
      )}

    </div>
  );
};

export default UpcomingTasks;
