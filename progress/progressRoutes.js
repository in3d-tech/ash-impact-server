import express, { Router } from "express";
import { Progress, toSaved, toSummary } from "./Progress.js";
import { requireAuth, wrap } from "../auth/middleware.js";

const router = Router();

const validId = (id) => typeof id === "string" && /^[\w-]{1,80}$/.test(id);
const isCount = (n) => Number.isInteger(n) && n >= 0 && n <= 10000;

// GET /api/progress -> { progress: { [videoId]: { percent, completed } } }
router.get(
  "/progress",
  requireAuth,
  wrap(async (req, res) => {
    const docs = await Progress.find({ userId: req.user._id }).select("-state");
    res.json({
      progress: Object.fromEntries(docs.map((p) => [p.videoId, toSummary(p)])),
    });
  }),
);

// GET /api/progress/:videoId -> { saved: { scene?, state } | null }
router.get(
  "/progress/:videoId",
  requireAuth,
  wrap(async (req, res) => {
    const { videoId } = req.params;
    if (!validId(videoId)) {
      return res.status(400).json({ error: "Invalid video." });
    }
    const p = await Progress.findOne({ userId: req.user._id, videoId });
    res.json({ saved: p ? toSaved(p) : null });
  }),
);

// PUT /api/progress/:videoId  (the video's own update) -> { percent, completed }
router.put(
  "/progress/:videoId",
  requireAuth,
  express.json({ limit: "500kb" }),
  wrap(async (req, res) => {
    const { videoId } = req.params;
    const b = req.body ?? {};
    if (!validId(videoId) || b.video !== videoId) {
      return res.status(400).json({ error: "Invalid video." });
    }

    // Only touch what this update contains
    const set = {};
    const max = { completed: b.completed === true };
    if (b.scene != null) set.scene = String(b.scene).slice(0, 200);
    if (isCount(b.scene_count)) set.sceneCount = b.scene_count;
    if (isCount(b.scene_index)) {
      set.sceneIndex = b.scene_index;
      max.furthestIndex = b.scene_index;
    }
    if (b.state && typeof b.state === "object") {
      set.state = JSON.stringify(b.state);
    }

    const p = await Progress.findOneAndUpdate(
      { userId: req.user._id, videoId }, // always the logged-in user
      { $set: set, $max: max },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    res.json(toSummary(p));
  }),
);

router.use((err, _req, res, _next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error("Progress error:", err);
  res.status(status).json({ error: "Could not load or save progress." });
});

export default router;
