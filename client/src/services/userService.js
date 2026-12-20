
import api from "./api";

// Get all active users
export const getUsers = async () => {
  const response = await api.get("/users");
  return response.data;
};

// Update a user's role (Admin only)
export const updateUserRole = async (userId, role) => {
  const response = await api.put(`/users/${userId}/role`, {
    role,
  });

  return response.data;
};
