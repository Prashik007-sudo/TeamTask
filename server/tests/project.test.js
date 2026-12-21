
import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";

process.env.JWT_SECRET = "teamtask_test_secret_123456";

let mongoServer;
let app;
let User;
let Project;
let Activity;
let Task;
let Comment;
let Notification;

before(async () => {
  mongoServer = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  });

  await mongoose.connect(mongoServer.getUri());

  app = (await import("../app.js")).default;

  User = (await import("../models/User.js")).default;
  Project = (await import("../models/Project.js")).default;
  Activity = (await import("../models/Activity.js")).default;
  Task = (await import("../models/Task.js")).default;
  Comment = (await import("../models/Comment.js")).default;
  Notification = (await import("../models/Notification.js")).default;

  console.log("Connected to temporary project replica-set database.");
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Activity.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
    Notification.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }

  console.log("Temporary project test database disconnected.");
});

// --------------------------------------------------
// HELPERS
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

const createProjectRequest = (token, projectData) => {
  return request(app)
    .post("/api/projects")
    .set("Authorization", `Bearer ${token}`)
    .send(projectData);
};

const createTestProject = async (
  manager,
  members = [],
  name = "Test Project"
) => {
  return Project.create({
    name,
    description: "Project created for automated testing",
    manager: manager._id,
    members: members.map((member) => member._id),
    createdBy: manager._id,
  });
};

const getProjectsRequest = (token) => {
  return request(app)
    .get("/api/projects")
    .set("Authorization", `Bearer ${token}`);
};

const getProjectByIdRequest = (token, projectId) => {
  return request(app)
    .get(`/api/projects/${projectId}`)
    .set("Authorization", `Bearer ${token}`);
};

const updateProjectRequest = (token, projectId, data) => {
  return request(app)
    .put(`/api/projects/${projectId}`)
    .set("Authorization", `Bearer ${token}`)
    .send(data);
};

const deleteProjectRequest = (token, projectId) => {
  return request(app)
    .delete(`/api/projects/${projectId}`)
    .set("Authorization", `Bearer ${token}`);
};

// --------------------------------------------------
// PROJECT CREATION TESTS
// --------------------------------------------------

test("Admin should be able to create a project", async () => {
  const admin = await createUser("Admin");
  const token = createToken(admin._id);

  const response = await createProjectRequest(token, {
    name: "Admin Test Project",
    description: "Created by Admin",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.equal(response.body.project.name, "Admin Test Project");
  assert.equal(response.body.project.status, "Planning");
  assert.equal(response.body.project.manager._id, admin._id.toString());

  const savedProject = await Project.findOne({
    name: "Admin Test Project",
  });

  assert.ok(savedProject);
  assert.equal(savedProject.createdBy.toString(), admin._id.toString());
});

test("Manager should be able to create a project", async () => {
  const manager = await createUser("Manager");
  const token = createToken(manager._id);

  const response = await createProjectRequest(token, {
    name: "Manager Test Project",
    description: "Created by Manager",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.project.name, "Manager Test Project");
  assert.equal(response.body.project.manager._id, manager._id.toString());
});

test("Member should not be allowed to create a project", async () => {
  const member = await createUser("Member");
  const token = createToken(member._id);

  const response = await createProjectRequest(token, {
    name: "Unauthorized Project",
  });

  assert.equal(response.status, 403);
  assert.equal(response.body.success, false);

  const project = await Project.findOne({
    name: "Unauthorized Project",
  });

  assert.equal(project, null);
});

test("Project creation should reject a missing name", async () => {
  const admin = await createUser("Admin");
  const response = await createProjectRequest(createToken(admin._id), {
    description: "Project without a name",
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("Project creation should reject a blank project name", async () => {
  const admin = await createUser("Admin");
  const response = await createProjectRequest(createToken(admin._id), {
    name: "   ",
  });

  assert.equal(response.status, 400);
});

test("Project creation should trim whitespace from the project name", async () => {
  const admin = await createUser("Admin");
  const response = await createProjectRequest(createToken(admin._id), {
    name: "  Trimmed Project  ",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.project.name, "Trimmed Project");
});

test("Project creation should reject a Member as project manager", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await createProjectRequest(createToken(admin._id), {
    name: "Invalid Manager Project",
    manager: member._id.toString(),
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("Project creation should reject members when they are not an array", async () => {
  const admin = await createUser("Admin");

  const response = await createProjectRequest(createToken(admin._id), {
    name: "Invalid Members Project",
    members: "not-an-array",
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("Project creation should reject non-existent member IDs", async () => {
  const admin = await createUser("Admin");

  const response = await createProjectRequest(createToken(admin._id), {
    name: "Non-existent Member Project",
    members: [new mongoose.Types.ObjectId().toString()],
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("Project creation should reject requests without authentication", async () => {
  const response = await request(app)
    .post("/api/projects")
    .send({ name: "Unauthenticated Project" });

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});

// --------------------------------------------------
// PROJECT LISTING TESTS
// --------------------------------------------------

test("Admin should be able to view all projects", async () => {
  const admin = await createUser("Admin");
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");

  await createTestProject(manager1, [], "Project One");
  await createTestProject(manager2, [], "Project Two");
  await createTestProject(admin, [], "Project Three");

  const response = await getProjectsRequest(createToken(admin._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.count, 3);
  assert.equal(response.body.projects.length, 3);
});

test("Manager should only see projects they manage", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  await createTestProject(manager1, [member], "Manager One Project");
  await createTestProject(manager2, [member], "Manager Two Project");

  const response = await getProjectsRequest(createToken(manager1._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.projects[0].name, "Manager One Project");
});

test("Member should only see projects they belong to", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  await createTestProject(manager1, [member1], "Member One Project");
  await createTestProject(manager2, [member2], "Member Two Project");

  const response = await getProjectsRequest(createToken(member1._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.projects[0].name, "Member One Project");
});

test("Project listing should reject requests without authentication", async () => {
  const response = await request(app).get("/api/projects");

  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});

test("Project listing count should match the returned projects", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  await createTestProject(manager, [member], "Visible Project One");
  await createTestProject(admin, [], "Visible Project Two");

  const response = await getProjectsRequest(createToken(admin._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, response.body.projects.length);
  assert.equal(response.body.count, 2);
});

// --------------------------------------------------
// GET PROJECT BY ID TESTS
// --------------------------------------------------

test("Admin should be able to retrieve any project by ID", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await getProjectByIdRequest(
    createToken(admin._id),
    project._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.project._id, project._id.toString());
});

test("Manager should retrieve their own project by ID", async () => {
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await getProjectByIdRequest(
    createToken(manager._id),
    project._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.project.name, "Test Project");
});

test("Manager should not retrieve another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const project = await createTestProject(manager2);

  const response = await getProjectByIdRequest(
    createToken(manager1._id),
    project._id
  );

  assert.equal(response.status, 403);
  assert.equal(response.body.success, false);
});

test("Member should retrieve a project they belong to", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await getProjectByIdRequest(
    createToken(member._id),
    project._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.project._id, project._id.toString());
});

test("Member should not retrieve a project they do not belong to", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager);

  const response = await getProjectByIdRequest(
    createToken(member._id),
    project._id
  );

  assert.equal(response.status, 403);
});

test("Project retrieval should return 404 for a non-existent project", async () => {
  const admin = await createUser("Admin");
  const missingId = new mongoose.Types.ObjectId();

  const response = await getProjectByIdRequest(
    createToken(admin._id),
    missingId
  );

  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
});

test("Project retrieval should reject unauthenticated requests", async () => {
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await request(app).get(`/api/projects/${project._id}`);

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// PROJECT UPDATE TESTS
// --------------------------------------------------

test("Admin should be able to update any project", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    {
      name: "Updated by Admin",
      description: "Updated description",
      status: "Active",
    }
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.project.name, "Updated by Admin");
  assert.equal(response.body.project.status, "Active");

  const savedProject = await Project.findById(project._id);
  assert.equal(savedProject.name, "Updated by Admin");
});

test("Manager should be able to update their own project", async () => {
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(manager._id),
    project._id,
    { name: "Manager Updated Project" }
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.project.name, "Manager Updated Project");
});

test("Manager should not update another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const project = await createTestProject(manager2);

  const response = await updateProjectRequest(
    createToken(manager1._id),
    project._id,
    { name: "Unauthorized Update" }
  );

  assert.equal(response.status, 403);

  const savedProject = await Project.findById(project._id);
  assert.equal(savedProject.name, "Test Project");
});

test("Member should not update a project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await updateProjectRequest(
    createToken(member._id),
    project._id,
    { name: "Member Update" }
  );

  assert.equal(response.status, 403);
});

test("Project update should reject a blank name", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    { name: "   " }
  );

  assert.equal(response.status, 400);
});

test("Project update should reject an invalid manager", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    { manager: member._id.toString() }
  );

  assert.equal(response.status, 400);
});

test("Project update should reject members when they are not an array", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    { members: "invalid" }
  );

  assert.equal(response.status, 400);
});

test("Project update should reject non-existent member IDs", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    { members: [new mongoose.Types.ObjectId().toString()] }
  );

  assert.equal(response.status, 400);
});

test("Project update should return 404 for a missing project", async () => {
  const admin = await createUser("Admin");

  const response = await updateProjectRequest(
    createToken(admin._id),
    new mongoose.Types.ObjectId(),
    { name: "Missing Project" }
  );

  assert.equal(response.status, 404);
});

test("Project update should reject unauthenticated requests", async () => {
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await request(app)
    .put(`/api/projects/${project._id}`)
    .send({ name: "Unauthenticated Update" });

  assert.equal(response.status, 401);
});

test("Project update should record activity and notify participants", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    { name: "Updated Project Details" }
  );

  assert.equal(response.status, 200);

  const activity = await Activity.findOne({
    action: "PROJECT_UPDATED",
    project: project._id,
  });

  assert.ok(activity);

  const notification = await Notification.findOne({
    recipient: manager._id,
    type: "Project Updated",
    relatedProject: project._id,
  });

  assert.ok(notification);
});

test("Project update without changes should not create duplicate activity", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await updateProjectRequest(
    createToken(admin._id),
    project._id,
    { name: project.name }
  );

  assert.equal(response.status, 200);

  const activityCount = await Activity.countDocuments({
    action: "PROJECT_UPDATED",
    project: project._id,
  });

  assert.equal(activityCount, 0);
});

// --------------------------------------------------
// PROJECT DELETION TESTS
// --------------------------------------------------

test("Admin should be able to delete a project", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await deleteProjectRequest(
    createToken(admin._id),
    project._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(await Project.findById(project._id), null);
});

test("Manager should be able to delete their own project", async () => {
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await deleteProjectRequest(
    createToken(manager._id),
    project._id
  );

  assert.equal(response.status, 200);
  assert.equal(await Project.findById(project._id), null);
});

test("Manager should not delete another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const project = await createTestProject(manager2);

  const response = await deleteProjectRequest(
    createToken(manager1._id),
    project._id
  );

  assert.equal(response.status, 403);
  assert.ok(await Project.findById(project._id));
});

test("Member should not be allowed to delete a project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  const response = await deleteProjectRequest(
    createToken(member._id),
    project._id
  );

  assert.equal(response.status, 403);
  assert.ok(await Project.findById(project._id));
});

test("Project deletion should return 404 for a missing project", async () => {
  const admin = await createUser("Admin");

  const response = await deleteProjectRequest(
    createToken(admin._id),
    new mongoose.Types.ObjectId()
  );

  assert.equal(response.status, 404);
});

test("Project deletion should reject unauthenticated requests", async () => {
  const manager = await createUser("Manager");
  const project = await createTestProject(manager);

  const response = await request(app)
    .delete(`/api/projects/${project._id}`);

  assert.equal(response.status, 401);
});

test("Project deletion should remove related tasks, comments, notifications and activities", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);

  const task = await Task.create({
    title: "Task to delete",
    project: project._id,
    assignedTo: member._id,
    assignedBy: manager._id,
  });

  await Comment.create({
    task: task._id,
    author: member._id,
    message: "Comment to delete",
  });

  await Notification.create({
    recipient: member._id,
    sender: manager._id,
    message: "Project notification",
    type: "Project Updated",
    relatedProject: project._id,
  });

  await Notification.create({
    recipient: member._id,
    sender: manager._id,
    message: "Task notification",
    type: "Task Assigned",
    relatedTask: task._id,
  });

  await Activity.create({
    actor: manager._id,
    action: "PROJECT_CREATED",
    project: project._id,
    description: "Project created for deletion test",
  });

  await Activity.create({
    actor: manager._id,
    action: "TASK_CREATED",
    project: project._id,
    task: task._id,
    description: "Task created for deletion test",
  });

  const response = await deleteProjectRequest(
    createToken(admin._id),
    project._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);

  assert.equal(await Project.findById(project._id), null);
  assert.equal(await Task.findById(task._id), null);
  assert.equal(await Comment.countDocuments({ task: task._id }), 0);

  assert.equal(
    await Notification.countDocuments({
      $or: [
        { relatedProject: project._id },
        { relatedTask: task._id },
      ],
    }),
    0
  );

  assert.equal(
    await Activity.countDocuments({
      $or: [
        { project: project._id },
        { task: task._id },
      ],
    }),
    0
  );

  const deletionActivity = await Activity.findOne({
    actor: admin._id,
    action: "PROJECT_DELETED",
    description: /Task/,
  });

  // Verify the standalone deletion audit record.
  const auditRecord = await Activity.findOne({
    actor: admin._id,
    action: "PROJECT_DELETED",
  });

  assert.ok(auditRecord);
  assert.equal(auditRecord.project, null);
  assert.equal(auditRecord.task, null);

  assert.equal(response.body.deletedCounts.tasks, 1);
  assert.equal(response.body.deletedCounts.comments, 1);
  assert.equal(response.body.deletedCounts.notifications, 2);
  assert.equal(response.body.deletedCounts.activities, 2);
});
