
import api from "./api";

// Get notifications for the logged-in user
export const getNotifications = async () => {
  const response = await api.get("/notifications");
  return response.data;
};

// Mark a specific notification as read
export const markNotificationAsRead = async (notificationId) => {
  const response = await api.put(
    `/notifications/${notificationId}/read`
  );

  return response.data;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
  const response = await api.put("/notifications/read-all");
  return response.data;
};
