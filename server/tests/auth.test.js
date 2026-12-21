
import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";

process.env.JWT_SECRET = "teamtask_test_secret_123456";

const mongoServer = await MongoMemoryServer.create();

await mongoose.connect(mongoServer.getUri());

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/User.js");

const createToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

before(async () => {
  console.log("Connected to temporary test database.");
});

beforeEach(async () => {
  await User.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  console.log("Temporary test database disconnected.");
});

test("GET /api/health should return API status", async () => {
  const response = await request(app).get("/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

test("Registration should create a Member account", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
      role: "Admin",
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.equal(response.body.user.role, "Member");
  assert.ok(response.body.token);

  const savedUser = await User.findOne({
    email: "test@example.com",
  }).select("+password");

  assert.ok(savedUser);
  assert.notEqual(savedUser.password, "password123");
  assert.equal(
    await savedUser.comparePassword("password123"),
    true
  );
});

test("Registration should reject missing fields", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "test@example.com",
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("Registration should reject a short password", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "test@example.com",
      password: "123",
    });

  assert.equal(response.status, 400);
});

test("Registration should reject duplicate email addresses", async () => {
  await User.create({
    name: "Existing User",
    email: "test@example.com",
    password: "password123",
  });

  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Another User",
      email: "test@example.com",
      password: "password123",
    });

  assert.equal(response.status, 409);
});

test("Login should succeed with correct credentials", async () => {
  await User.create({
    name: "Login User",
    email: "login@example.com",
    password: "password123",
  });

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "login@example.com",
      password: "password123",
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.ok(response.body.token);
  assert.equal(response.body.user.email, "login@example.com");
});

test("Login should reject an incorrect password", async () => {
  await User.create({
    name: "Login User",
    email: "login@example.com",
    password: "password123",
  });

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "login@example.com",
      password: "wrongpassword",
    });

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});

test("Login should reject missing credentials", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "login@example.com",
    });

  assert.equal(response.status, 400);
});

test("Login should reject a deactivated account", async () => {
  await User.create({
    name: "Inactive User",
    email: "inactive@example.com",
    password: "password123",
    isActive: false,
  });

  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "inactive@example.com",
      password: "password123",
    });

  assert.equal(response.status, 403);
});

// JWT authentication middleware tests

test("Protected route should reject requests without a token", async () => {
  const response = await request(app)
    .get("/api/dashboard/stats");

  assert.equal(response.status, 401);
});

test("Protected route should reject an invalid token", async () => {
  const response = await request(app)
    .get("/api/dashboard/stats")
    .set("Authorization", "Bearer invalid.token.value");

  assert.equal(response.status, 401);
});

test("Protected route should reject an expired token", async () => {
  const user = await User.create({
    name: "Expired Token User",
    email: "expired@example.com",
    password: "password123",
  });

  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "-1s" }
  );

  const response = await request(app)
    .get("/api/dashboard/stats")
    .set("Authorization", `Bearer ${token}`);

  assert.equal(response.status, 401);
});

test("Protected route should reject a token belonging to an inactive user", async () => {
  const user = await User.create({
    name: "Inactive Token User",
    email: "inactive-token@example.com",
    password: "password123",
    isActive: false,
  });

  const token = createToken(user._id);

  const response = await request(app)
    .get("/api/dashboard/stats")
    .set("Authorization", `Bearer ${token}`);

  assert.equal(response.status, 401);
});

test("Protected route should allow a valid active user token", async () => {
  const user = await User.create({
    name: "Active Token User",
    email: "active-token@example.com",
    password: "password123",
  });

  const token = createToken(user._id);

  const response = await request(app)
    .get("/api/dashboard/stats")
    .set("Authorization", `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

// Role-based authorization tests

test("Admin should be able to promote a Member to Manager", async () => {
  const admin = await User.create({
    name: "Test Admin",
    email: "admin@example.com",
    password: "password123",
    role: "Admin",
  });

  const member = await User.create({
    name: "Test Member",
    email: "member@example.com",
    password: "password123",
    role: "Member",
  });

  const token = createToken(admin._id);

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${token}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.user.role, "Manager");

  const updatedUser = await User.findById(member._id);

  assert.equal(updatedUser.role, "Manager");
});

test("Manager should not be allowed to change user roles", async () => {
  const manager = await User.create({
    name: "Test Manager",
    email: "manager@example.com",
    password: "password123",
    role: "Manager",
  });

  const member = await User.create({
    name: "Test Member",
    email: "member@example.com",
    password: "password123",
    role: "Member",
  });

  const token = createToken(manager._id);

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${token}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 403);

  const unchangedUser = await User.findById(member._id);

  assert.equal(unchangedUser.role, "Member");
});

test("Member should not be allowed to change user roles", async () => {
  const member = await User.create({
    name: "Test Member",
    email: "member@example.com",
    password: "password123",
    role: "Member",
  });

  const anotherMember = await User.create({
    name: "Another Member",
    email: "another@example.com",
    password: "password123",
    role: "Member",
  });

  const token = createToken(member._id);

  const response = await request(app)
    .put(`/api/users/${anotherMember._id}/role`)
    .set("Authorization", `Bearer ${token}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 403);
});

test("Role update should reject requests without authentication", async () => {
  const member = await User.create({
    name: "Test Member",
    email: "member@example.com",
    password: "password123",
  });

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .send({ role: "Manager" });

  assert.equal(response.status, 401);
});

test("Admin should not be able to change another Admin's role", async () => {
  const admin = await User.create({
    name: "Test Admin",
    email: "admin@example.com",
    password: "password123",
    role: "Admin",
  });

  const anotherAdmin = await User.create({
    name: "Another Admin",
    email: "another-admin@example.com",
    password: "password123",
    role: "Admin",
  });

  const token = createToken(admin._id);

  const response = await request(app)
    .put(`/api/users/${anotherAdmin._id}/role`)
    .set("Authorization", `Bearer ${token}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 403);
});

test("Role update should reject assigning the Admin role", async () => {
  const admin = await User.create({
    name: "Test Admin",
    email: "admin@example.com",
    password: "password123",
    role: "Admin",
  });

  const member = await User.create({
    name: "Test Member",
    email: "member@example.com",
    password: "password123",
  });

  const token = createToken(admin._id);

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${token}`)
    .send({ role: "Admin" });

  assert.equal(response.status, 400);
});

test("Role update should reject an invalid user ID", async () => {
  const admin = await User.create({
    name: "Test Admin",
    email: "admin@example.com",
    password: "password123",
    role: "Admin",
  });

  const token = createToken(admin._id);

  const response = await request(app)
    .put("/api/users/invalid-id/role")
    .set("Authorization", `Bearer ${token}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 400);
});
