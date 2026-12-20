
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const seedAdmin = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Read Admin credentials from environment variables
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Admin environment variables are missing.");
    }

    if (ADMIN_PASSWORD.length < 8) {
      throw new Error("Admin password must be at least 8 characters.");
    }

    // Check whether the email already exists
    const existingUser = await User.findOne({
      email: ADMIN_EMAIL.toLowerCase().trim(),
    });

    if (existingUser) {
      if (existingUser.role === "Admin") {
        console.log("Admin account already exists. No changes made.");
        return;
      }

      throw new Error(
        "This email already belongs to a non-Admin account."
      );
    }

    // Create Admin account
    // Password is automatically hashed by the User model
    const admin = await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: "Admin",
    });

    console.log("Admin account created successfully.");
    console.log("Admin ID:", admin._id);
    console.log("Admin Email:", admin.email);
    console.log("Admin Role:", admin.role);

  } catch (error) {
    console.error("Admin seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

seedAdmin();
