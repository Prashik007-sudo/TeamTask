
# Code0 – AI-Assisted Development Experience

## 1. Overview

Code0 was included in the TeamTask development workflow through its Visual Studio Code extension.

The objective was to explore AI-assisted development for understanding code structures, implementing application features, debugging errors, improving code quality, and supporting testing activities.

The project follows a MERN stack architecture, with React.js on the frontend, Node.js and Express.js on the backend, and MongoDB as the database.

## 2. Code0 Extension Configuration

Code0 was installed and accessed through Visual Studio Code during the development process.

GitHub Copilot was selected as the provider in the extension configuration.

The following screenshot provides evidence of the extension being installed and configured.

![Code0 Extension in Visual Studio Code](./code0%20screenshot.png)

## 3. Development Use Cases

### 3.1 Backend API Development

**Technologies:** Node.js, Express.js, Mongoose, MongoDB

AI-assisted development was explored for understanding backend API structures and implementation approaches.

Areas of focus included:

- Understanding REST API architecture and the separation of routes, controllers, middleware, and models.
- Exploring CRUD operations for project and task management.
- Understanding how Express.js handles HTTP requests and responses.
- Reviewing request validation and error-handling approaches.
- Understanding JWT authentication middleware and role-based authorization.
- Exploring MongoDB queries and relationships using Mongoose references.

**Relevant TeamTask modules:**
- `server/controllers/`
- `server/routes/`
- `server/models/`
- `server/middleware/`

### 3.2 Frontend Component Development

**Technologies:** React.js, Vite, Tailwind CSS, React Router, Axios

AI-assisted development was considered for understanding component-based frontend development and organising reusable interface elements.

Areas of focus included:

- Understanding React functional components and hooks.
- Structuring reusable components such as modals, forms, navigation elements, and dashboard cards.
- Understanding state management using React Context API.
- Integrating frontend components with backend REST APIs through Axios.
- Implementing protected routes and role-based UI visibility.
- Organising frontend pages, services, components, and contexts.

**Relevant TeamTask modules:**
- `client/src/components/`
- `client/src/pages/`
- `client/src/context/`
- `client/src/services/`

### 3.3 Debugging and Error Resolution

**Technologies:** React.js, Express.js, Axios, MongoDB

Debugging was an important part of the development process. AI-assisted approaches were explored for understanding application errors and identifying possible solutions.

Areas of focus included:

- Understanding API request failures between frontend and backend.
- Investigating authentication and authorization errors.
- Understanding HTTP status codes such as 400, 401, 403, and 500.
- Reviewing frontend state and API response handling.
- Understanding MongoDB connection and query-related errors.
- Investigating production configuration issues during deployment.

The application was also tested manually to verify that identified issues were properly resolved.

### 3.4 Code Explanation and Refactoring

**Technologies:** JavaScript, React.js, Node.js, Express.js

AI-assisted code explanation and refactoring approaches were considered to improve understanding and maintainability.

Areas of focus included:

- Understanding the purpose and execution flow of existing functions.
- Reviewing asynchronous JavaScript using async/await.
- Understanding middleware execution in Express.js.
- Exploring separation of concerns between controllers, routes, services, and models.
- Reviewing reusable functions and common application logic.
- Understanding error handling and validation patterns.
- Maintaining readable and organised project code.

The objective was to understand the implementation rather than blindly adopt generated code.

### 3.5 Testing and Validation

**Technologies:** Node.js Test Runner, Supertest, MongoDB Memory Server, Thunder Client

Testing assistance was considered for identifying important test scenarios and understanding backend validation requirements.

Areas of focus included:

- Authentication tests for registration and login.
- Testing protected routes and JWT authentication.
- Verifying role-based access permissions.
- Testing project creation, updating, retrieval, and deletion.
- Testing task assignment, status changes, and validation.
- Testing comments, notifications, and collaboration workflows.
- Identifying invalid inputs and expected error responses.

The backend automated test suite was executed independently and successfully passed 195 tests.

## 4. Independent Development and Verification

AI-assisted development was treated as a supporting resource rather than a replacement for understanding and testing the application.

The following tools and methods were used for independent verification:

| Tool | Purpose |
|---|---|
| Visual Studio Code | Application development |
| Thunder Client | REST API testing |
| MongoDB Atlas | Database and document verification |
| Node.js Test Runner | Automated backend testing |
| Supertest | HTTP endpoint testing |
| Vite | Frontend production build |
| Git and GitHub | Version control and project management |

Application functionality was also manually verified across authentication, project management, task management, team directory, notifications, and role-based permissions.

## 5. Code0 Usage Limitations

Although the Code0 extension was installed and configured, its usage was affected by the following limitations:

### Daily Tool-Call Limit

The available daily quota of 400 tool calls was exhausted during development. This restricted further interactions with the extension until the quota reset.

### Token and Context Limitations

Token and context limits restricted how much source code and development context could be processed in individual interactions. Larger code sections and multi-file development tasks therefore required additional attention to context and input size.

### Impact on Development

These limitations reduced the extent to which Code0 could be used throughout the project. Development and testing continued using Visual Studio Code and the other development tools listed above.

The development areas documented in this section describe intended or explored AI-assistance use cases, not five independently verified Code0-generated implementations.

## 6. Conclusion

Code0 was explored as an AI-assisted development resource during the TeamTask project.

The development process emphasised understanding the application architecture, reviewing implementation decisions, testing functionality, and independently verifying results.

Despite the extension's usage limitations, the project was developed with a focus on maintainable code, secure authentication, role-based access, and functional application workflows.
