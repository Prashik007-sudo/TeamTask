
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Check,
  Clock,
  MessageSquare,
  FolderKanban,
  ListTodo,
  RefreshCw,
  AlertCircle,
  Inbox,
} from "lucide-react";

import DashboardLayout from "../components/layout/DashboardLayout";

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/notificationService";

const notificationIcons = {
  "Task Assigned": ListTodo,
  "Task Updated": Clock,
  "Task Completed": CheckCheck,
  "New Comment": MessageSquare,
  "Project Updated": FolderKanban,
};

const formatDate = (date) => {
  const notificationDate = new Date(date);

  return notificationDate.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getNotifications();

      setNotifications(response.notifications || []);
      setUnreadCount(response.unreadCount || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (notificationId) => {
    try {
      setUpdatingId(notificationId);

      await markNotificationAsRead(notificationId);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notification."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAll(true);
      setError("");

      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Notifications
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Stay updated with your project activities here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
              {unreadCount} unread
            </div>

            <button
              onClick={fetchNotifications}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0 || markingAll}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck size={16} />
              {markingAll ? "Updating..." : "Mark all as read"}
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Notification List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <RefreshCw
                size={28}
                className="animate-spin text-blue-600"
              />
              <p className="mt-4 text-sm text-slate-500">
                Loading notifications...
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="rounded-full bg-slate-100 p-5">
                <Inbox size={32} className="text-slate-400" />
              </div>

              <h2 className="mt-5 text-lg font-semibold text-slate-800">
                You're all caught up!
              </h2>

              <p className="mt-2 max-w-sm text-sm text-slate-500">
                You don't have any notifications yet. New project and task
                updates will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => {
                const Icon =
                  notificationIcons[notification.type] || Bell;

                return (
                  <div
                    key={notification._id}
                    className={`flex flex-col gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-start ${
                      !notification.isRead ? "bg-blue-50/50" : ""
                    }`}
                  >
                    {/* Notification Icon */}
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        notification.isRead
                          ? "bg-slate-100 text-slate-500"
                          : "bg-blue-100 text-blue-600"
                      }`}
                    >
                      <Icon size={21} />
                    </div>

                    {/* Notification Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-800">
                          {notification.type}
                        </h3>

                        {!notification.isRead && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                      </div>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {notification.message}
                      </p>

                      {notification.sender && (
                        <p className="mt-2 text-xs text-slate-500">
                          From: {notification.sender.name}
                        </p>
                      )}

                      {notification.relatedProject && (
                        <p className="mt-1 text-xs text-slate-500">
                          Project: {notification.relatedProject.name}
                        </p>
                      )}

                      {notification.relatedTask && (
                        <p className="mt-1 text-xs text-slate-500">
                          Task: {notification.relatedTask.title}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-slate-400">
                        {formatDate(notification.createdAt)}
                      </p>
                    </div>

                    {/* Mark as Read */}
                    {!notification.isRead && (
                      <button
                        onClick={() =>
                          handleMarkAsRead(notification._id)
                        }
                        disabled={updatingId === notification._id}
                        className="flex shrink-0 items-center gap-2 self-start rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Check size={14} />
                        {updatingId === notification._id
                          ? "Updating..."
                          : "Mark as read"}
                      </button>
                    )}

                    {notification.isRead && (
                      <span className="shrink-0 self-start rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
                        Read
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
