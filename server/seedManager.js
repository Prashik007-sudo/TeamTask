
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";

dotenv.config();

const seedManager = async () => {
  try {
    await connectDB();

    const managerEmail = "manager@teamtask.local";

    const existingManager = await User.findOne({
      email: managerEmail,
    });

    if (existingManager) {
      console.log("Manager account already exists.");
      return;
    }

    const manager = await User.create({
      name: "Team Manager",
      email: managerEmail,
      password: "Manager@12345",
      role: "Manager",
    });

    console.log("Manager account created successfully.");
    console.log("Email:", manager.email);
    console.log("Role:", manager.role);
  } catch (error) {
    console.error("Manager creation failed:", error.message);
  } finally {
    await mongoose.connection.close();
  }
};

seedManager();
