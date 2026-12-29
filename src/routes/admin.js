const express = require("express");
const { fn, col } = require("sequelize");
const auth = require("../middleware/auth");
const { User, Job, Application } = require("../models");

const router = express.Router();

router.get("/users", auth(["admin"]), async (req, res) => {
  res.json(await User.findAll({ attributes: ["id", "name", "email", "role", "createdAt"] }));
});

router.get("/stats", auth(["admin"]), async (req, res) => {
  res.json({
    users: await User.count(),
    jobs: await Job.count(),
    applications: await Application.count(),
    applicationsByStatus: await Application.findAll({
      attributes: ["status", [fn("COUNT", col("id")), "count"]],
      group: ["status"],
    }),
  });
});

module.exports = router;
