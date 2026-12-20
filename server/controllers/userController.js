
import mongoose from "mongoose";
import User from "../models/User.js";
import Project from "../models/Project.js";
import logActivity from "../utils/logActivity.js";

// @desc    Get team directory
// @route   GET /api/users
// @access  All authenticated users
export const getUsers = async (req, res) => {
  try {
    let projects = [];
    let userFilter = { isActive: true };

    // Admins and Managers can view all active users
    if (["Admin", "Manager"].includes(req.user.role)) {
      projects = await Project.find().select("name manager members");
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
              (memberId) => String(memberId) === String(user._id)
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

// @desc    Update a user's role
// @route   PUT /api/users/:id/role
// @access  Admin only
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    // Only Member and Manager roles can be assigned through this endpoint
    if (!["Member", "Manager"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be either Member or Manager.",
      });
    }

    // Find an active user
    const user = await User.findOne({
      _id: id,
      isActive: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Active user not found.",
      });
    }

    // Admin accounts must remain unchanged through this endpoint
    if (user.role === "Admin") {
      return res.status(403).json({
        success: false,
        message: "Admin roles cannot be changed through this endpoint.",
      });
    }

    // Avoid unnecessary updates
    if (user.role === role) {
      return res.status(200).json({
        success: true,
        message: `User already has the ${role} role.`,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
      });
    }

    const previousRole = user.role;

    // Update and save the new role
    user.role = role;
    await user.save();

    // Record the role change in Activity History
    await logActivity({
      actor: req.user._id,
      action: "USER_ROLE_UPDATED",
      description: `${req.user.name} changed ${user.name}'s role from ${previousRole} to ${role}.`,
    });

    return res.status(200).json({
      success: true,
      message: `${user.name}'s role updated from ${previousRole} to ${role}.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error("Update user role error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update user role.",
    });
  }
};
