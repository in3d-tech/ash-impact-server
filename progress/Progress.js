import mongoose from "mongoose";

// One document per user per video. Kept out of the User document because
// requireAuth loads the user on every request, and saved answers can be large.
const progressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    videoId: { type: String, required: true }, // the play-link ID: play.nesoi.ai/<this>
    scene: { type: String }, // where they left off
    sceneIndex: { type: Number }, // 1-based position of that scene
    sceneCount: { type: Number },
    furthestIndex: { type: Number, default: 0 }, // never goes down
    completed: { type: Boolean, default: false }, // stays true once finished
    // The video's saved answers as a JSON string: some of its keys contain dots
    state: { type: String, default: "{}" },
  },
  { timestamps: true, collection: "videoProgress" },
);
progressSchema.index({ userId: 1, videoId: 1 }, { unique: true });

export const Progress = mongoose.model("Progress", progressSchema);

/** What a library card shows. */
export function toSummary(p) {
  const percent = p.sceneCount
    ? Math.min(100, Math.round(((p.furthestIndex ?? 0) / p.sceneCount) * 100))
    : 0;
  // Some videos loop back to the start and never say "completed", so reaching
  // the last scene counts as finished too.
  const completed = !!p.completed || percent >= 100;
  return { percent: completed ? 100 : percent, completed };
}

/** What the video gets back when it's reopened. */
export function toSaved(p) {
  const atEnd = !!p.sceneCount && p.sceneIndex >= p.sceneCount;
  return {
    // Left at the end: start over, but keep the answers
    ...(p.scene && !atEnd ? { scene: p.scene } : {}),
    state: JSON.parse(p.state || "{}"),
  };
}
