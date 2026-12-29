const jwt = require("jsonwebtoken");
const { User } = require("../models");

function auth(requiredRole) {
  return async (req, res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Authentication required" });
    try {
      const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET || "development-only-secret-change-me");
      const user = await User.findByPk(payload.sub);
      if (!user) return res.status(401).json({ error: "Invalid session" });
      if (requiredRole && !requiredRole.includes(user.role)) return res.status(403).json({ error: "Forbidden" });
      req.user = user;
      next();
    } catch {
      res.status(401).json({ error: "Invalid or expired token" });
    }
  };
}

module.exports = auth;
