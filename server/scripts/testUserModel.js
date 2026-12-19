
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const testUserModel = async () => {
  let testUser;

  try {
    await connectDB();

    testUser = await User.create({
      name: "Test User",
      email: `test-${Date.now()}@example.com`,
      password: "testpassword123",
      role: "Member",
    });

    console.log("User created successfully.");

    const savedUser = await User.findById(testUser._id).select("+password");

    console.log(
      "Password hashed:",
      savedUser.password !== "testpassword123"
    );

    const correctPassword = await savedUser.comparePassword(
      "testpassword123"
    );

    const incorrectPassword = await savedUser.comparePassword(
      "wrongpassword"
    );

    console.log("Correct password accepted:", correctPassword);
    console.log("Incorrect password rejected:", !incorrectPassword);

  } catch (error) {
    console.error("Test failed:", error.message);
  } finally {
    if (testUser) {
      await User.findByIdAndDelete(testUser._id);
      console.log("Temporary test user deleted.");
    }

    await mongoose.disconnect();
  }
};

testUserModel();
