const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const auth = require("../middleware/auth");
const { Candidate, Resume } = require("../models");

const uploadDir = path.resolve("uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx"];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

const router = express.Router();

router.get("/", auth(["candidate"]), async (req, res, next) => {
  try {
    const candidate = await Candidate.findOne({ where: { userId: req.user.id } });
    res.json(await Resume.findAll({ where: { candidateId: candidate.id }, order: [["createdAt", "DESC"]] }));
  } catch (error) { next(error); }
});

router.post("/", auth(["candidate"]), upload.single("resume"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Resume file is required (PDF, DOC or DOCX)" });
    const candidate = await Candidate.findOne({ where: { userId: req.user.id } });
    const resume = await Resume.create({
      candidateId: candidate.id,
      originalName: req.file.originalname,
      fileName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
    res.status(201).json(resume);
  } catch (error) { next(error); }
});

router.get("/:id/download", auth(["candidate", "admin"]), async (req, res, next) => {
  try {
    const resume = await Resume.findByPk(req.params.id);
    if (!resume) return res.status(404).json({ error: "Resume not found" });
    if (req.user.role !== "admin") {
      const candidate = await Candidate.findOne({ where: { userId: req.user.id } });
      if (resume.candidateId !== candidate.id) return res.status(403).json({ error: "Forbidden" });
    }
    res.download(path.join(uploadDir, resume.fileName), resume.originalName);
  } catch (error) { next(error); }
});

module.exports = router;
