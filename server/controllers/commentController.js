
import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import createNotification from "../utils/createNotification.js";

// Check whether the logged-in user can access a task
const canAccessTask = (task, user) => {
  if (user.role === "Admin") {
    return true;
  }

  if (user.role === "Manager") {
    return String(task.project.manager) === String(user._id);
  }

  if (user.role === "Member") {
    return String(task.assignedTo) === String(user._id);
  }

  return false;
};

// Get all comments for a particular task
export const getTaskComments = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Associated project not found.",
      });
    }

    // Attach project information for permission checking
    const taskWithProject = {
      ...task.toObject(),
      project,
    };

    if (!canAccessTask(taskWithProject, req.user)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view these comments.",
      });
    }

    const comments = await Comment.find({
      task: taskId,
    })
      .populate("author", "name email avatar")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
    });
  } catch (error) {
    console.error("Get task comments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve task comments.",
    });
  }
};

// Add a new comment to a task
export const addComment = async (req, res) => {
  try {
    const { taskId, message } = req.body;

    if (!taskId || !message) {
      return res.status(400).json({
        success: false,
        message: "Task ID and comment message are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment message cannot be empty.",
      });
    }

    if (message.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 1000 characters.",
      });
    }

    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Associated project not found.",
      });
    }

    // Attach project information for permission checking
    const taskWithProject = {
      ...task.toObject(),
      project,
    };

    if (!canAccessTask(taskWithProject, req.user)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to comment on this task.",
      });
    }

    const comment = await Comment.create({
      task: taskId,
      author: req.user._id,
      message: message.trim(),
    });

    // Notify the task assignee and original assigner
    const participantIds = [
      task.assignedTo,
      task.assignedBy,
    ]
      .filter(Boolean)
      .map((id) => String(id));

    // Remove duplicate recipients and exclude the comment author
    const recipients = [
      ...new Set(participantIds),
    ].filter((id) => id !== String(req.user._id));

    await Promise.all(
      recipients.map((recipient) =>
        createNotification({
          recipient,
          sender: req.user._id,
          message: `New comment on task: ${task.title}`,
          type: "New Comment",
          relatedProject: project._id,
          relatedTask: task._id,
        })
      )
    );

    const populatedComment = await Comment.findById(comment._id)
      .populate("author", "name email avatar");

    return res.status(201).json({
      success: true,
      message: "Comment added successfully.",
      comment: populatedComment,
    });
  } catch (error) {
    console.error("Add task comment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add comment.",
    });
  }
};
