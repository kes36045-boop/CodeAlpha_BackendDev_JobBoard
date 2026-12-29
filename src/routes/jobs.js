const express = require("express");
const { Op } = require("sequelize");
const auth = require("../middleware/auth");
const { Job, Employer } = require("../models");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { q, location, type, status = "published", salaryMin } = req.query;
    const where = {};
    if (status) where.status = status;
    if (location) where.location = { [Op.like]: `%${location}%` };
    if (type) where.type = type;
    if (salaryMin) where.salaryMin = { [Op.gte]: Number(salaryMin) };
    if (q) where[Op.or] = [
      { title: { [Op.like]: `%${q}%` } },
      { description: { [Op.like]: `%${q}%` } },
    ];
    const jobs = await Job.findAll({ where, include: Employer, order: [["createdAt", "DESC"]] });
    res.json(jobs);
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const job = await Job.findByPk(req.params.id, { include: Employer });
    if (!job) return res.status(404).json({ error: "Job not found" });
    res.json(job);
  } catch (error) { next(error); }
});

router.post("/", auth(["employer"]), async (req, res, next) => {
  try {
    const employer = await Employer.findOne({ where: { userId: req.user.id } });
    if (!employer) return res.status(400).json({ error: "Employer profile required" });
    const job = await Job.create({ ...req.body, employerId: employer.id });
    res.status(201).json(job);
  } catch (error) { next(error); }
});

router.patch("/:id", auth(["employer"]), async (req, res, next) => {
  try {
    const employer = await Employer.findOne({ where: { userId: req.user.id } });
    const job = await Job.findByPk(req.params.id);
    if (!job) return res.status(404).json({ error: "Job not found" });
    if (!employer || job.employerId !== employer.id) return res.status(403).json({ error: "Forbidden" });
    await job.update(req.body);
    res.json(job);
  } catch (error) { next(error); }
});

module.exports = router;
