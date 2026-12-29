const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Employer, Candidate } = require("../models");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, role = "candidate", employerName } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "name, email and password are required" });
    if (!["candidate", "employer"].includes(role)) return res.status(400).json({ error: "Invalid role" });
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ error: "Email already registered" });
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10), role });
    if (role === "employer") await Employer.create({ name: employerName || name, userId: user.id });
    else await Candidate.create({ userId: user.id });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) { next(error); }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password || "", user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET || "development-only-secret-change-me", { expiresIn: "12h" });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { next(error); }
});

module.exports = router;
