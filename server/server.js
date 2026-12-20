
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

// Load environment variables
dotenv.config();

// Initialize Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Dashboard routes
app.use("/api/dashboard", dashboardRoutes);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TeamTask API is running successfully!",
  });
});

// Server port
const PORT = process.env.PORT || 5000;

// Connect to MongoDB before starting Express
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`TeamTask server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start TeamTask server:", error.message);
    process.exit(1);
  }
};

startServer();
