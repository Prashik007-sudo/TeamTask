import express from "express";

import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from "../controllers/taskController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Create a task (Admin and Manager only)
router.post(
  "/",
  protect,
  authorize("Admin", "Manager"),
  createTask
);

// Get all accessible tasks
router.get(
  "/",
  protect,
  getTasks
);

// Get a single task
router.get(
  "/:id",
  protect,
  getTaskById
);

// Update task details or status
router.put(
  "/:id",
  protect,
  updateTask
);

// Delete a task (Admin and Manager only)
router.delete(
  "/:id",
  protect,
  authorize("Admin", "Manager"),
  deleteTask
);

export default router;