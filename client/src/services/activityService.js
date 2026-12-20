
import api from "./api";

// Get activities accessible to the logged-in user
export const getActivities = async (filters = {}) => {
  const response = await api.get("/activities", {
    params: filters,
  });

  return response.data;
};
