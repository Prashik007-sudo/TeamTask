
import mongoose from "mongoose";

import Task from "../models/Task.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import logActivity from "../utils/logActivity.js";
import createNotification from "../utils/createNotification.js";

const allowedStatuses = [
  "Todo",
  "In Progress",
  "Review",
  "Done",
];

const allowedPriorities = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

// Strictly validate YYYY-MM-DD and return a Date or null.
const parseDueDate = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (!datePattern.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);

  const parsedDate = new Date(Date.UTC(year, month - 1, day));

  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return null;
  }

  return parsedDate;
};


// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private (Admin, Manager)

export const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      project,
      assignedTo,
      priority,
      dueDate,
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      !project ||
      !assignedTo
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, project and assigned member are required.",
      });
    }

    if (
      !mongoose.isValidObjectId(project) ||
      !mongoose.isValidObjectId(assignedTo)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or assigned member ID.",
      });
    }

    const selectedProject = await Project.findById(project);

    if (!selectedProject) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (
      req.user.role !== "Admin" &&
      (
        req.user.role !== "Manager" ||
        String(selectedProject.manager) !== String(req.user._id)
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to create tasks for this project.",
      });
    }

    const assignedUser = await User.findOne({
      _id: assignedTo,
      isActive: true,
      role: "Member",
    });

    if (!assignedUser) {
      return res.status(404).json({
        success: false,
        message: "Active team member not found.",
      });
    }

    const isProjectMember = selectedProject.members.some(
      (memberId) => String(memberId) === String(assignedUser._id)
    );

    if (!isProjectMember) {
      return res.status(400).json({
        success: false,
        message: "Assigned member does not belong to this project.",
      });
    }

    let parsedDueDate = null;

    if (dueDate !== undefined && dueDate !== null && dueDate !== "") {
      parsedDueDate = parseDueDate(dueDate);

      if (!parsedDueDate) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid due date in YYYY-MM-DD format.",
        });
      }
    }

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority.",
      });
    }

    const task = await Task.create({
      title: title.trim(),
      description:
        typeof description === "string" ? description.trim() : "",
      project: selectedProject._id,
      assignedTo: assignedUser._id,
      assignedBy: req.user._id,
      priority: priority || "Medium",
      dueDate: parsedDueDate,
    });

    // Record task creation
    await logActivity({
      actor: req.user._id,
      action: "TASK_CREATED",
      project: selectedProject._id,
      task: task._id,
      description: `Created task "${task.title}"`,
    });

    // Record initial task assignment
    await logActivity({
      actor: req.user._id,
      action: "TASK_ASSIGNED",
      project: selectedProject._id,
      task: task._id,
      description: `Assigned task "${task.title}" to ${assignedUser.name}`,
    });

    // Notify the assigned member, unless they performed the action
    if (String(assignedUser._id) !== String(req.user._id)) {
      await createNotification({
        recipient: assignedUser._id,
        sender: req.user._id,
        message: `You have been assigned a new task: ${task.title}`,
        type: "Task Assigned",
        relatedProject: selectedProject._id,
        relatedTask: task._id,
      });
    }

    const createdTask = await Task.findById(task._id)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Task created successfully.",
      task: createdTask,
    });

  } catch (error) {
    console.error("Create task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while creating task.",
    });
  }
};


// @desc    Get tasks based on logged-in user's role
// @route   GET /api/tasks
// @access  Private

export const getTasks = async (req, res) => {
  try {
    const { project, status, priority } = req.query;

    let taskFilter = {};

    if (req.user.role === "Admin") {
      taskFilter = {};

    } else if (req.user.role === "Manager") {
      const managedProjects = await Project.find({
        manager: req.user._id,
      }).select("_id");

      const projectIds = managedProjects.map(
        (item) => item._id
      );

      taskFilter = {
        project: { $in: projectIds },
      };

    } else {
      taskFilter = {
        assignedTo: req.user._id,
      };
    }

    // Apply project filter without overriding role restrictions
    if (project) {
      if (!mongoose.isValidObjectId(project)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID.",
        });
      }

      if (req.user.role === "Manager") {
        const managedProjectIds = taskFilter.project.$in.map(
          (id) => String(id)
        );

        if (!managedProjectIds.includes(String(project))) {
          return res.status(403).json({
            success: false,
            message: "You do not have access to this project.",
          });
        }
      }

      taskFilter.project = project;
    }

    if (status) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status.",
        });
      }

      taskFilter.status = status;
    }

    if (priority) {
      if (!allowedPriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority.",
        });
      }

      taskFilter.priority = priority;
    }

    const tasks = await Task.find(taskFilter)
      .populate("project", "name status")
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });

  } catch (error) {
    console.error("Get tasks error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching tasks.",
    });
  }
};


// @desc    Get a single task by ID
// @route   GET /api/tasks/:id
// @access  Private

export const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(id)
      .populate("project", "name status manager")
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    let hasAccess = false;

    if (req.user.role === "Admin") {
      hasAccess = true;

    } else if (req.user.role === "Manager") {
      hasAccess =
        task.project &&
        String(task.project.manager) === String(req.user._id);

    } else if (req.user.role === "Member") {
      hasAccess =
        task.assignedTo &&
        String(task.assignedTo._id) === String(req.user._id);
    }

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this task.",
      });
    }

    return res.status(200).json({
      success: true,
      task,
    });

  } catch (error) {
    console.error("Get task details error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching task details.",
    });
  }
};


// @desc    Update task details or status
// @route   PUT /api/tasks/:id
// @access  Private

export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    const associatedProject = await Project.findById(task.project);

    if (!associatedProject) {
      return res.status(404).json({
        success: false,
        message: "Associated project not found.",
      });
    }

    const isAdmin = req.user.role === "Admin";

    const isManager =
      req.user.role === "Manager" &&
      String(associatedProject.manager) === String(req.user._id);

    const isAssignedMember =
      req.user.role === "Member" &&
      String(task.assignedTo) === String(req.user._id);

    if (!isAdmin && !isManager && !isAssignedMember) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this task.",
      });
    }

    const {
      title,
      description,
      assignedTo,
      priority,
      dueDate,
      status,
    } = req.body;

    if (isAssignedMember) {
      const requestedFields = Object.keys(req.body);

      if (
        requestedFields.length !== 1 ||
        requestedFields[0] !== "status"
      ) {
        return res.status(403).json({
          success: false,
          message: "Members can only update task status.",
        });
      }
    }

    // Keep original values for activity and notification comparison
    const oldStatus = task.status;
    const oldAssignedTo = String(task.assignedTo);

    const originalDetails = {
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString()
        : null,
    };

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status.",
        });
      }

      task.status = status;
    }

    if (isAdmin || isManager) {

      if (title !== undefined) {
        if (typeof title !== "string" || !title.trim()) {
          return res.status(400).json({
            success: false,
            message: "Task title cannot be empty.",
          });
        }

        task.title = title.trim();
      }

      if (description !== undefined) {
        if (typeof description !== "string") {
          return res.status(400).json({
            success: false,
            message: "Invalid task description.",
          });
        }

        task.description = description.trim();
      }

      if (priority !== undefined) {
        if (!allowedPriorities.includes(priority)) {
          return res.status(400).json({
            success: false,
            message: "Invalid task priority.",
          });
        }

        task.priority = priority;
      }

      if (dueDate !== undefined) {
        if (dueDate === null || dueDate === "") {
          task.dueDate = null;

        } else {
          const parsedDueDate = parseDueDate(dueDate);

          if (!parsedDueDate) {
            return res.status(400).json({
              success: false,
              message: "Please provide a valid due date in YYYY-MM-DD format.",
            });
          }

          task.dueDate = parsedDueDate;
        }
      }

      if (assignedTo !== undefined) {
        if (!mongoose.isValidObjectId(assignedTo)) {
          return res.status(400).json({
            success: false,
            message: "Invalid assigned member ID.",
          });
        }

        const assignedUser = await User.findOne({
          _id: assignedTo,
          isActive: true,
          role: "Member",
        });

        if (!assignedUser) {
          return res.status(404).json({
            success: false,
            message: "Active team member not found.",
          });
        }

        const isProjectMember = associatedProject.members.some(
          (memberId) =>
            String(memberId) === String(assignedUser._id)
        );

        if (!isProjectMember) {
          return res.status(400).json({
            success: false,
            message: "Assigned member does not belong to this project.",
          });
        }

        task.assignedTo = assignedUser._id;
      }
    }

    await task.save();

    // Record status changes only when the status actually changes
    if (oldStatus !== task.status) {
      await logActivity({
        actor: req.user._id,
        action: "TASK_STATUS_CHANGED",
        project: associatedProject._id,
        task: task._id,
        description: `Changed task "${task.title}" status from ${oldStatus} to ${task.status}`,
      });

      // Notify the original task assigner about the status change
      const originalAssigner = await User.findById(task.assignedBy);

      if (
        originalAssigner &&
        String(originalAssigner._id) !== String(req.user._id)
      ) {
        await createNotification({
          recipient: originalAssigner._id,
          sender: req.user._id,
          message:
            task.status === "Done"
              ? `Task "${task.title}" has been completed.`
              : `The status of task "${task.title}" changed to ${task.status}.`,
          type:
            task.status === "Done"
              ? "Task Completed"
              : "Task Updated",
          relatedProject: associatedProject._id,
          relatedTask: task._id,
        });
      }
    }

    // Record and notify reassignment only when the assigned user changes
    if (oldAssignedTo !== String(task.assignedTo)) {
      const newAssignedUser = await User.findById(task.assignedTo);

      await logActivity({
        actor: req.user._id,
        action: "TASK_ASSIGNED",
        project: associatedProject._id,
        task: task._id,
        description: `Reassigned task "${task.title}" to ${newAssignedUser?.name || "a team member"}`,
      });

      if (
        newAssignedUser &&
        String(newAssignedUser._id) !== String(req.user._id)
      ) {
        await createNotification({
          recipient: newAssignedUser._id,
          sender: req.user._id,
          message: `You have been assigned a task: ${task.title}`,
          type: "Task Assigned",
          relatedProject: associatedProject._id,
          relatedTask: task._id,
        });
      }
    }

    // Detect changes to task details
    const detailsChanged =
      originalDetails.title !== task.title ||
      originalDetails.description !== task.description ||
      originalDetails.priority !== task.priority ||
      originalDetails.dueDate !== (
        task.dueDate
          ? new Date(task.dueDate).toISOString()
          : null
      );

    if (detailsChanged) {
      await logActivity({
        actor: req.user._id,
        action: "TASK_UPDATED",
        project: associatedProject._id,
        task: task._id,
        description: `Updated details of task "${task.title}"`,
      });
    }

    const updatedTask = await Task.findById(task._id)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    return res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      task: updatedTask,
    });

  } catch (error) {
    console.error("Update task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while updating task.",
    });
  }
};


// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin, Manager)

export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Validate task ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    // 2. Find task
    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    // 3. Find associated project
    const project = await Project.findById(task.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Associated project not found.",
      });
    }

    // 4. Admin can delete any task
    if (req.user.role === "Admin") {
      await task.deleteOne();

      await logActivity({
        actor: req.user._id,
        action: "TASK_DELETED",
        project: project._id,
        task: task._id,
        description: `Deleted task "${task.title}"`,
      });

      return res.status(200).json({
        success: true,
        message: "Task deleted successfully.",
      });
    }

    // 5. Check Manager permission
    if (req.user.role === "Manager") {
      if (String(project.manager) !== String(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to delete this task.",
        });
      }

      await task.deleteOne();

      await logActivity({
        actor: req.user._id,
        action: "TASK_DELETED",
        project: project._id,
        task: task._id,
        description: `Deleted task "${task.title}"`,
      });

      return res.status(200).json({
        success: true,
        message: "Task deleted successfully.",
      });
    }

    // 6. Members cannot delete tasks
    return res.status(403).json({
      success: false,
      message: "Members are not allowed to delete tasks.",
    });

  } catch (error) {
    console.error("Delete task error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting task.",
    });
  }
};
