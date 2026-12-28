const { check, staffSessions, adminSessions } = require("../lib/access");

function requireStaff(req, _res, next) {
  check(staffSessions.isValid(req.cookies.staff), "Sign in required", 401);
  next();
}

function requireAdmin(req, _res, next) {
  check(
    adminSessions.isValid(req.cookies.manager),
    "Admin sign in required",
    401,
  );
  next();
}

module.exports = { requireStaff, requireAdmin };
