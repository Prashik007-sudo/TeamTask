
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";

dotenv.config();

const testRelationships = async () => {
  let manager;
  let member;
  let project;
  let task;

  try {
    await connectDB();

    // Create temporary users
    manager = await User.create({
      name: "Test Manager",
      email: `manager-${Date.now()}@example.com`,
      password: "testpassword123",
      role: "Manager",
    });

    member = await User.create({
      name: "Test Member",
      email: `member-${Date.now()}@example.com`,
      password: "testpassword123",
      role: "Member",
    });

    // Create a project linked to both users
    project = await Project.create({
      name: "Test Project",
      description: "Testing MongoDB relationships",
      manager: manager._id,
      members: [manager._id, member._id],
      createdBy: manager._id,
    });

    // Create a task linked to the project and member
    task = await Task.create({
      title: "Test Task",
      description: "Verify database references",
      project: project._id,
      assignedTo: member._id,
      assignedBy: manager._id,
    });

    // Retrieve records with populated references
    const savedProject = await Project.findById(project._id)
      .populate("manager", "name email")
      .populate("members", "name email");

    const savedTask = await Task.findById(task._id)
      .populate("project", "name")
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    console.log("\n--- PROJECT RELATIONSHIP TEST ---");
    console.log("Project:", savedProject.name);
    console.log("Manager:", savedProject.manager.name);
    console.log(
      "Members:",
      savedProject.members.map((user) => user.name)
    );

    console.log("\n--- TASK RELATIONSHIP TEST ---");
    console.log("Task:", savedTask.title);
    console.log("Project:", savedTask.project.name);
    console.log("Assigned To:", savedTask.assignedTo.name);
    console.log("Assigned By:", savedTask.assignedBy.name);

    console.log("\nAll relationship tests passed!");

  } catch (error) {
    console.error("Relationship test failed:", error.message);
  } finally {
    if (task) await Task.findByIdAndDelete(task._id);
    if (project) await Project.findByIdAndDelete(project._id);
    if (member) await User.findByIdAndDelete(member._id);
    if (manager) await User.findByIdAndDelete(manager._id);

    await mongoose.disconnect();
    console.log("\nTemporary test records cleaned up.");
  }
};

testRelationships();
