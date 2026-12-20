
import express from "express";

import { getActivities } from "../controllers/activityController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get activities accessible to the logged-in user
router.get("/", protect, getActivities);

export default router;
