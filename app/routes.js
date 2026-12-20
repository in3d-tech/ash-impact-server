import { Router } from "express";
import { Course, COURSE_STATUSES, toPublicCourse } from "./Course.js";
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

router.use((err, _req, res, _next) => {
  console.error("Courses error:", err);
  res
    .status(500)
    .json({ error: "Something went wrong on our side. Please try again." });
});

export default router;
