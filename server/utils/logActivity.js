
import Activity from "../models/Activity.js";

const logActivity = async ({
  actor,
  action,
  project = null,
  task = null,
  description,
}) => {
  try {
    if (!actor || !action || !description) {
      throw new Error("Actor, action, and description are required.");
    }

    const activity = await Activity.create({
      actor,
      action,
      project,
      task,
      description,
    });

    return activity;
  } catch (error) {
    // Activity logging should not interrupt the main operation.
    console.error("Activity logging failed:", error.message);
    return null;
  }
};

export default logActivity;
