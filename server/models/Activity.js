
import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    // User who performed the action
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Type of action performed
    action: {
      type: String,
      enum: [
        "PROJECT_CREATED",
        "PROJECT_UPDATED",
        "PROJECT_DELETED",
        "TASK_CREATED",
        "TASK_UPDATED",
        "TASK_STATUS_CHANGED",
        "TASK_ASSIGNED",
        "TASK_DELETED",
        "USER_ROLE_UPDATED",
      ],
      required: true,
    },

    // Project related to the activity, if applicable
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
    },

    // Task related to the activity, if applicable
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },

    // Human-readable explanation of the activity
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes to retrieve recent project and task activities efficiently
activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ task: 1, createdAt: -1 });
activitySchema.index({ actor: 1, createdAt: -1 });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
