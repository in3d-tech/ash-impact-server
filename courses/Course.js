import mongoose from "mongoose";

export const COURSE_STATUSES = ["pending", "failed", "succeeded"];

// One document per course/module sent to Nessa for generation.
const courseSchema = new mongoose.Schema(
  {
    // The request_id we send to Nessa; its callback uses it to find this document.
    requestId: { type: String, required: true, unique: true },
    topic: { type: String, default: "" },
    prompt: { type: String, default: "" }, // the full script that was sent (kept for retries/debugging)

    createdBy: { type: String, required: true, lowercase: true, trim: true }, // admin's email
    createdById: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },

    status: {
      type: String,
      enum: COURSE_STATUSES,
      default: "pending",
      index: true,
    },
    error: { type: String },
    completedAt: { type: Date },

    // Filled in when Nessa reports success
    video: {
      id: { type: String },
      title: { type: String },
      playUrl: { type: String },
      editUrl: { type: String },
    },
  },
  { timestamps: true, collection: "courses" }, // createdAt / updatedAt
);

export const Course = mongoose.model("Course", courseSchema);

/** A course as a notification for the admin who created or edited it. */
export function toNotification(c) {
  return {
    id: c._id.toString(),
    title: c.topic || c.video?.title || "",
    status: c.status,
    at: c.completedAt ?? c.createdAt, // moves forward when it finishes, so it's unread again
  };
}

/** What the client gets back. Leaves out the (long) prompt. */
export function toPublicCourse(c) {
  return {
    id: c._id.toString(),
    requestId: c.requestId,
    topic: c.topic ?? "",
    createdBy: c.createdBy,
    status: c.status,
    ...(c.error ? { error: c.error } : {}),
    ...(c.video?.playUrl ? { video: { ...c.video } } : {}),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    ...(c.completedAt ? { completedAt: c.completedAt } : {}),
  };
}
