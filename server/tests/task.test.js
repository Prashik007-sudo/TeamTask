
import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET = "teamtask_test_secret_123456";

let mongoServer;
let app;
let User;
let Project;
let Task;
let Activity;
let Notification;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const appModule = await import("../app.js");
  app = appModule.default;

  User = (await import("../models/User.js")).default;
  Project = (await import("../models/Project.js")).default;
  Task = (await import("../models/Task.js")).default;
  Activity = (await import("../models/Activity.js")).default;
  Notification = (await import("../models/Notification.js")).default;

  console.log("Connected to temporary task test database.");
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Activity.deleteMany({}),
    Notification.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }

  console.log("Temporary task test database disconnected.");
});

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

const createUser = async (role = "Member") => {
  return User.create({
    name: `Test ${role}`,
    email: `${role.toLowerCase()}-${new mongoose.Types.ObjectId()}@example.com`,
    password: "testpassword123",
    role,
  });
};

const createToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

const createTestProject = async (manager, members = [], name = "Test Project") => {
  return Project.create({
    name,
    description: "Project created for task testing",
    manager: manager._id,
    members: members.map((member) => member._id),
    createdBy: manager._id,
  });
};

const createTestTask = async (
  project,
  assignedTo,
  assignedBy,
  overrides = {}
) => {
  return Task.create({
    title: "Test Task",
    description: "Task created for automated testing",
    project: project._id,
    assignedTo: assignedTo._id,
    assignedBy: assignedBy._id,
    ...overrides,
  });
};

const createTaskRequest = (token, taskData) => {
  return request(app)
    .post("/api/tasks")
    .set("Authorization", `Bearer ${token}`)
    .send(taskData);
};

const getTasksRequest = (token) => {
  return request(app)
    .get("/api/tasks")
    .set("Authorization", `Bearer ${token}`);
};

const createTaskForProject = async (manager, member, projectName = "Test Project") => {
  const project = await createTestProject(manager, [member], projectName);

  const task = await createTestTask(
    project,
    member,
    manager
  );

  return { project, task };
};

// --------------------------------------------------
// TASK CREATION TESTS
// --------------------------------------------------

test("Admin should be able to create a task", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const token = createToken(admin._id);

  const response = await createTaskRequest(token, {
    title: "Admin Created Task",
    description: "Task created by Admin",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
    priority: "High",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.equal(response.body.task.title, "Admin Created Task");
  assert.equal(response.body.task.priority, "High");
  assert.equal(response.body.task.status, "Todo");
  assert.equal(
    response.body.task.assignedTo._id,
    member._id.toString()
  );

  const savedTask = await Task.findOne({ title: "Admin Created Task" });
  assert.ok(savedTask);
  assert.equal(savedTask.assignedBy.toString(), admin._id.toString());
});

test("Manager should be able to create a task in their project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const token = createToken(manager._id);

  const response = await createTaskRequest(token, {
    title: "Manager Created Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.task.title, "Manager Created Task");
  assert.equal(response.body.task.assignedBy._id, manager._id.toString());
});

test("Member should not be allowed to create a task", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const token = createToken(member._id);

  const response = await createTaskRequest(token, {
    title: "Unauthorized Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 403);
  assert.equal(response.body.success, false);
  assert.equal(await Task.countDocuments(), 0);
});

test("Task creation should reject a missing title", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(admin._id), {
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 400);
});

test("Task creation should reject a blank title", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "   ",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 400);
});

test("Task creation should trim the title", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "  Trimmed Task  ",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.task.title, "Trimmed Task");
});

test("Task creation should reject a missing project", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Task Without Project",
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 400);
});

test("Task creation should reject a missing assigned member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Task Without Assignee",
    project: project._id.toString(),
  });

  assert.equal(response.status, 400);
});

test("Task creation should reject invalid project and member IDs", async () => {
  const admin = await createUser("Admin");

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Invalid IDs Task",
    project: "invalid-project-id",
    assignedTo: "invalid-member-id",
  });

  assert.equal(response.status, 400);
});

test("Task creation should reject a non-existent project", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Missing Project Task",
    project: new mongoose.Types.ObjectId().toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 404);
});

test("Manager should not create tasks in another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager2, [member]);
  const response = await createTaskRequest(createToken(manager1._id), {
    title: "Unauthorized Project Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 403);
});

test("Task creation should reject an assignee who is not a project member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, []);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Non Member Assignment",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 400);
});

test("Task creation should reject an inactive assigned member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);

  await User.findByIdAndUpdate(member._id, { isActive: false });

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Inactive Member Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 404);
});

test("Task creation should reject a Manager as the assigned member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const anotherManager = await createUser("Manager");

  const project = await createTestProject(manager, [anotherManager]);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Manager Assignment Task",
    project: project._id.toString(),
    assignedTo: anotherManager._id.toString(),
  });

  assert.equal(response.status, 404);
});

test("Task creation should reject an invalid priority", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Invalid Priority Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
    priority: "Critical",
  });

  assert.equal(response.status, 400);
});

test("Task creation should reject an invalid due date", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Invalid Date Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
    dueDate: "2026-02-30",
  });

  assert.equal(response.status, 400);
});

test("Task creation should accept a valid due date", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(admin._id), {
    title: "Valid Date Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
    dueDate: "2027-05-20",
  });

  assert.equal(response.status, 201);
  assert.equal(
    new Date(response.body.task.dueDate).toISOString(),
    "2027-05-20T00:00:00.000Z"
  );
});

test("Task creation should reject an unauthenticated request", async () => {
  const response = await request(app)
    .post("/api/tasks")
    .send({ title: "Unauthenticated Task" });

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// TASK LISTING AND VISIBILITY TESTS
// --------------------------------------------------

test("Admin should be able to view all tasks", async () => {
  const admin = await createUser("Admin");
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const first = await createTestProject(manager1, [member1]);
  const second = await createTestProject(manager2, [member2]);

  await createTestTask(first, member1, manager1);
  await createTestTask(second, member2, manager2);

  const response = await getTasksRequest(createToken(admin._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 2);
});

test("Manager should only view tasks from projects they manage", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const first = await createTestProject(manager1, [member1]);
  const second = await createTestProject(manager2, [member2]);

  await createTestTask(first, member1, manager1);
  await createTestTask(second, member2, manager2);

  const response = await getTasksRequest(createToken(manager1._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.tasks[0].project._id, first._id.toString());
});

test("Member should only view tasks assigned to them", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);

  await createTestTask(project, member1, manager, { title: "Member One Task" });
  await createTestTask(project, member2, manager, { title: "Member Two Task" });

  const response = await getTasksRequest(createToken(member1._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.tasks[0].title, "Member One Task");
});

test("Task listing should support project filtering", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const first = await createTestProject(manager, [member], "Project One");
  const second = await createTestProject(manager, [member], "Project Two");

  await createTestTask(first, member, manager);
  await createTestTask(second, member, manager);

  const response = await request(app)
    .get(`/api/tasks?project=${first._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.tasks[0].project._id, first._id.toString());
});

test("Task listing should reject an invalid project filter", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/tasks?project=invalid-id")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Manager should not filter tasks by another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager2, [member]);

  const response = await request(app)
    .get(`/api/tasks?project=${project._id}`)
    .set("Authorization", `Bearer ${createToken(manager1._id)}`);

  assert.equal(response.status, 403);
});

test("Task listing should support status filtering", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  await createTestTask(project, member, manager, { status: "Todo" });
  await createTestTask(project, member, manager, { status: "Done" });

  const response = await request(app)
    .get("/api/tasks?status=Done")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.tasks[0].status, "Done");
});

test("Task listing should reject an invalid status filter", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/tasks?status=Completed")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Task listing should support priority filtering", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  await createTestTask(project, member, manager, { priority: "Low" });
  await createTestTask(project, member, manager, { priority: "Urgent" });

  const response = await request(app)
    .get("/api/tasks?priority=Urgent")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.tasks[0].priority, "Urgent");
});

test("Task listing should reject an invalid priority filter", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/tasks?priority=Critical")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Task listing should reject an unauthenticated request", async () => {
  const response = await request(app).get("/api/tasks");

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// INDIVIDUAL TASK RETRIEVAL TESTS
// --------------------------------------------------

test("Admin should be able to view an individual task", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .get(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.task._id, task._id.toString());
});

test("Manager should view a task from their own project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .get(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(manager._id)}`);

  assert.equal(response.status, 200);
});

test("Manager should not view a task from another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager2, member);

  const response = await request(app)
    .get(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(manager1._id)}`);

  assert.equal(response.status, 403);
});

test("Member should view a task assigned to them", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .get(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 200);
});

test("Member should not view a task assigned to another member", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);
  const task = await createTestTask(project, member2, manager);

  const response = await request(app)
    .get(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member1._id)}`);

  assert.equal(response.status, 403);
});

test("Individual task retrieval should reject an invalid ID", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/tasks/invalid-id")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Individual task retrieval should return 404 for a missing task", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get(`/api/tasks/${new mongoose.Types.ObjectId()}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 404);
});

test("Individual task retrieval should reject an unauthenticated request", async () => {
  const response = await request(app)
    .get(`/api/tasks/${new mongoose.Types.ObjectId()}`);

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// TASK UPDATE TESTS
// --------------------------------------------------

test("Admin should update task details", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({
      title: "Updated Task Title",
      description: "Updated description",
      priority: "High",
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.task.title, "Updated Task Title");
  assert.equal(response.body.task.description, "Updated description");
  assert.equal(response.body.task.priority, "High");
});

test("Manager should update a task in their own project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(manager._id)}`)
    .send({ title: "Manager Updated Task" });

  assert.equal(response.status, 200);
  assert.equal(response.body.task.title, "Manager Updated Task");
});

test("Manager should not update a task in another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager2, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(manager1._id)}`)
    .send({ title: "Unauthorized Update" });

  assert.equal(response.status, 403);
});

test("Assigned Member should be able to update task status", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`)
    .send({ status: "In Progress" });

  assert.equal(response.status, 200);
  assert.equal(response.body.task.status, "In Progress");
});

test("Member should not update task title", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`)
    .send({ title: "Member Changed Title" });

  assert.equal(response.status, 403);
});

test("Member should not update task status and other fields together", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`)
    .send({
      status: "Done",
      title: "Changed Title",
    });

  assert.equal(response.status, 403);
});

test("Unassigned Member should not update another member's task", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);
  const task = await createTestTask(project, member1, manager);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member2._id)}`)
    .send({ status: "Done" });

  assert.equal(response.status, 403);
});

test("Task update should reject an invalid task ID", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .put("/api/tasks/invalid-id")
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ title: "Updated" });

  assert.equal(response.status, 400);
});

test("Task update should return 404 for a missing task", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .put(`/api/tasks/${new mongoose.Types.ObjectId()}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ title: "Updated" });

  assert.equal(response.status, 404);
});

test("Task update should reject a blank title", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ title: "   " });

  assert.equal(response.status, 400);
});

test("Task update should reject an invalid status", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ status: "Completed" });

  assert.equal(response.status, 400);
});

test("Task update should reject an invalid priority", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ priority: "Critical" });

  assert.equal(response.status, 400);
});

test("Task update should reject an invalid due date", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ dueDate: "2026-02-30" });

  assert.equal(response.status, 400);
});

test("Task update should allow clearing the due date", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  await Task.findByIdAndUpdate(task._id, {
    dueDate: new Date("2027-05-20"),
  });

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ dueDate: null });

  assert.equal(response.status, 200);
  assert.equal(response.body.task.dueDate, null);
});

test("Task update should reject an assignee who is not a project member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1]);
  const task = await createTestTask(project, member1, manager);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ assignedTo: member2._id.toString() });

  assert.equal(response.status, 400);
});

test("Task update should reject an invalid assigned member ID", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ assignedTo: "invalid-id" });

  assert.equal(response.status, 400);
});

test("Task update should reject a non-existent assigned member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({
      assignedTo: new mongoose.Types.ObjectId().toString(),
    });

  assert.equal(response.status, 404);
});

test("Task update should reject an unauthenticated request", async () => {
  const response = await request(app)
    .put(`/api/tasks/${new mongoose.Types.ObjectId()}`)
    .send({ title: "Updated" });

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// ACTIVITY AND NOTIFICATION TESTS
// --------------------------------------------------

test("Task creation should record TASK_CREATED and TASK_ASSIGNED activities", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(manager._id), {
    title: "Activity Test Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 201);

  const taskId = response.body.task._id;

  const createdActivity = await Activity.findOne({
    task: taskId,
    action: "TASK_CREATED",
  });

  const assignedActivity = await Activity.findOne({
    task: taskId,
    action: "TASK_ASSIGNED",
  });

  assert.ok(createdActivity);
  assert.ok(assignedActivity);
});

test("Task creation should notify the assigned member", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await createTaskRequest(createToken(manager._id), {
    title: "Notification Test Task",
    project: project._id.toString(),
    assignedTo: member._id.toString(),
  });

  assert.equal(response.status, 201);

  const notification = await Notification.findOne({
    recipient: member._id,
    type: "Task Assigned",
    relatedTask: response.body.task._id,
  });

  assert.ok(notification);
});

test("Task status update should record an activity", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`)
    .send({ status: "In Progress" });

  assert.equal(response.status, 200);

  const activity = await Activity.findOne({
    task: task._id,
    action: "TASK_STATUS_CHANGED",
  });

  assert.ok(activity);
});

test("Task completion should notify the original task assigner", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`)
    .send({ status: "Done" });

  assert.equal(response.status, 200);

  const notification = await Notification.findOne({
    recipient: manager._id,
    type: "Task Completed",
    relatedTask: task._id,
  });

  assert.ok(notification);
});

test("Task reassignment should record activity and notify the new assignee", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);
  const task = await createTestTask(project, member1, manager);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ assignedTo: member2._id.toString() });

  assert.equal(response.status, 200);
  assert.equal(response.body.task.assignedTo._id, member2._id.toString());

  const activity = await Activity.findOne({
    task: task._id,
    action: "TASK_ASSIGNED",
  });

  const notification = await Notification.findOne({
    recipient: member2._id,
    type: "Task Assigned",
    relatedTask: task._id,
  });

  assert.ok(activity);
  assert.ok(notification);
});

test("Updating unchanged task details should not create TASK_UPDATED activity", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .put(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ title: task.title });

  assert.equal(response.status, 200);

  const activity = await Activity.findOne({
    task: task._id,
    action: "TASK_UPDATED",
  });

  assert.equal(activity, null);
});

// --------------------------------------------------
// TASK DELETION TESTS
// --------------------------------------------------

test("Admin should be able to delete a task", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .delete(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(await Task.findById(task._id), null);
});

test("Manager should delete a task in their own project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .delete(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(manager._id)}`);

  assert.equal(response.status, 200);
  assert.equal(await Task.findById(task._id), null);
});

test("Manager should not delete a task from another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager2, member);

  const response = await request(app)
    .delete(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(manager1._id)}`);

  assert.equal(response.status, 403);
  assert.ok(await Task.findById(task._id));
});

test("Member should not be allowed to delete a task", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .delete(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 403);
  assert.ok(await Task.findById(task._id));
});

test("Task deletion should reject an invalid task ID", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .delete("/api/tasks/invalid-id")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Task deletion should return 404 for a missing task", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .delete(`/api/tasks/${new mongoose.Types.ObjectId()}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 404);
});

test("Task deletion should record TASK_DELETED activity", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const { task } = await createTaskForProject(manager, member);

  const response = await request(app)
    .delete(`/api/tasks/${task._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);

  const activity = await Activity.findOne({
    action: "TASK_DELETED",
    actor: admin._id,
    project: task.project,
  });

  assert.ok(activity);
});

test("Task deletion should reject an unauthenticated request", async () => {
  const response = await request(app)
    .delete(`/api/tasks/${new mongoose.Types.ObjectId()}`);

  assert.equal(response.status, 401);
});
