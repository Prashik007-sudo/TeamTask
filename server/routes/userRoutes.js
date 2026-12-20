import express from "express";
import { getUsers } from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Get all active users (Admin and Manager only)
router.get("/", protect, authorize("Admin", "Manager"), getUsers);

export default router;