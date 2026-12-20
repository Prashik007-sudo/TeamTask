
import {
  FolderKanban,
  CheckSquare,
  Clock,
  CheckCircle,
  ArrowUpRight,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";

const Dashboard = () => {
  const stats = [
    {
      title: "Total Projects",
      value: "12",
      change: "+2 this month",
      icon: FolderKanban,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Tasks",
      value: "48",
      change: "+8 this week",
      icon: CheckSquare,
      color: "bg-purple-100 text-purple-600",
    },
    {
      title: "In Progress",
      value: "15",
      change: "Tasks currently active",
      icon: Clock,
      color: "bg-orange-100 text-orange-600",
    },
    {
      title: "Completed",
      value: "25",
      change: "Tasks completed",
      icon: CheckCircle,
      color: "bg-green-100 text-green-600",
    },
  ];

  return (
    <DashboardLayout>

      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome back, Prashik! 👋
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Here's an overview of your team's work and progress.
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>

                  <h2 className="mt-3 text-3xl font-bold text-slate-800">
                    {stat.value}
                  </h2>
                </div>

                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={23} />
                </div>

              </div>

              <p className="mt-4 text-xs text-slate-500">
                {stat.change}
              </p>
            </div>
          );
        })}

      </div>

      {/* Lower Dashboard Section */}
      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Task Overview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-800">
              Task Overview
            </h3>

            <button className="text-sm font-medium text-blue-600 hover:text-blue-700">
              View all
            </button>
          </div>

          <div className="mt-8 space-y-6">

            {[
              { name: "To Do", count: 8, width: "17%", color: "bg-slate-400" },
              { name: "In Progress", count: 15, width: "31%", color: "bg-blue-500" },
              { name: "Review", count: 5, width: "10%", color: "bg-orange-500" },
              { name: "Completed", count: 25, width: "52%", color: "bg-green-500" },
            ].map((item) => (
              <div key={item.name}>

                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium text-slate-600">
                    {item.name}
                  </span>

                  <span className="font-semibold text-slate-800">
                    {item.count}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: item.width }}
                  />
                </div>

              </div>
            ))}

          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h3 className="text-lg font-bold text-slate-800">
            Quick Actions
          </h3>

          <div className="mt-6 space-y-3">

            {[
              "Create New Project",
              "Assign a Task",
              "View Team Members",
              "Check Notifications",
            ].map((action) => (
              <button
                key={action}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                {action}
                <ArrowUpRight size={17} />
              </button>
            ))}

          </div>
        </div>

      </div>

    </DashboardLayout>
  );
};

export default Dashboard;
