
import express from "express";
import { getUsers } from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get team directory for the authenticated user
router.get("/", protect, getUsers);

export default router;
