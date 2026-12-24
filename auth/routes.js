import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { ROLES, User, toPublicUser } from "./User.js";
import { requireAdmin, requireAuth, signToken, wrap } from "./middleware.js";

const router = Router();

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const isAdminEmail = (email) => ADMIN_EMAILS.includes(email.toLowerCase());

// Numbers typed without a country code ("050-123-4567") are read as this country.
const DEFAULT_COUNTRY = process.env.PHONE_DEFAULT_COUNTRY || "IL";

// 20 attempts per 15 min per IP on login/signup/google
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many attempts. Please wait a few minutes and try again.",
  },
});

/* ---------- Validation ---------- */

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.");
const name = (label) =>
  z
    .string()
    .trim()
    .min(1, `Enter your ${label}.`)
    .max(50, `${label} is too long.`);
const phone = z
  .string()
  .trim()
  .min(1, "Enter your phone number.")
  .transform((value, ctx) => {
    const parsed = parsePhoneNumberFromString(value, DEFAULT_COUNTRY);
    if (!parsed || !parsed.isValid()) {
      ctx.addIssue({ code: "custom", message: "Enter a valid phone number." });
      return z.NEVER;
    }
    return parsed.number; // e.g. +972501234567
  });
// bcrypt only uses the first 72 bytes
const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be at most 72 characters.");

const signupSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  email,
  phone,
  password,
});
const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});
const googleSchema = z.object({ accessToken: z.string().min(1) });

const firstIssue = (err) => err.issues[0]?.message ?? "Invalid input.";

// So "no such email" takes as long as "wrong password" and doesn't reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

/** Records the login, promotes ADMIN_EMAILS, replies with { token, user }. */
async function finishLogin(user, res, status = 200) {
  user.lastLoginAt = new Date();
  if (isAdminEmail(user.email) && user.role !== "admin") user.role = "admin";
  await user.save();
  res
    .status(status)
    .json({ token: signToken(user._id.toString()), user: toPublicUser(user) });
}

const EMAIL_TAKEN =
  "An account with this email already exists. Log in instead.";

/* ---------- Routes ---------- */

// POST /api/auth/signup  { firstName, lastName, email, phone, password }
router.post(
  "/auth/signup",
  limiter,
  wrap(async (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: firstIssue(parsed.error) });
    const { firstName, lastName, email, phone, password } = parsed.data;

    if (await User.exists({ email }))
      return res.status(409).json({ error: EMAIL_TAKEN });

    try {
      const user = await User.create({
        firstName,
        lastName,
        email,
        phone,
        passwordHash: await bcrypt.hash(password, 12),
        role: isAdminEmail(email) ? "admin" : "user",
        courses: [],
        likes: [],
        cart: [],
      });
      await finishLogin(user, res, 201);
    } catch (err) {
      if (err?.code === 11000)
        return res.status(409).json({ error: EMAIL_TAKEN });
      throw err;
    }
  }),
);

// POST /api/auth/login  { email, password }
router.post(
  "/auth/login",
  limiter,
  wrap(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: firstIssue(parsed.error) });
    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+passwordHash");
    const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
    if (!user || !user.passwordHash || !ok) {
      return res.status(401).json({ error: "Wrong email or password." });
    }
    await finishLogin(user, res);
  }),
);

// POST /api/auth/google  { accessToken }
// The server asks Google who the token belongs to, so the client can't just claim an email.
router.post(
  "/auth/google",
  limiter,
  wrap(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId)
      return res.status(501).json({ error: "Google sign-in isn't set up." });
    const parsed = googleSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "Missing Google token." });
    const { accessToken } = parsed.data;

    // 1) Was this token issued to *our* app?
    const r = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
    );
    if (!r.ok)
      return res
        .status(401)
        .json({ error: "Google sign-in failed. Please try again." });
    const tok = await r.json();
    if (tok.aud !== clientId && tok.azp !== clientId) {
      return res
        .status(401)
        .json({ error: "Couldn't verify your Google account." });
    }

    // 2) Profile (email + first/last name)
    const p = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!p.ok)
      return res
        .status(401)
        .json({ error: "Couldn't read your Google account." });
    const info = await p.json();
    if (
      !info.sub ||
      info.sub !== tok.sub ||
      !info.email ||
      info.email_verified !== true
    ) {
      return res
        .status(401)
        .json({ error: "Your Google email isn't verified." });
    }
    const googleEmail = info.email.toLowerCase();

    let user = await User.findOne({ googleId: info.sub });
    if (!user) {
      user = await User.findOne({ email: googleEmail });
      if (user) {
        user.googleId = info.sub; // link Google to an existing email/password account
      } else {
        user = new User({
          email: googleEmail,
          googleId: info.sub,
          firstName: info.given_name ?? "",
          lastName: info.family_name ?? "",
          role: isAdminEmail(googleEmail) ? "admin" : "user",
        });
      }
    }
    if (!user.firstName && info.given_name) user.firstName = info.given_name;
    if (!user.lastName && info.family_name) user.lastName = info.family_name;
    await finishLogin(user, res);
  }),
);

// GET /api/auth/me  -> the logged-in user (the client calls this on page load)
router.get("/auth/me", requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) });
});

/* ---------- Admin ---------- */

// GET /api/admin/users  -> for the Users page
router.get(
  "/admin/users",
  requireAuth,
  requireAdmin,
  wrap(async (_req, res) => {
    const users = await User.find().sort({ createdAt: -1 }).limit(500);
    res.json({ users: users.map(toPublicUser) });
  }),
);

// GET /api/admin/course-stats  -> for the Statistics page
// One row per course that has been bought, liked or put in a cart:
// { courses: [{ key, purchases, revenue, likes, inCarts, lastPurchasedAt, monthly }] }
router.get(
  "/admin/course-stats",
  requireAuth,
  requireAdmin,
  wrap(async (_req, res) => {
    // First day of the month, 5 months ago (UTC): the chart shows 6 months
    const now = new Date();
    const since = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1),
    );

    const [bought, monthly, liked, inCart] = await Promise.all([
      User.aggregate([
        { $unwind: "$courses" },
        {
          $group: {
            _id: "$courses.key",
            purchases: { $sum: 1 },
            revenue: { $sum: "$courses.price" },
            lastPurchasedAt: { $max: "$courses.purchasedAt" },
          },
        },
      ]),
      User.aggregate([
        { $unwind: "$courses" },
        { $match: { "courses.purchasedAt": { $gte: since } } },
        {
          $group: {
            _id: {
              key: "$courses.key",
              month: {
                $dateToString: {
                  format: "%Y-%m",
                  date: "$courses.purchasedAt",
                },
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      User.aggregate([
        { $unwind: "$likes" },
        { $group: { _id: "$likes", count: { $sum: 1 } } },
      ]),
      User.aggregate([
        { $unwind: "$cart" },
        { $group: { _id: "$cart.key", count: { $sum: 1 } } },
      ]),
    ]);

    const rows = new Map();
    const row = (key) => {
      if (!rows.has(key)) {
        rows.set(key, {
          key,
          purchases: 0,
          revenue: 0,
          likes: 0,
          inCarts: 0,
          lastPurchasedAt: null,
          monthly: {},
        });
      }
      return rows.get(key);
    };
    for (const { _id, purchases, revenue, lastPurchasedAt } of bought) {
      Object.assign(row(_id), { purchases, revenue, lastPurchasedAt });
    }
    for (const m of monthly) row(m._id.key).monthly[m._id.month] = m.count;
    for (const l of liked) row(l._id).likes = l.count;
    for (const c of inCart) row(c._id).inCarts = c.count;

    res.json({ courses: [...rows.values()] });
  }),
);

// PATCH /api/admin/users/:id  { role: "admin" | "user" }
router.patch(
  "/admin/users/:id",
  requireAuth,
  requireAdmin,
  wrap(async (req, res) => {
    const parsed = z.object({ role: z.enum(ROLES) }).safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "Role must be admin or user." });
    if (
      req.params.id === req.user._id.toString() &&
      parsed.data.role !== "admin"
    ) {
      return res
        .status(400)
        .json({ error: "You can't remove your own admin role." });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: parsed.data.role },
      { new: true },
    ).catch(() => null);
    if (!user) return res.status(404).json({ error: "User not found." });
    res.json({ user: toPublicUser(user) });
  }),
);

// Errors from the routes above end up here instead of crashing the server
router.use((err, _req, res, _next) => {
  console.error("Auth error:", err);
  res
    .status(500)
    .json({ error: "Something went wrong on our side. Please try again." });
});

export default router;
