
import User from "../models/User.js";
import Project from "../models/Project.js";

// @desc    Get team directory
// @route   GET /api/users
// @access  All authenticated users
export const getUsers = async (req, res) => {
  try {
    let projects = [];
    let userFilter = { isActive: true };

    // Admins and Managers can view all active users
    if (["Admin", "Manager"].includes(req.user.role)) {
      projects = await Project.find()
        .select("name manager members");
    } else {
      // Members can only view people from their projects
      projects = await Project.find({
        members: req.user._id,
      }).select("name manager members");

      const visibleUserIds = new Set();

      projects.forEach((project) => {
        visibleUserIds.add(String(project.manager));

        project.members.forEach((memberId) => {
          visibleUserIds.add(String(memberId));
        });
      });

      // Include the logged-in member
      visibleUserIds.add(String(req.user._id));

      userFilter._id = {
        $in: [...visibleUserIds],
      };
    }

    const users = await User.find(userFilter)
      .select("name email role avatar")
      .sort({ name: 1 });

    // Associate each user with their projects
    const formattedUsers = users.map((user) => {
      const userProjects = projects
        .filter(
          (project) =>
            String(project.manager) === String(user._id) ||
            project.members.some(
              (memberId) =>
                String(memberId) === String(user._id)
            )
        )
        .map((project) => ({
          _id: project._id,
          name: project.name,
        }));

      return {
        ...user.toObject(),
        projects: userProjects,
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedUsers.length,
      users: formattedUsers,
    });
  } catch (error) {
    console.error("Get team directory error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve team directory.",
    });
  }
};
