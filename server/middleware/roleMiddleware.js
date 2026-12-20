
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    // Check whether authentication middleware ran first
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. Please log in first.",
      });
    }

    // Check whether user's role is allowed
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You do not have permission to perform this action.",
      });
    }

    next();
  };
};

export { authorize };
