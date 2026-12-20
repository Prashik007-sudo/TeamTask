import api from "./api";

// Get all active users
export const getUsers = async () => {
  const response = await api.get("/users");
  return response.data;
};