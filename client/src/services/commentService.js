
import api from "./api";

// Get all comments for a specific task
export const getTaskComments = async (taskId) => {
  const response = await api.get(`/comments/${taskId}`);
  return response.data;
};

// Add a new comment to a task
export const addComment = async (taskId, message) => {
  const response = await api.post("/comments", {
    taskId,
    message,
  });

  return response.data;
};
