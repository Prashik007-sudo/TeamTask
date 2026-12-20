
import express from "express";

import {
  getTaskComments,
  addComment,
} from "../controllers/commentController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get comments for a specific task
router.get("/:taskId", protect, getTaskComments);

// Add a comment to a task
router.post("/", protect, addComment);

export default router;
