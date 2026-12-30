import express from "express";
import crypto from "crypto";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";
import { AzureOpenAI } from "openai";
import { connectDb } from "./db.js";
import authRoutes from "./auth/routes.js";
import shopRoutes from "./auth/shopRoutes.js";
import courseRoutes from "./courses/routes.js";
import { Course } from "./courses/Course.js";
import progressRoutes from "./progress/progressRoutes.js";
import { syncSandboxCatalog } from "./payments/catalog.js";
import { paddleWebhook } from "./payments/webhook.js";
// To lock a route to logged-in users / admins:  app.post("/x", requireAuth, requireAdmin, handler)
import { requireAuth, requireAdmin } from "./auth/middleware.js";

for (const k of [
  "WORKFLOW_ID",
  "WORKFLOW_SECRET",
  "PUBLIC_URL",
  "CALLBACK_TOKEN",
  "MONGODB_URI",
  "JWT_SECRET",
]) {
  if (!process.env[k]) {
    console.error(`Missing ${k} in .env`);
    process.exit(1);
  }
}
const { WORKFLOW_ID, WORKFLOW_SECRET, PUBLIC_URL, CALLBACK_TOKEN } =
  process.env;

const jobs = new Map();
let library = { videos: [], folders: [], updatedAt: null, refreshing: false };

const app = express();
app.set("trust proxy", 1); // real client IPs behind your host's proxy (used by the login rate limit)

const allowedOrigins = [
  "http://localhost:5173",
  "https://ash-impact-client-five.vercel.app",
  "https://ash-impact-client-rdvw.vercel.app",
  "https://www.ashimpact.org",
  "https://www.ashimpactresilience.com",
];

const sampleBasisVideos = [
  {
    id: "6b0d479aa8db39d68ba7000f",
    name: "indonesia2",
    url: "ex_indonesia_2.txt",
  },
  {
    id: "6b1f97a70ff94e892717bc74",
    name: "firefighter",
    url: "ex_firefighters.txt",
  },
  {
    id: "6b1140d8dd75ad5db5cd137e",
    name: "Module 2 — Stress physiology and regulation",
    url: "updated_sample_2.txt",
  },
];

// app.use(cors({ origin: "http://localhost:5173" }));
app.use(
  cors({
    origin: (origin, callback) => {
      // allow tools like Postman/curl (no origin) and listed origins
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    // credentials: true, // keep this only if you use cookies/sessions
  }),
);

// ---- Paddle payments. Must stay above express.json(): the signature needs the raw body ----
app.post(
  "/webhooks/paddle",
  express.raw({ type: "application/json" }),
  paddleWebhook,
);

// ---- Video progress: /api/progress. Above express.json() because saved answers can
// exceed its 100kb limit; the save route has its own, larger one ----
app.use("/api", progressRoutes);

app.use(express.json());

// ---- Auth: /api/auth/signup, /login, /google, /me and /api/admin/users ----
app.use("/api", authRoutes);
// ---- Likes, cart, purchased: /api/me/shop, /api/me/likes, /api/me/cart/*, /api/me/checkout ----
app.use("/api", shopRoutes);
// ---- Generated courses: GET /api/courses?status=pending (admins only) ----
app.use("/api", courseRoutes);

// Shared signed call to Nesoi
const GATEWAY =
  "https://llm-gateway.nesoi.ai/gateway/api/workflow-triggers/trigger/webhook";
const DEFAULT_TEMPLATE_FILE = "ex_indonesia_2.txt";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const samplesDir = path.join(__dirname, "samples");

console.log("exists:", fs.existsSync(samplesDir));
console.log("files:", fs.readdirSync(samplesDir));

const readSample = (file) =>
  fs.readFileSync(path.join(samplesDir, file), "utf8");

const DEFAULT_TEMPLATE = readSample(DEFAULT_TEMPLATE_FILE);

// id -> template text, loaded once at startup (fails fast if a file is missing)
const templatesById = new Map(
  sampleBasisVideos.map((v) => [v.id, readSample(v.url)]),
);

function buildSystemPrompt(template) {
  return [
    "You write production prompts for interactive training videos.",
    "Below is a TEMPLATE showing the structure, level of detail, tone and format a finished prompt must follow.",
    "Using the user's request, write a complete new prompt in that same format.",
    "Do not copy the template's scenario or dialogue; only follow its structure.",
    "Return only the finished prompt text.",
    "",
    "=== TEMPLATE ===",
    template,
  ].join("\n");
}

const PROMPT_TEMPLATE = fs.readFileSync(
  path.join(
    __dirname,
    "samples",
    "ex_indonesia_2.txt", // "ex_firefighters.txt",   //"ex_realistic_interactive.txt", // "updated_sample_2.txt", // "ASH_Impact_PFA_Interactive_Video_Demo.docx.txt",
  ),
  "utf8",
);

// near the top, after env checks (add the three AZURE_* vars to the check list)
const azure = new AzureOpenAI({
  endpoint: process.env.AZURE_OPENAI_ENDPOINT,
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  apiVersion: "2024-10-21",
  deployment: process.env.AZURE_OPENAI_DEPLOYMENT,
});

async function triggerNesoi({ workflowId, secret, payload }) {
  const body = JSON.stringify(payload);
  const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const r = await fetch(`${GATEWAY}/${workflowId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-webhook-signature": sig },
    body,
  });
  const text = await r.text();
  console.log("Nesoi trigger response:", r.status, text);
  if (!r.ok) throw new Error(`Trigger failed: ${r.status} ${text}`);
}

// slug -> playable link (full URLs pass through untouched)
const toPlayUrl = (u) =>
  !u ? null : /^https?:\/\//.test(u) ? u : `${process.env.PLAY_BASE_URL}${u}`;

function tokenOk(req) {
  const a = Buffer.from(String(req.query.token ?? ""));
  const b = Buffer.from(CALLBACK_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function refreshLibrary() {
  if (library.refreshing) return;
  library.refreshing = true;
  try {
    await triggerNesoi({
      workflowId: process.env.NESSA_LIST_WORKFLOW_ID,
      secret: process.env.NESSA_LIST_SECRET,
      payload: {
        callback_url: `${PUBLIC_URL}/nessa/library?token=${CALLBACK_TOKEN}`,
        request_id: crypto.randomUUID(),
      },
    });
  } catch (err) {
    library.refreshing = false;
    throw err;
  }
  // don't get stuck in "refreshing" if the callback never arrives
  setTimeout(
    () => {
      library.refreshing = false;
    },
    5 * 60 * 1000,
  );
}

const FOLDER = { name: "Jeremy_tests", id: "6b0bf2f145a3c3dc47af888e" };

/**
 * Shared by "create" and "edit": records a pending Course (so it shows in
 * Pending courses and the /nessa/result callback can find it), then sends
 * the prompt to Nessa. Writes the HTTP response itself.
 */
async function startNessaJob({ req, res, topic, prompt, videoPrompt }) {
  const request_id = crypto.randomUUID();

  // Record the course before triggering Nessa, so its callback always finds it
  let course;
  try {
    course = await Course.create({
      requestId: request_id,
      topic,
      prompt,
      createdBy: req.user.email,
      createdById: req.user._id,
      status: "pending",
    });
  } catch (err) {
    console.error("Could not save course:", err);
    return res
      .status(500)
      .json({ error: "Could not save the course. Please try again." });
  }

  jobs.set(request_id, { status: "pending", result: null, clients: new Set() });

  try {
    console.log("sending prompt to nessa now!");
    console.log("videoPrompt length:", videoPrompt.length);

    await triggerNesoi({
      workflowId: WORKFLOW_ID,
      secret: WORKFLOW_SECRET,
      payload: {
        mode: "create_video", // same Nessa workflow for edits; the prompt says what to do
        prompt: videoPrompt,
        callback_url: `${PUBLIC_URL}/nessa/result`,
        request_id,
        nonce: crypto.randomUUID(),
      },
    });
    res.json({ jobId: request_id, courseId: course._id.toString() });
  } catch (err) {
    jobs.delete(request_id);
    console.error(err);
    // Nessa never got it, so it will never call back: mark it failed now
    await Course.updateOne(
      { _id: course._id },
      {
        status: "failed",
        error: "Failed to trigger workflow",
        completedAt: new Date(),
      },
    ).catch((e) => console.error("Could not mark course failed:", e));
    res.status(502).json({ error: "Failed to trigger workflow" });
  }
}

// ---- Create flow ----
app.post("/api/videos", requireAuth, requireAdmin, async (req, res) => {
  const { topic, prompt } = req.body;
  if (!topic?.trim() && !prompt?.trim()) {
    return res.status(400).json({ error: "topic or prompt required" });
  }

  // Use the generated script if we have one, otherwise fall back to the topic
  const base = prompt?.trim()
    ? `Create a new interactive video from the following production script:\n\n${prompt.trim()}`
    : `Create a new interactive video about: ${topic}`;

  const videoPrompt =
    `${base}\n\nWhen it's published, place the video in the dashboard folder ` +
    `"${FOLDER.name}" (folder_id ${FOLDER.id}) and include the folder in the result.`;

  await startNessaJob({
    req,
    res,
    topic: topic?.trim() ?? "",
    prompt: prompt?.trim() ?? "",
    videoPrompt,
  });
});

// ---- Edit flow ----
// Body: { videoId, edit, title? }. Sends "I am looking to edit this video: <id>: <edit>"
// to Nessa and lists it under Pending courses until the callback arrives.
app.post("/api/library/edit", requireAuth, requireAdmin, async (req, res) => {
  const { videoId, edit, title } = req.body ?? {};
  if (typeof videoId !== "string" || !videoId.trim()) {
    return res.status(400).json({ error: "videoId required" });
  }
  const editText = typeof edit === "string" ? edit.trim() : "";
  const newTitle = typeof title === "string" ? title.trim() : "";

  const video = library.videos.find((v) => v.id === videoId);
  const renaming = !!newTitle && newTitle !== (video?.title ?? "");
  if (!editText && !renaming) {
    return res
      .status(400)
      .json({ error: "Describe the changes you'd like, or change the title" });
  }

  const instructions = [
    editText,
    renaming ? `Also rename the video to "${newTitle}".` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const videoPrompt = `I am looking to edit this video: ${videoId}: ${instructions}`;

  await startNessaJob({
    req,
    res,
    // Shown as the row name in Pending courses
    topic: `Edit: ${video?.title || newTitle || videoId}`,
    prompt: instructions,
    videoPrompt,
  });
});

app.post("/nessa/result", async (req, res) => {
  console.log("Nessa callback:", JSON.stringify(req.body, null, 2));
  res.sendStatus(200);
  const evt = req.body;

  // Update the course document first. It lives in Mongo, so this still works
  // after a server restart, when the in-memory `jobs` entry below is gone.
  if (evt?.request_id) {
    const ok = evt.status === "completed";
    try {
      const updated = await Course.findOneAndUpdate(
        { requestId: evt.request_id },
        ok
          ? {
              status: "succeeded",
              completedAt: new Date(),
              video: {
                id: evt.video?.id ?? undefined,
                title: evt.video?.title,
                playUrl: evt.video?.play_url,
                editUrl: evt.video?.edit_url,
              },
            }
          : {
              status: "failed",
              completedAt: new Date(),
              error: String(evt.error ?? "Video generation failed"),
            },
      );
      if (!updated) console.warn("No course for request_id:", evt.request_id);
    } catch (err) {
      console.error("Could not update course:", err);
    }
  }

  const job = jobs.get(evt.request_id);
  if (!job) return console.warn("Unknown request_id:", evt.request_id);

  job.status = evt.status === "completed" ? "completed" : "failed";
  job.result =
    evt.status === "completed"
      ? {
          status: "completed",
          title: evt.video?.title,
          play_url: evt.video?.play_url,
          edit_url: evt.video?.edit_url,
        }
      : { status: "failed", error: evt.error };

  // Add the new video straight to the library cache
  if (evt.status === "completed" && evt.video?.play_url) {
    const exists = library.videos.some((v) => v.url === evt.video.play_url);
    if (!exists) {
      library.videos.unshift({
        id: evt.video.id ?? null,
        title: evt.video.title,
        url: evt.video.play_url,
        playUrl: evt.video.play_url,
        status: "done",
        folder_id: null,
      });
    }
  }

  for (const c of job.clients)
    c.write(`data: ${JSON.stringify(job.result)}\n\n`);
});

app.get("/api/videos/:jobId/events", (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.sendStatus(404);
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();

  if (job.result) {
    res.write(`data: ${JSON.stringify(job.result)}\n\n`);
  } else if (job.buffer) {
    // still generating: send everything so far, then deltas follow
    res.write(
      `data: ${JSON.stringify({ type: "snapshot", text: job.buffer })}\n\n`,
    );
  }

  job.clients.add(res);
  const ping = setInterval(() => res.write(": ping\n\n"), 25000);
  req.on("close", () => {
    clearInterval(ping);
    job.clients.delete(res);
  });
});

// ---- Library flow ----
app.post("/api/library/refresh", requireAuth, async (req, res) => {
  try {
    console.log("attmepting to refresh");
    await refreshLibrary();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "Failed to trigger refresh" });
  }
});

app.post("/nessa/library", (req, res) => {
  if (!tokenOk(req)) return res.sendStatus(401);
  const evt = req.body;
  res.sendStatus(200); // always acknowledge so they don't retry
  const folders = Array.isArray(evt.folders) ? evt.folders : [];
  const folderName = new Map(folders.map((f) => [f.id, f.name]));

  if (evt?.event === "nessa.library.listed" && Array.isArray(evt.videos)) {
    library = {
      videos: evt.videos.map((v) => ({
        ...v,
        playUrl: toPlayUrl(v.url),
        folderName: v.folder_id ? (folderName.get(v.folder_id) ?? null) : null,
      })),
      folders,
      updatedAt: new Date().toISOString(),
      refreshing: false,
      lastError: null,
    };
    console.log(`Library updated: ${library.videos.length} videos`);
    syncSandboxCatalog(library.videos); // sandbox only: gives new videos a test price
  } else {
    library.refreshing = false;
    library.lastError = evt?.error ?? "Unexpected response from Nesoi";
    console.warn("Library refresh failed:", library.lastError);
  }
});

// Video links only go to admins and to people who own the course
app.get("/api/library", requireAuth, (req, res) => {
  const isAdmin = req.user.role === "admin";
  const owned = new Set(req.user.courses.map((c) => c.key));
  res.json({
    ...library,
    videos: library.videos.map((v) =>
      isAdmin || owned.has(v.id)
        ? v
        : {
            id: v.id,
            title: v.title,
            status: v.status,
            thumbnail_url: v.thumbnail_url,
            folder_id: v.folder_id,
            folderName: v.folderName,
            url: null,
            playUrl: null,
          },
    ),
  });
});

const SYSTEM_PROMPT = [
  "You write production prompts for interactive training videos.",
  "Below is a TEMPLATE showing the structure, level of detail, tone and format a finished prompt must follow.",
  "Using the user's request, write a complete new prompt in that same format.",
  "Do not copy the template's scenario or dialogue; only follow its structure.",
  "Return only the finished prompt text.",
  "",
  "=== TEMPLATE ===",
  PROMPT_TEMPLATE,
].join("\n");

// push one SSE event to every client watching a job
function send(job, evt) {
  for (const c of job.clients) c.write(`data: ${JSON.stringify(evt)}\n\n`);
}

function finishJob(job, result) {
  job.status = result.status;
  job.result = result;
  send(job, result);
  // free memory a few minutes after completion
  setTimeout(
    () => {
      for (const [id, j] of jobs) if (j === job) jobs.delete(id);
    },
    10 * 60 * 1000,
  );
}

app.post("/api/prompts", requireAuth, requireAdmin, async (req, res) => {
  const { topic, basisVideoId } = req.body;
  if (!topic?.trim()) return res.status(400).json({ error: "topic required" });

  // Only accept ids from our own list, so the client can't pick arbitrary files
  if (basisVideoId && !templatesById.has(basisVideoId)) {
    return res.status(400).json({ error: "Unknown basisVideoId" });
  }

  const template = basisVideoId
    ? templatesById.get(basisVideoId)
    : DEFAULT_TEMPLATE;
  const systemPrompt = buildSystemPrompt(template);

  console.log(
    basisVideoId
      ? `Using template for ${basisVideoId}`
      : "No basis video, using default template",
  );

  const request_id = crypto.randomUUID();
  // console.log("starting to generate prompt");
  // const { topic } = req.body;
  // if (!topic?.trim()) return res.status(400).json({ error: "topic required" });

  // console.log(
  //   basisVideoId
  //     ? `User picked basis video: ${basisVideoId}`
  //     : "User skipped, no basis video (null)",
  // );

  // const request_id = crypto.randomUUID();
  console.log("right before generare prompt");
  const job = {
    status: "pending",
    result: null,
    buffer: "", // text generated so far, used to catch up late connections
    clients: new Set(),
  };
  jobs.set(request_id, job);

  res.json({ jobId: request_id });

  (async () => {
    try {
      const stream = await azure.chat.completions.create({
        model: process.env.AZURE_OPENAI_DEPLOYMENT,
        messages: [
          { role: "system", content: systemPrompt }, // was SYSTEM_PROMPT, which ignored basisVideoId
          { role: "user", content: topic },
        ],
        max_tokens: 4000,
        temperature: 0.7,
        stream: true,
      });

      let finishReason = null;
      for await (const chunk of stream) {
        // Azure's first chunk often has empty `choices` (content filter metadata)
        const choice = chunk.choices?.[0];
        if (!choice) continue;

        const text = choice.delta?.content;
        if (text) {
          job.buffer += text;
          send(job, { type: "delta", text });
        }
        if (choice.finish_reason) finishReason = choice.finish_reason;
      }

      if (finishReason === "content_filter") {
        return finishJob(job, {
          status: "failed",
          error:
            "The request was blocked by the content filter. Try rephrasing.",
        });
      }
      finishJob(job, {
        status: "completed",
        prompt: job.buffer,
        truncated: finishReason === "length", // hit max_tokens
      });
    } catch (err) {
      console.error("Azure call failed:", err.status, err.message);
      finishJob(job, { status: "failed", error: "Prompt generation failed" });
    }
  })();
});

connectDb()
  .then(() => {
    app.listen(3000, () => {
      console.log("Listening on 3000");
      refreshLibrary().catch((e) =>
        console.error("Initial library refresh failed:", e.message),
      ); // fills the cache after restarts
    });
  })
  .catch((err) => {
    console.error("Could not connect to MongoDB:", err.message);
    console.error(
      "Check MONGODB_URI, and that this server's IP is allowed under Atlas → Network Access.",
    );
    process.exit(1);
  });
