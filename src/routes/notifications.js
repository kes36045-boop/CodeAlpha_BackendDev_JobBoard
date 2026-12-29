const express = require("express");
const auth = require("../middleware/auth");
const { Notification } = require("../models");

const router = express.Router();

router.get("/", auth(), async (req, res, next) => {
  try {
    res.json(await Notification.findAll({ where: { userId: req.user.id }, order: [["createdAt", "DESC"]] }));
  } catch (error) { next(error); }
});

router.patch("/:id/read", auth(), async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification) return res.status(404).json({ error: "Notification not found" });
    if (notification.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
    await notification.update({ read: true });
    res.json(notification);
  } catch (error) { next(error); }
});

module.exports = router;
