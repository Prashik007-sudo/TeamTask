
import mongoose from "mongoose";

import Activity from "../models/Activity.js";
import Project from "../models/Project.js";

// @desc    Get activities accessible to the logged-in user
// @route   GET /api/activities
// @access  Admin, Manager, Member

export const getActivities = async (req, res) => {
  try {
    let activityFilter = {};

    // Admin can view all activities
    if (req.user.role === "Admin") {
      activityFilter = {};

    // Manager can view activities from managed projects
    } else if (req.user.role === "Manager") {
      const managedProjects = await Project.find({
        manager: req.user._id,
      }).select("_id");

      const projectIds = managedProjects.map(
        (project) => project._id
      );

      activityFilter = {
        project: { $in: projectIds },
      };

    // Member can view activities from projects they belong to
    } else if (req.user.role === "Member") {
      const memberProjects = await Project.find({
        members: req.user._id,
      }).select("_id");

      const projectIds = memberProjects.map(
        (project) => project._id
      );

      activityFilter = {
        project: { $in: projectIds },
      };

    } else {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view activities.",
      });
    }

    // Optional project filter
    const { project, limit = 50 } = req.query;

    if (project) {
      if (!mongoose.isValidObjectId(project)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID.",
        });
      }

      if (req.user.role === "Manager" || req.user.role === "Member") {
        const accessibleProjectIds = activityFilter.project.$in.map(
          (id) => String(id)
        );

        if (!accessibleProjectIds.includes(String(project))) {
          return res.status(403).json({
            success: false,
            message: "You do not have access to this project.",
          });
        }
      }

      activityFilter.project = project;
    }

    // Validate result limit
    const parsedLimit = Number(limit);

    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 100.",
      });
    }

    // Retrieve activities with actor information
    const activities = await Activity.find(activityFilter)
      .populate("actor", "name email avatar role")
      .populate("project", "name")
      .populate("task", "title status")
      .sort({ createdAt: -1 })
      .limit(parsedLimit);

    return res.status(200).json({
      success: true,
      count: activities.length,
      activities,
    });

  } catch (error) {
    console.error("Get activities error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching activities.",
    });
  }
};
