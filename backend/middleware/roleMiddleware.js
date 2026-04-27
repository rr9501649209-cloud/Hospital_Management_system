/**
 * Middleware to check user roles and grant access accordingly
 * This middleware ensures only users with allowed roles can access protected routes
 * 
 * @param {...string} allowedRoles - Roles that are allowed to access the route
 * @returns {function} Express middleware function
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated. Please login first.',
      });
    }

    const userRole = String(req.user.role || '').toLowerCase();
    const normalizedAllowed = allowedRoles.map((role) => String(role).toLowerCase());

    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. You need one of these roles: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
};

module.exports = authorize;
