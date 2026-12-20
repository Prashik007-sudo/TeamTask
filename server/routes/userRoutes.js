
import express from "express";
import {
  getUsers,
  updateUserRole,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Get team directory for the authenticated user
router.get("/", protect, getUsers);

// Update a user's role (Admin only)
router.put("/:id/role", protect, authorize("Admin"), updateUserRole);

export default router;
