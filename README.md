# 🚀 TeamTask – Team Task & Project Management System

<div align="center">

### Organize Projects. Manage Tasks. Collaborate Better.

A full-stack MERN application designed to simplify project management, task tracking, and team collaboration through a centralized workspace.

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

---

## 📌 1. Project Overview

**TeamTask** is a web-based project and task management application developed using the MERN stack. It provides a centralized workspace where teams can create and manage projects, assign tasks, monitor progress, and collaborate efficiently.

Managing multiple projects and team responsibilities manually can make it difficult to track deadlines, monitor task progress, and maintain coordination between team members.

TeamTask addresses these challenges by providing a structured platform with role-based access, project management, task assignment, team collaboration, and activity tracking.

### 👤 Supported User Roles

- **Admin:** Manages users, oversees projects, and controls user roles.
- **Manager:** Creates and manages projects and tasks, and coordinates team members.
- **Member:** Views assigned projects and tasks, updates task progress, and participates in collaboration.

## 🌟 2. Key Features

### 🔐 2.1 Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Secure password hashing using bcrypt.
- Protected application routes.
- Role-based access control.
- Admin-only user role management.
- Session handling and logout.

### 📊 2.2 Dashboard

- Centralized overview of project and task information.
- Project and task statistics.
- Task progress visualization.
- Upcoming task information.
- Recent project information.
- Dashboard data based on the logged-in user's role.

### 📁 2.3 Project Management

- Create, view, update, and delete projects.
- Assign project managers.
- Add team members to projects.
- Set project start dates and deadlines.
- Track project status.
- Search and filter projects.
- Permission-based project operations.

### ✅ 2.4 Task Management

- Create and assign tasks to team members.
- Set task descriptions and deadlines.
- Configure task priorities: Low, Medium, High, and Urgent.
- Track task status: Todo, In Progress, Review, and Done.
- Edit and delete tasks according to user permissions.
- Search and filter tasks.

### 👥 2.5 Team Management

- Centralized team directory.
- View team member information and roles.
- Search members by name, email, or project.
- Filter members by role.
- View project associations.
- Admin-only promotion and demotion of users between Member and Manager roles.

### 💬 2.6 Collaboration

- Add comments to tasks.
- View task discussion history.
- Track project and task activities.
- Receive in-app notifications.
- Mark individual notifications as read.
- Mark all notifications as read.

### 🌙 2.7 Additional Features

- Dark mode with theme persistence.
- Responsive user interface.
- Form validation.
- API error handling.
- Role-aware interface elements.
- Automated backend testing.

## 🛠️ 3. Technology Stack

### 🎨 Frontend

| Technology | Purpose |
|---|---|
| React.js | Component-based user interface |
| Vite | Frontend development and build tooling |
| Tailwind CSS | Styling and responsive layouts |
| React Router | Client-side routing |
| Axios | Backend API communication |
| Lucide React | Interface icons |
| Recharts | Dashboard data visualization |

### ⚙️ Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API development |
| Mongoose | MongoDB object modelling |
| MongoDB Atlas | Cloud database |
| JWT | Authentication |
| bcryptjs | Password hashing |
| dotenv | Environment variable management |
| CORS | Cross-origin request handling |

### 🧰 Development and Testing

| Tool | Purpose |
|---|---|
| Visual Studio Code | Development environment |
| Git | Version control |
| GitHub | Source code repository |
| Thunder Client | API testing |
| Node.js Test Runner | Automated testing |
| Supertest | HTTP endpoint testing |
| MongoDB Memory Server | Isolated database testing |
| Code0 | AI-assisted development exploration |

## 🏗️ 4. Application Architecture

TeamTask follows a **client-server architecture** in which the React frontend communicates with the Express backend through REST APIs.

### Architecture Components

**1. Frontend Layer**

The React application handles user interactions, navigation, forms, dashboards, and data presentation.

Axios is used to communicate with backend API endpoints.

**2. Backend Layer**

The Express.js server processes incoming requests and handles:

- Authentication and authorization.
- Request validation.
- Business logic.
- Database operations.
- Error handling.
- Notification and activity generation.

**3. Database Layer**

MongoDB Atlas stores application information using Mongoose models.

### 🗄️ Main Database Collections

| Collection | Description |
|---|---|
| Users | User profiles, credentials, roles, and account status |
| Projects | Project details, managers, members, and deadlines |
| Tasks | Task assignments, priorities, and status |
| Comments | Task-related discussions |
| Notifications | User notifications and read status |
| Activities | Project and task activity history |

### 🔄 Application Request Flow

1. A user interacts with the React frontend.
2. The frontend sends an HTTP request through Axios.
3. Express receives the request and applies authentication and authorization middleware where required.
4. Controllers execute the relevant application logic.
5. Mongoose communicates with MongoDB Atlas.
6. The backend returns a JSON response.
7. React updates the interface based on the response.

### 📂 Project Directory Structure

```text
TeamTask/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   └── layout/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       └── services/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── tests/
│   └── utils/
│
├── docs/
│   ├── CODE0_USAGE.md
│   └── code0 screenshot.png
│
├── screenshots/
│   ├── authentication/
│   ├── dashboard/
│   ├── projects/
│   ├── tasks/
│   └── collaboration/
│
├── .gitignore
├── package.json
└── README.md
```

## 👤 5. User Roles and Permissions

| Functionality | Admin | Manager | Member |
|---|:---:|:---:|:---:|
| View dashboard | ✅ | ✅ | ✅ |
| Create projects | ✅ | ✅ | ❌ |
| Manage projects | All | Own projects | ❌ |
| Create tasks | ✅ | ✅ | ❌ |
| Manage task details | ✅ | ✅ | ❌ |
| Update assigned task status | ✅ | ✅ | ✅ |
| View team directory | All users | All users | Project-related users |
| Change user roles | ✅ | ❌ | ❌ |
| Add task comments | ✅ | ✅ | Accessible tasks |
| View notifications | Own | Own | Own |
| View activity history | All | Managed projects | Associated projects |

Permissions are enforced through backend middleware and controller-level checks, rather than relying only on frontend visibility.

## ⚙️ 6. Setup and Installation

### 📋 Prerequisites

Install the following before running the application:

- Node.js (v20 or later recommended).
- npm.
- Git.
- MongoDB Atlas account.
- Visual Studio Code (recommended).

### Step 1: Clone the Repository

```bash
git clone https://github.com/Prashik007-sudo/TeamTask.git
cd TeamTask
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Backend Environment Variables

Create a `.env` file inside the `server/` directory.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
ADMIN_NAME=Your_Admin_Name
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_password
```

Replace the placeholder values with your actual configuration.

**🔒 Security Note:** Never commit `.env` files, database credentials, JWT secrets, or administrator passwords to GitHub.

### Step 4: Configure MongoDB Database

1. Create a MongoDB Atlas cluster.
2. Configure database access.
3. Configure network access for your development environment.
4. Add your MongoDB connection string to `MONGODB_URI`.
5. Use the database configuration to connect the backend.

### Step 5: Install Frontend Dependencies

Open another terminal at the project root:

```bash
cd client
npm install
```

## ▶️ 7. Running the Application

### Start the Backend

From the `server/` directory:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### Start the Frontend

From the `client/` directory:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

Open the frontend URL in your browser.

### 🩺 Backend Health Check

To verify that the backend server is running, open:

`http://localhost:5000/api/health`

Expected response:

```json
{
  "success": true,
  "message": "TeamTask API is running."
}
```

### 👑 Creating the Initial Admin Account

The project includes an Admin seeding script that reads administrator credentials from environment variables.

The initial Admin account is created using the project's seeding script. Existing Admin accounts are not automatically overwritten.

## 🧪 8. Testing and Validation

Testing was performed using both automated and manual testing approaches.

### Automated Backend Testing

The project uses:

- Node.js built-in test runner.
- Supertest for HTTP request testing.
- MongoDB Memory Server for isolated database testing.

Run the test suite from the `server/` directory:

```bash
npm test
```

<details>
<summary><b>📈 Automated Testing Results</b></summary>

| Metric | Result |
|---|---:|
| Total tests passed | 195 |
| Failed tests | 0 |
| Skipped tests | 0 |

The completed backend automated test suite passed all 195 tests during development.

</details>

### Testing Areas

- User registration and login.
- JWT authentication.
- Role-based authorization.
- Project CRUD operations.
- Task creation and assignment.
- Task status updates.
- Project and task permissions.
- Task comments.
- Notifications.
- Activity tracking.
- Input validation and error handling.

### Manual Testing

Thunder Client was used to verify REST API endpoints, request payloads, response status codes, and authorization behaviour.

Frontend workflows were also manually checked across different user roles and screen sizes.


## 📸 9. Screenshots and Demonstration

The following screenshots showcase the actual TeamTask application and its major functionalities.

### 🔐 Authentication

**Login Page**

![TeamTask Login](screenshots/authentication/login.png)

**Registration Page**

![TeamTask Registration](screenshots/authentication/register.png)

### 📊 Dashboard

**Dashboard Overview**

![TeamTask Dashboard](screenshots/dashboard/dashboard_1.png)

**Dashboard Details**

![TeamTask Dashboard Details](screenshots/dashboard/dashboard_2.png)

### 📁 Project Management

**Projects Overview**

![TeamTask Projects](screenshots/projects/projects.png)

### ✅ Task Management

**Task Management Interface**

![TeamTask Tasks](screenshots/tasks/task.png)

### 👥 Team Collaboration

**Team Directory**

![TeamTask Team Directory](screenshots/collaboration/team_directory.png)

**Notifications**

![TeamTask Notifications](screenshots/collaboration/notifications.png)


## 🤖 10. AI-Assisted Development Experience

AI-assisted development tools were explored during the development of TeamTask to support technical understanding, implementation approaches, debugging, and code quality.

Code0 was installed and configured through its Visual Studio Code extension, with GitHub Copilot selected as the provider.

### Areas of AI-Assisted Development

1. **Backend API Development:** Exploring REST API structures, controller organisation, request handling, and error-handling approaches.
2. **Frontend Component Development:** Understanding reusable React components, forms, modals, and dashboard layouts.
3. **Debugging and Error Resolution:** Exploring approaches to API integration, authentication, and application errors.
4. **Code Explanation and Refactoring:** Understanding existing code, asynchronous JavaScript, middleware, and maintainable code structures.
5. **Testing and Validation:** Identifying test scenarios for authentication, permissions, project operations, and task workflows.

### Usage Limitations

The Code0 daily tool-call quota of 400 calls was exhausted during development. Token and context limitations also restricted the amount of source code and development context that could be processed in individual interactions.

These limitations reduced the extent to which Code0 could be used throughout the project. The development areas listed above describe AI-assistance use cases considered during development, not five independently verified Code0-generated implementations.

### Independent Verification

Application functionality was independently reviewed and tested using:

- Thunder Client.
- Node.js Test Runner.
- Supertest.
- MongoDB Atlas.
- Vite production builds.
- Manual application testing.

For additional details, refer to the [Code0 Development Documentation](docs/CODE0_USAGE.md).

## 🔮 11. Future Enhancements

Potential future improvements include:

- Real-time collaboration and task updates.
- Email and push notifications.
- Advanced project analytics.
- Enhanced reporting and export functionality.
- Calendar integration.
- Additional project productivity features.

## 🔗 12. Repository Information

**Project:** TeamTask – Team Task & Project Management System

**GitHub Repository:**

[https://github.com/Prashik007-sudo/TeamTask](https://github.com/Prashik007-sudo/TeamTask)

## 🎯 13. Conclusion

TeamTask demonstrates the development of a full-stack project management application using the MERN stack.

It combines authentication, role-based permissions, project and task management, team collaboration, notifications, and activity tracking in a centralized platform.

The project also demonstrates practical implementation of REST APIs, database modelling, frontend-backend integration, automated testing, and version control.

---

<div align="center">

### 🚀 TeamTask

**Organize Projects. Manage Tasks. Collaborate Better.**

Made with ❤️ using the MERN Stack.

</div>