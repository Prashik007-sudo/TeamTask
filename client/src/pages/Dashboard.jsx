
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FolderKanban,
  CheckSquare,
  Clock,
  CheckCircle,
  ArrowUpRight,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";
import UpcomingTasks from "../components/dashboard/UpcomingTasks";
import RecentProjects from "../components/dashboard/RecentProjects";
import ActivityFeed from "../components/dashboard/ActivityFeed";

import { useAuth } from "../context/AuthContext";
import { getDashboardStats } from "../services/dashboardService";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard data from backend
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getDashboardStats();
        setDashboardData(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load dashboard data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Dashboard statistics
  const stats = [
    {
      title: "Total Projects",
      value: dashboardData?.stats?.totalProjects ?? 0,
      change: "Projects available to you",
      icon: FolderKanban,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Tasks",
      value: dashboardData?.stats?.totalTasks ?? 0,
      change: "Tasks assigned or accessible",
      icon: CheckSquare,
      color: "bg-purple-100 text-purple-600",
    },
    {
      title: "In Progress",
      value: dashboardData?.stats?.inProgressTasks ?? 0,
      change: "Tasks currently active",
      icon: Clock,
      color: "bg-orange-100 text-orange-600",
    },
    {
      title: "Completed",
      value: dashboardData?.stats?.completedTasks ?? 0,
      change: "Tasks completed",
      icon: CheckCircle,
      color: "bg-green-100 text-green-600",
    },
  ];

  // Task status overview
  const taskOverview = [
    {
      name: "To Do",
      count: dashboardData?.stats?.todoTasks ?? 0,
      color: "bg-slate-400",
    },
    {
      name: "In Progress",
      count: dashboardData?.stats?.inProgressTasks ?? 0,
      color: "bg-blue-500",
    },
    {
      name: "Review",
      count: dashboardData?.stats?.reviewTasks ?? 0,
      color: "bg-orange-500",
    },
    {
      name: "Completed",
      count: dashboardData?.stats?.completedTasks ?? 0,
      color: "bg-green-500",
    },
  ];

  const totalTasks = taskOverview.reduce(
    (total, item) => total + item.count,
    0
  );

  // Dashboard quick actions
  const quickActions = [
    {
      name: "Create New Project",
      path: "/projects",
    },
    {
      name: "Assign a Task",
      path: "/tasks",
    },
    {
      name: "View Team Members",
      path: "/team",
    },
    {
      name: "Check Notifications",
      path: "/notifications",
    },
  ];

  return (
    <DashboardLayout>
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome back, {user?.name || "User"}! 👋
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Here's an overview of your team's work and progress.
        </p>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          Loading dashboard data...
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
          {error}

          <button
            onClick={() => window.location.reload()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Dashboard Content */}
      {!loading && !error && (
        <>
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

                <button
                  onClick={() => navigate("/tasks")}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  View all
                </button>
              </div>

              <div className="mt-8 space-y-6">
                {taskOverview.map((item) => {
                  const percentage =
                    totalTasks > 0
                      ? (item.count / totalTasks) * 100
                      : 0;

                  return (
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
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800">
                Quick Actions
              </h3>

              <div className="mt-6 space-y-3">
                {quickActions.map((action) => (
                  <button
                    key={action.name}
                    onClick={() => navigate(action.path)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    {action.name}
                    <ArrowUpRight size={17} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Upcoming Tasks and Recent Projects */}
          <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <UpcomingTasks
              tasks={dashboardData?.upcomingTasks || []}
            />

            <RecentProjects
              projects={dashboardData?.recentProjects || []}
            />
          </div>

          {/* Activity History */}
          <div className="mt-8">
            <ActivityFeed limit={10} />
          </div>
        </>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;
