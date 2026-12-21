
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
let Comment;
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
  Comment = (await import("../models/Comment.js")).default;
  Activity = (await import("../models/Activity.js")).default;
  Notification = (await import("../models/Notification.js")).default;

  console.log("Connected to temporary collaboration test database.");
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
    Activity.deleteMany({}),
    Notification.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }

  console.log("Temporary collaboration test database disconnected.");
});

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

const createUser = async (role = "Member", overrides = {}) => {
  return User.create({
    name: `Test ${role}`,
    email: `${role.toLowerCase()}-${new mongoose.Types.ObjectId()}@example.com`,
    password: "testpassword123",
    role,
    ...overrides,
  });
};

const createToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

const createTestProject = async (
  manager,
  members = [],
  name = "Test Project"
) => {
  return Project.create({
    name,
    description: "Project created for collaboration testing",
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
    title: "Test Collaboration Task",
    description: "Task created for collaboration testing",
    project: project._id,
    assignedTo: assignedTo._id,
    assignedBy: assignedBy._id,
    ...overrides,
  });
};

const createTestActivity = async ({
  actor,
  project = null,
  task = null,
  action = "TASK_CREATED",
  description = "Test activity",
}) => {
  return Activity.create({
    actor: actor._id,
    project: project?._id ?? null,
    task: task?._id ?? null,
    action,
    description,
  });
};

const createTestNotification = async ({
  recipient,
  sender,
  project = null,
  task = null,
  isRead = false,
  type = "New Comment",
}) => {
  return Notification.create({
    recipient: recipient._id,
    sender: sender?._id,
    message: "Test notification",
    type,
    relatedProject: project?._id ?? null,
    relatedTask: task?._id ?? null,
    isRead,
  });
};

const getCommentsRequest = (token, taskId) => {
  return request(app)
    .get(`/api/comments/${taskId}`)
    .set("Authorization", `Bearer ${token}`);
};

const addCommentRequest = (token, taskId, message) => {
  return request(app)
    .post("/api/comments")
    .set("Authorization", `Bearer ${token}`)
    .send({ taskId, message });
};

const getActivitiesRequest = (token) => {
  return request(app)
    .get("/api/activities")
    .set("Authorization", `Bearer ${token}`);
};

const getNotificationsRequest = (token) => {
  return request(app)
    .get("/api/notifications")
    .set("Authorization", `Bearer ${token}`);
};

const getUsersRequest = (token) => {
  return request(app)
    .get("/api/users")
    .set("Authorization", `Bearer ${token}`);
};

// --------------------------------------------------
// TASK COMMENT TESTS
// --------------------------------------------------

test("Admin should be able to add a task comment", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(admin._id),
    task._id.toString(),
    "Admin comment"
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.success, true);
  assert.equal(response.body.comment.message, "Admin comment");
  assert.equal(response.body.comment.author._id, admin._id.toString());

  assert.equal(await Comment.countDocuments({ task: task._id }), 1);
});

test("Manager should be able to comment on a task in their project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(manager._id),
    task._id.toString(),
    "Manager comment"
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.comment.message, "Manager comment");
});

test("Manager should not comment on another manager's task", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager2, [member]);
  const task = await createTestTask(project, member, manager2);

  const response = await addCommentRequest(
    createToken(manager1._id),
    task._id.toString(),
    "Unauthorized comment"
  );

  assert.equal(response.status, 403);
  assert.equal(await Comment.countDocuments(), 0);
});

test("Assigned Member should be able to comment on their task", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(member._id),
    task._id.toString(),
    "Member comment"
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.comment.message, "Member comment");
});

test("Member should not comment on another Member's task", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);
  const task = await createTestTask(project, member2, manager);

  const response = await addCommentRequest(
    createToken(member1._id),
    task._id.toString(),
    "Unauthorized member comment"
  );

  assert.equal(response.status, 403);
  assert.equal(await Comment.countDocuments(), 0);
});

test("Comment creation should reject a missing task ID", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .post("/api/comments")
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ message: "Comment without task" });

  assert.equal(response.status, 400);
});

test("Comment creation should reject a missing message", async () => {
  const admin = await createUser("Admin");
  const response = await request(app)
    .post("/api/comments")
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ taskId: new mongoose.Types.ObjectId().toString() });

  assert.equal(response.status, 400);
});

test("Comment creation should reject an invalid task ID", async () => {
  const admin = await createUser("Admin");

  const response = await addCommentRequest(
    createToken(admin._id),
    "invalid-task-id",
    "Test comment"
  );

  assert.equal(response.status, 400);
});

test("Comment creation should reject an empty message", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(admin._id),
    task._id.toString(),
    "   "
  );

  assert.equal(response.status, 400);
});

test("Comment creation should reject a message exceeding 1000 characters", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(admin._id),
    task._id.toString(),
    "A".repeat(1001)
  );

  assert.equal(response.status, 400);
});

test("Comment creation should trim message whitespace", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(admin._id),
    task._id.toString(),
    "  Trimmed comment  "
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.comment.message, "Trimmed comment");
});

test("Comment creation should return 404 for a missing task", async () => {
  const admin = await createUser("Admin");

  const response = await addCommentRequest(
    createToken(admin._id),
    new mongoose.Types.ObjectId().toString(),
    "Comment for missing task"
  );

  assert.equal(response.status, 404);
});

test("Comment creation should reject an unauthenticated request", async () => {
  const response = await request(app)
    .post("/api/comments")
    .send({
      taskId: new mongoose.Types.ObjectId().toString(),
      message: "Unauthenticated comment",
    });

  assert.equal(response.status, 401);
});

test("Admin should be able to retrieve all comments for a task", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  await Comment.create([
    { task: task._id, author: manager._id, message: "First comment" },
    { task: task._id, author: member._id, message: "Second comment" },
  ]);

  const response = await getCommentsRequest(
    createToken(admin._id),
    task._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 2);
});

test("Manager should retrieve comments from their own project", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  await Comment.create({
    task: task._id,
    author: member._id,
    message: "Member comment",
  });

  const response = await getCommentsRequest(
    createToken(manager._id),
    task._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
});

test("Manager should not retrieve comments from another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager2, [member]);
  const task = await createTestTask(project, member, manager2);

  const response = await getCommentsRequest(
    createToken(manager1._id),
    task._id
  );

  assert.equal(response.status, 403);
});

test("Member should retrieve comments for their assigned task", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  await Comment.create({
    task: task._id,
    author: manager._id,
    message: "Manager comment",
  });

  const response = await getCommentsRequest(
    createToken(member._id),
    task._id
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
});

test("Member should not retrieve comments for another Member's task", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);
  const task = await createTestTask(project, member2, manager);

  const response = await getCommentsRequest(
    createToken(member1._id),
    task._id
  );

  assert.equal(response.status, 403);
});

test("Comment retrieval should reject an invalid task ID", async () => {
  const admin = await createUser("Admin");

  const response = await getCommentsRequest(
    createToken(admin._id),
    "invalid-id"
  );

  assert.equal(response.status, 400);
});

test("Comment retrieval should return 404 for a missing task", async () => {
  const admin = await createUser("Admin");

  const response = await getCommentsRequest(
    createToken(admin._id),
    new mongoose.Types.ObjectId().toString()
  );

  assert.equal(response.status, 404);
});

test("Comment retrieval should reject an unauthenticated request", async () => {
  const response = await request(app)
    .get(`/api/comments/${new mongoose.Types.ObjectId()}`);

  assert.equal(response.status, 401);
});

test("Adding a comment should notify the other task participant", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  const response = await addCommentRequest(
    createToken(member._id),
    task._id.toString(),
    "Member added a comment"
  );

  assert.equal(response.status, 201);

  const notification = await Notification.findOne({
    recipient: manager._id,
    type: "New Comment",
    relatedTask: task._id,
  });

  assert.ok(notification);
});

test("Comment author should not receive a notification for their own comment", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  await addCommentRequest(
    createToken(member._id),
    task._id.toString(),
    "My own comment"
  );

  assert.equal(
    await Notification.countDocuments({ recipient: member._id }),
    0
  );
});

// --------------------------------------------------
// ACTIVITY HISTORY TESTS
// --------------------------------------------------

test("Admin should be able to view all activities", async () => {
  const admin = await createUser("Admin");
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project1 = await createTestProject(manager1, [member1]);
  const project2 = await createTestProject(manager2, [member2]);

  await createTestActivity({
    actor: manager1,
    project: project1,
  });

  await createTestActivity({
    actor: manager2,
    project: project2,
  });

  const response = await getActivitiesRequest(createToken(admin._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 2);
});

test("Manager should only view activities from managed projects", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project1 = await createTestProject(manager1, [member1]);
  const project2 = await createTestProject(manager2, [member2]);

  await createTestActivity({ actor: manager1, project: project1 });
  await createTestActivity({ actor: manager2, project: project2 });

  const response = await getActivitiesRequest(
    createToken(manager1._id)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.activities[0].project._id, project1._id.toString());
});

test("Member should only view activities from projects they belong to", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");
  const otherMember = await createUser("Member");

  const project1 = await createTestProject(manager1, [member]);
  const project2 = await createTestProject(manager2, [otherMember]);

  await createTestActivity({ actor: manager1, project: project1 });
  await createTestActivity({ actor: manager2, project: project2 });

  const response = await getActivitiesRequest(
    createToken(member._id)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.activities[0].project._id, project1._id.toString());
});

test("Activity listing should support project filtering", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project1 = await createTestProject(manager, [member], "Project One");
  const project2 = await createTestProject(manager, [member], "Project Two");

  await createTestActivity({ actor: manager, project: project1 });
  await createTestActivity({ actor: manager, project: project2 });

  const response = await request(app)
    .get(`/api/activities?project=${project1._id}`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.activities[0].project._id, project1._id.toString());
});

test("Manager should not filter activities by another manager's project", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager2, [member]);

  const response = await request(app)
    .get(`/api/activities?project=${project._id}`)
    .set("Authorization", `Bearer ${createToken(manager1._id)}`);

  assert.equal(response.status, 403);
});

test("Member should not filter activities by a project they do not belong to", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member = await createUser("Member");
  const otherMember = await createUser("Member");

  await createTestProject(manager1, [member]);
  const otherProject = await createTestProject(manager2, [otherMember]);

  const response = await request(app)
    .get(`/api/activities?project=${otherProject._id}`)
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 403);
});

test("Activity listing should reject an invalid project filter", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/activities?project=invalid-id")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Activity listing should reject a limit below 1", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/activities?limit=0")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Activity listing should reject a limit above 100", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .get("/api/activities?limit=101")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 400);
});

test("Activity listing should support a custom limit", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const project = await createTestProject(manager, [member]);

  await createTestActivity({ actor: manager, project });
  await createTestActivity({ actor: manager, project });
  await createTestActivity({ actor: manager, project });

  const response = await request(app)
    .get("/api/activities?limit=2")
    .set("Authorization", `Bearer ${createToken(admin._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 2);
});

test("Activity listing should reject an unauthenticated request", async () => {
  const response = await request(app).get("/api/activities");

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// NOTIFICATION TESTS
// --------------------------------------------------

test("User should only receive their own notifications", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const project = await createTestProject(manager, [member1, member2]);
  const task = await createTestTask(project, member1, manager);

  await createTestNotification({
    recipient: member1,
    sender: manager,
    project,
    task,
  });

  await createTestNotification({
    recipient: member2,
    sender: manager,
    project,
    task,
  });

  const response = await getNotificationsRequest(
    createToken(member1._id)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.notifications[0].recipient, member1._id.toString());
});

test("Notification listing should return the correct unread count", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project = await createTestProject(manager, [member]);
  const task = await createTestTask(project, member, manager);

  await createTestNotification({
    recipient: member,
    sender: manager,
    project,
    task,
    isRead: false,
  });

  await createTestNotification({
    recipient: member,
    sender: manager,
    project,
    task,
    isRead: false,
  });

  await createTestNotification({
    recipient: member,
    sender: manager,
    project,
    task,
    isRead: true,
  });

  const response = await getNotificationsRequest(
    createToken(member._id)
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 3);
  assert.equal(response.body.unreadCount, 2);
});

test("User should be able to mark their notification as read", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const notification = await createTestNotification({
    recipient: member,
    sender: manager,
  });

  const response = await request(app)
    .put(`/api/notifications/${notification._id}/read`)
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.notification.isRead, true);

  const savedNotification = await Notification.findById(notification._id);
  assert.equal(savedNotification.isRead, true);
});

test("User should not mark another user's notification as read", async () => {
  const manager = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const notification = await createTestNotification({
    recipient: member1,
    sender: manager,
  });

  const response = await request(app)
    .put(`/api/notifications/${notification._id}/read`)
    .set("Authorization", `Bearer ${createToken(member2._id)}`);

  assert.equal(response.status, 404);

  const savedNotification = await Notification.findById(notification._id);
  assert.equal(savedNotification.isRead, false);
});

test("Mark notification as read should reject an invalid ID", async () => {
  const member = await createUser("Member");

  const response = await request(app)
    .put("/api/notifications/invalid-id/read")
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 400);
});

test("Mark notification as read should return 404 for a missing notification", async () => {
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/notifications/${new mongoose.Types.ObjectId()}/read`)
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 404);
});

test("User should mark all their unread notifications as read", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");
  const otherMember = await createUser("Member");

  await createTestNotification({
    recipient: member,
    sender: manager,
    isRead: false,
  });

  await createTestNotification({
    recipient: member,
    sender: manager,
    isRead: false,
  });

  await createTestNotification({
    recipient: member,
    sender: manager,
    isRead: true,
  });

  await createTestNotification({
    recipient: otherMember,
    sender: manager,
    isRead: false,
  });

  const response = await request(app)
    .put("/api/notifications/read-all")
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.modifiedCount, 2);

  assert.equal(
    await Notification.countDocuments({
      recipient: member._id,
      isRead: false,
    }),
    0
  );

  assert.equal(
    await Notification.countDocuments({
      recipient: otherMember._id,
      isRead: false,
    }),
    1
  );
});

test("Mark all notifications as read should work when there are no unread notifications", async () => {
  const member = await createUser("Member");

  const response = await request(app)
    .put("/api/notifications/read-all")
    .set("Authorization", `Bearer ${createToken(member._id)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.modifiedCount, 0);
});

test("Notification listing should reject an unauthenticated request", async () => {
  const response = await request(app).get("/api/notifications");

  assert.equal(response.status, 401);
});

test("Mark notification as read should reject an unauthenticated request", async () => {
  const response = await request(app)
    .put(`/api/notifications/${new mongoose.Types.ObjectId()}/read`);

  assert.equal(response.status, 401);
});

test("Mark all notifications as read should reject an unauthenticated request", async () => {
  const response = await request(app)
    .put("/api/notifications/read-all");

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// TEAM DIRECTORY TESTS
// --------------------------------------------------

test("Admin should be able to view all active users", async () => {
  const admin = await createUser("Admin");
  await createUser("Manager");
  await createUser("Member");

  const inactiveUser = await createUser("Member", {
    isActive: false,
  });

  const response = await getUsersRequest(createToken(admin._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 3);

  assert.ok(
    !response.body.users.some(
      (user) => user._id === inactiveUser._id.toString()
    )
  );
});

test("Manager should be able to view all active users", async () => {
  const manager = await createUser("Manager");
  await createUser("Admin");
  await createUser("Member");

  const response = await getUsersRequest(createToken(manager._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 3);
});

test("Member should only view users connected to their projects", async () => {
  const manager1 = await createUser("Manager");
  const manager2 = await createUser("Manager");
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  await createTestProject(manager1, [member1]);
  await createTestProject(manager2, [member2]);

  const response = await getUsersRequest(createToken(member1._id));

  assert.equal(response.status, 200);

  const visibleIds = response.body.users.map((user) => user._id);

  assert.ok(visibleIds.includes(manager1._id.toString()));
  assert.ok(visibleIds.includes(member1._id.toString()));

  assert.ok(!visibleIds.includes(manager2._id.toString()));
  assert.ok(!visibleIds.includes(member2._id.toString()));
});

test("Member should see themselves even when they have no projects", async () => {
  const member = await createUser("Member");

  const response = await getUsersRequest(createToken(member._id));

  assert.equal(response.status, 200);
  assert.equal(response.body.count, 1);
  assert.equal(response.body.users[0]._id, member._id.toString());
});

test("Team directory should include the projects associated with each user", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const project1 = await createTestProject(manager, [member], "Project One");
  const project2 = await createTestProject(manager, [member], "Project Two");

  const response = await getUsersRequest(createToken(admin._id));

  assert.equal(response.status, 200);

  const managerResult = response.body.users.find(
    (user) => user._id === manager._id.toString()
  );

  const memberResult = response.body.users.find(
    (user) => user._id === member._id.toString()
  );

  assert.equal(managerResult.projects.length, 2);
  assert.equal(memberResult.projects.length, 2);

  const projectIds = memberResult.projects.map((project) => project._id);

  assert.ok(projectIds.includes(project1._id.toString()));
  assert.ok(projectIds.includes(project2._id.toString()));
});

test("Team directory should reject an unauthenticated request", async () => {
  const response = await request(app).get("/api/users");

  assert.equal(response.status, 401);
});

// --------------------------------------------------
// ADMIN ROLE MANAGEMENT TESTS
// --------------------------------------------------

test("Admin should promote a Member to Manager", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, "Manager");

  const savedUser = await User.findById(member._id);
  assert.equal(savedUser.role, "Manager");
});

test("Admin should demote a Manager to Member", async () => {
  const admin = await createUser("Admin");
  const manager = await createUser("Manager");

  const response = await request(app)
    .put(`/api/users/${manager._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Member" });

  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, "Member");

  const savedUser = await User.findById(manager._id);
  assert.equal(savedUser.role, "Member");
});

test("Role update should record USER_ROLE_UPDATED activity", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 200);

  const activity = await Activity.findOne({
    actor: admin._id,
    action: "USER_ROLE_UPDATED",
  });

  assert.ok(activity);
});

test("Admin should not change another Admin's role", async () => {
  const admin1 = await createUser("Admin");
  const admin2 = await createUser("Admin");

  const response = await request(app)
    .put(`/api/users/${admin2._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin1._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 403);

  const savedUser = await User.findById(admin2._id);
  assert.equal(savedUser.role, "Admin");
});

test("Admin role management should reject assigning the Admin role", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Admin" });

  assert.equal(response.status, 400);

  const savedUser = await User.findById(member._id);
  assert.equal(savedUser.role, "Member");
});

test("Admin role management should reject an invalid role", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "SuperAdmin" });

  assert.equal(response.status, 400);
});

test("Admin role management should reject an invalid user ID", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .put("/api/users/invalid-id/role")
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 400);
});

test("Admin role management should return 404 for a missing user", async () => {
  const admin = await createUser("Admin");

  const response = await request(app)
    .put(`/api/users/${new mongoose.Types.ObjectId()}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 404);
});

test("Admin should not update the role of an inactive user", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member", {
    isActive: false,
  });

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 404);
});

test("Admin role management should handle an unchanged role", async () => {
  const admin = await createUser("Admin");
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(admin._id)}`)
    .send({ role: "Member" });

  assert.equal(response.status, 200);
  assert.match(response.body.message, /already has the Member role/i);

  assert.equal(
    await Activity.countDocuments({ action: "USER_ROLE_UPDATED" }),
    0
  );
});

test("Manager should not be able to update a user's role", async () => {
  const manager = await createUser("Manager");
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .set("Authorization", `Bearer ${createToken(manager._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 403);
});

test("Member should not be able to update a user's role", async () => {
  const member1 = await createUser("Member");
  const member2 = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member2._id}/role`)
    .set("Authorization", `Bearer ${createToken(member1._id)}`)
    .send({ role: "Manager" });

  assert.equal(response.status, 403);
});

test("Unauthenticated user should not be able to update a user's role", async () => {
  const member = await createUser("Member");

  const response = await request(app)
    .put(`/api/users/${member._id}/role`)
    .send({ role: "Manager" });

  assert.equal(response.status, 401);
});
