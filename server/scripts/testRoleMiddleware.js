
import { authorize } from "../middleware/roleMiddleware.js";

const testAuthorization = (role, allowedRoles) => {
  const req = {
    user: { role },
  };

  const res = {
    statusCode: 200,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.response = data;
      return this;
    },
  };

  let nextCalled = false;

  const next = () => {
    nextCalled = true;
  };

  authorize(...allowedRoles)(req, res, next);

  return {
    role,
    allowedRoles,
    statusCode: res.statusCode,
    nextCalled,
    response: res.response || null,
  };
};

console.log("\n--- ROLE AUTHORIZATION TESTS ---");

console.log(
  "Admin accessing Admin-only route:",
  testAuthorization("Admin", ["Admin"])
);

console.log(
  "Manager accessing Admin-only route:",
  testAuthorization("Manager", ["Admin"])
);

console.log(
  "Member accessing Member route:",
  testAuthorization("Member", ["Member"])
);

console.log(
  "Member accessing Manager-only route:",
  testAuthorization("Member", ["Manager"])
);
