
import Project from "../models/Project.js";
import User from "../models/User.js";
import logActivity from "../utils/logActivity.js";
import createNotification from "../utils/createNotification.js";

// @desc    Create a new project
// @route   POST /api/projects
// @access  Admin, Manager
export const createProject = async (req, res) => {
  try {
    const {
      name,
      description,
      manager,
      members,
      status,
      startDate,
      dueDate,
    } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required.",
      });
    }

    let managerId = req.user._id;

    if (manager) {
      const managerUser = await User.findOne({
        _id: manager,
        isActive: true,
      });

      if (!managerUser || !["Admin", "Manager"].includes(managerUser.role)) {
        return res.status(400).json({
          success: false,
          message: "Selected project manager is invalid.",
        });
      }

      managerId = managerUser._id;
    }

    const memberIds = members || [];

    if (!Array.isArray(memberIds)) {
      return res.status(400).json({
        success: false,
        message: "Members must be provided as an array.",
      });
    }

    const uniqueMemberIds = [...new Set(memberIds.map(String))];

    const validMembers = await User.find({
      _id: { $in: uniqueMemberIds },
      isActive: true,
    }).select("_id");

    if (validMembers.length !== uniqueMemberIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more selected members are invalid.",
      });
    }

    const project = await Project.create({
      name: name.trim(),
      description,
      manager: managerId,
      members: uniqueMemberIds,
      status: status || "Planning",
      startDate,
      dueDate,
      createdBy: req.user._id,
    });

    // Record project creation
    await logActivity({
      actor: req.user._id,
      action: "PROJECT_CREATED",
      project: project._id,
      description: `Created project "${project.name}"`,
    });

    const populatedProject = await Project.findById(project._id)
      .populate("manager", "name email role")
      .populate("members", "name email role")
      .populate("createdBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Project created successfully.",
      project: populatedProject,
    });
  } catch (error) {
    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create project.",
    });
  }
};


// @desc    Get all projects accessible to the logged-in user
// @route   GET /api/projects
// @access  Admin, Manager, Member
export const getProjects = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "Manager") {
      filter = { manager: req.user._id };
    } else if (req.user.role === "Member") {
      filter = { members: req.user._id };
    }

    const projects = await Project.find(filter)
      .populate("manager", "name email role")
      .populate("members", "name email role")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve projects.",
    });
  }
};


// @desc    Get a single project by ID
// @route   GET /api/projects/:id
// @access  Admin, Manager, Member
export const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate("manager", "name email role")
      .populate("members", "name email role")
      .populate("createdBy", "name email");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isAdmin = req.user.role === "Admin";

    const isManager =
      req.user.role === "Manager" &&
      project.manager._id.toString() === req.user._id.toString();

    const isMember =
      req.user.role === "Member" &&
      project.members.some(
        (member) => member._id.toString() === req.user._id.toString()
      );

    if (!isAdmin && !isManager && !isMember) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this project.",
      });
    }

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    console.error("Get project by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve project details.",
    });
  }
};


// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Admin, Project Manager
export const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isAdmin = req.user.role === "Admin";

    const isManager =
      req.user.role === "Manager" &&
      project.manager.toString() === req.user._id.toString();

    if (!isAdmin && !isManager) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this project.",
      });
    }

    const {
      name,
      description,
      manager,
      members,
      status,
      startDate,
      dueDate,
    } = req.body;

    // Preserve original project details for comparison
    const originalDetails = {
      name: project.name,
      description: project.description,
      manager: String(project.manager),
      members: project.members.map(String).sort(),
      status: project.status,
      startDate: project.startDate
        ? new Date(project.startDate).toISOString()
        : null,
      dueDate: project.dueDate
        ? new Date(project.dueDate).toISOString()
        : null,
    };

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Project name cannot be empty.",
        });
      }

      project.name = name.trim();
    }

    if (description !== undefined) {
      project.description = description;
    }

    if (manager !== undefined) {
      const managerUser = await User.findOne({
        _id: manager,
        isActive: true,
      });

      if (!managerUser || !["Admin", "Manager"].includes(managerUser.role)) {
        return res.status(400).json({
          success: false,
          message: "Selected project manager is invalid.",
        });
      }

      project.manager = managerUser._id;
    }

    if (members !== undefined) {
      if (!Array.isArray(members)) {
        return res.status(400).json({
          success: false,
          message: "Members must be provided as an array.",
        });
      }

      const uniqueMemberIds = [...new Set(members.map(String))];

      const validMembers = await User.find({
        _id: { $in: uniqueMemberIds },
        isActive: true,
      }).select("_id");

      if (validMembers.length !== uniqueMemberIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more selected members are invalid.",
        });
      }

      project.members = uniqueMemberIds;
    }

    if (status !== undefined) {
      project.status = status;
    }

    if (startDate !== undefined) {
      project.startDate = startDate;
    }

    if (dueDate !== undefined) {
      project.dueDate = dueDate;
    }

    await project.save();

    // Compare old and new project details
    const updatedDetails = {
      name: project.name,
      description: project.description,
      manager: String(project.manager),
      members: project.members.map(String).sort(),
      status: project.status,
      startDate: project.startDate
        ? new Date(project.startDate).toISOString()
        : null,
      dueDate: project.dueDate
        ? new Date(project.dueDate).toISOString()
        : null,
    };

    const detailsChanged = Object.keys(originalDetails).some(
      (key) => {
        if (Array.isArray(originalDetails[key])) {
          return (
            JSON.stringify(originalDetails[key]) !==
            JSON.stringify(updatedDetails[key])
          );
        }

        return originalDetails[key] !== updatedDetails[key];
      }
    );

    if (detailsChanged) {
      // Record project update activity
      await logActivity({
        actor: req.user._id,
        action: "PROJECT_UPDATED",
        project: project._id,
        description: `Updated project "${project.name}"`,
      });

      // Collect the updated project's manager and members
      const participantIds = [
        project.manager,
        ...project.members,
      ]
        .filter(Boolean)
        .map((id) => String(id));

      // Remove duplicate recipients and exclude the person updating
      const recipients = [
        ...new Set(participantIds),
      ].filter((id) => id !== String(req.user._id));

      // Notify project participants
      await Promise.all(
        recipients.map((recipient) =>
          createNotification({
            recipient,
            sender: req.user._id,
            message: `Project "${project.name}" has been updated.`,
            type: "Project Updated",
            relatedProject: project._id,
          })
        )
      );
    }

    const updatedProject = await Project.findById(project._id)
      .populate("manager", "name email role")
      .populate("members", "name email role")
      .populate("createdBy", "name email");

    return res.status(200).json({
      success: true,
      message: "Project updated successfully.",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Update project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update project.",
    });
  }
};


// @desc    Delete a project
// @route   DELETE /api/projects/:id
// @access  Admin, Project Manager
export const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isAdmin = req.user.role === "Admin";

    const isManager =
      req.user.role === "Manager" &&
      project.manager.toString() === req.user._id.toString();

    if (!isAdmin && !isManager) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this project.",
      });
    }

    // Record activity before deleting the project
    await logActivity({
      actor: req.user._id,
      action: "PROJECT_DELETED",
      project: project._id,
      description: `Deleted project "${project.name}"`,
    });

    await project.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully.",
    });
  } catch (error) {
    console.error("Delete project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete project.",
    });
  }
};
