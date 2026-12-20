
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";

export const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    let projectFilter = {};
    let taskFilter = {};

    // Apply filters according to user role
    if (role === "Admin") {
      // Admin can see everything
      projectFilter = {};
      taskFilter = {};

    } else if (role === "Manager") {
      // Manager sees projects they manage
      projectFilter = { manager: userId };

      const managedProjects = await Project.find(projectFilter).select("_id");

      const projectIds = managedProjects.map(
        (project) => project._id
      );

      taskFilter = { project: { $in: projectIds } };

    } else {
      // Member sees projects they belong to
      projectFilter = { members: userId };

      // Member sees tasks assigned to them
      taskFilter = { assignedTo: userId };
    }

    // Get project and task statistics
    const [
      totalProjects,
      totalTasks,
      todoTasks,
      inProgressTasks,
      reviewTasks,
      completedTasks,
      upcomingTasks,
      recentProjects,
    ] = await Promise.all([
      Project.countDocuments(projectFilter),

      Task.countDocuments(taskFilter),

      Task.countDocuments({
        ...taskFilter,
        status: "Todo",
      }),

      Task.countDocuments({
        ...taskFilter,
        status: "In Progress",
      }),

      Task.countDocuments({
        ...taskFilter,
        status: "Review",
      }),

      Task.countDocuments({
        ...taskFilter,
        status: "Done",
      }),

      Task.find({
        ...taskFilter,
        dueDate: { $gte: new Date() },
        status: { $ne: "Done" },
      })
        .populate("project", "name")
        .populate("assignedTo", "name email")
        .sort({ dueDate: 1 })
        .limit(5),

      Project.find(projectFilter)
        .populate("manager", "name email")
        .sort({ updatedAt: -1 })
        .limit(5),
    ]);

    // Admin-only user count
    const totalUsers =
      role === "Admin" ? await User.countDocuments() : null;

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics retrieved successfully.",

      stats: {
        totalUsers,
        totalProjects,
        totalTasks,
        todoTasks,
        inProgressTasks,
        reviewTasks,
        completedTasks,
      },

      upcomingTasks,
      recentProjects,
    });

  } catch (error) {
    console.error("Dashboard statistics error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard statistics.",
    });
  }
};
