
import express from "express";

import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../controllers/projectController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Create a project
router.post(
  "/",
  protect,
  authorize("Admin", "Manager"),
  createProject
);

// Get all accessible projects
router.get(
  "/",
  protect,
  getProjects
);

// Get a single project
router.get(
  "/:id",
  protect,
  getProjectById
);

// Update a project
router.put(
  "/:id",
  protect,
  authorize("Admin", "Manager"),
  updateProject
);

// Delete a project
router.delete(
  "/:id",
  protect,
  authorize("Admin", "Manager"),
  deleteProject
);

export default router;
