const express = require("express");
const auth = require("../middleware/auth");
const { Application, Candidate, Job, Employer, Notification } = require("../models");

const router = express.Router();

router.post("/", auth(["candidate"]), async (req, res, next) => {
  try {
    const { jobId, coverLetter } = req.body;
    const candidate = await Candidate.findOne({ where: { userId: req.user.id } });
    const job = await Job.findByPk(jobId);
    if (!job) return res.status(404).json({ error: "Job not found" });
    const existing = await Application.findOne({ where: { candidateId: candidate.id, jobId } });
    if (existing) return res.status(409).json({ error: "Already applied to this job" });
    const application = await Application.create({ candidateId: candidate.id, jobId, coverLetter });
    const employer = await Employer.findByPk(job.employerId);
    await Notification.create({
      userId: employer.userId,
      message: `${req.user.name} applied for ${job.title}`,
    });
    res.status(201).json(application);
  } catch (error) { next(error); }
});

router.get("/mine", auth(["candidate"]), async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({ where: { userId: req.user.id } });
    res.json(await Application.findAll({ where: { candidateId: candidate.id }, include: [Job], order: [["createdAt", "DESC"]] }));
  } catch (error) { next(error); }
});

router.get("/job/:jobId", auth(["employer"]), async (req, res, next) => {
  try {
    const employer = await Employer.findOne({ where: { userId: req.user.id } });
    const job = await Job.findByPk(req.params.jobId);
    if (!job) return res.status(404).json({ error: "Job not found" });
    if (job.employerId !== employer.id) return res.status(403).json({ error: "Forbidden" });
    res.json(await Application.findAll({ where: { jobId: job.id }, include: [Candidate] }));
  } catch (error) { next(error); }
});

router.patch("/:id/status", auth(["employer"]), async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ["submitted", "reviewed", "interview", "offered", "rejected"];
    if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid status" });
    const employer = await Employer.findOne({ where: { userId: req.user.id } });
    const application = await Application.findByPk(req.params.id, { include: [Job] });
    if (!application) return res.status(404).json({ error: "Application not found" });
    if (application.Job.employerId !== employer.id) return res.status(403).json({ error: "Forbidden" });
    await application.update({ status });
    const candidate = await Candidate.findByPk(application.candidateId);
    await Notification.create({ userId: candidate.userId, message: `Your application status changed to ${status}` });
    res.json(application);
  } catch (error) { next(error); }
});

module.exports = router;
