import { Router } from "express";
import {
  Course,
  COURSE_STATUSES,
  toNotification,
  toPublicCourse,
} from "./Course.js";
import { User } from "../auth/User.js";
import { requireAdmin, requireAuth, wrap } from "../auth/middleware.js";

const router = Router();

// GET /api/courses?status=pending  (admins only) -> { courses: [...] }, newest first
router.get(
  "/courses",
  requireAuth,
  requireAdmin,
  wrap(async (req, res) => {
    const { status } = req.query;
    const filter = {};
    if (status !== undefined) {
      if (!COURSE_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Unknown status." });
      }
      filter.status = status;
    }
    const courses = await Course.find(filter)
      .select("-prompt")
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ courses: courses.map(toPublicCourse) });
  }),
);

/*
 * Notifications: one per course the logged-in user created or edited, built from
 * the courses themselves. It says "being created" at first and "complete" (or
 * failed) once /nessa/result has updated the course.
 */

// GET /api/notifications -> { notifications: [...], seenAt }, newest first
router.get(
  "/notifications",
  requireAuth,
  wrap(async (req, res) => {
    const courses = await Course.find({ createdById: req.user._id })
      .select("-prompt")
      .sort({ updatedAt: -1 })
      .limit(20);
    res.json({
      notifications: courses.map(toNotification).sort((a, b) => b.at - a.at),
      seenAt: req.user.notificationsSeenAt ?? null,
    });
  }),
);

// POST /api/notifications/seen  { seenAt } -> the newest notification the user has seen
router.post(
  "/notifications/seen",
  requireAuth,
  wrap(async (req, res) => {
    const seenAt = new Date(req.body?.seenAt ?? NaN);
    if (Number.isNaN(seenAt.getTime())) {
      return res.status(400).json({ error: "Invalid request." });
    }
    await User.updateOne(
      { _id: req.user._id },
      { $max: { notificationsSeenAt: seenAt } }, // never moves backwards
    );
    res.json({ ok: true });
  }),
);

router.use((err, _req, res, _next) => {
  console.error("Courses error:", err);
  res
    .status(500)
    .json({ error: "Something went wrong on our side. Please try again." });
});

export default router;
