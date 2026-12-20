
import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get dashboard statistics (authenticated users only)
router.get("/stats", protect, getDashboardStats);

export default router;
