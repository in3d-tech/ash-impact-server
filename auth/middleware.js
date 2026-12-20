import jwt from "jsonwebtoken";
import { User } from "./User.js";

const TOKEN_TTL = "7d";

export function signToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL });
}

// Express 4 doesn't catch errors from async handlers; this forwards them to the error handler.
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Reads "Authorization: Bearer <token>", loads the user into req.user, or answers 401.
 * The role is read from the DB on every request, so a role change applies immediately.
 */
export const requireAuth = wrap(async (req, res, next) => {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not signed in." });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Your session expired. Please log in again." });
  }

  const user = await User.findById(payload.sub);
  if (!user) return res.status(401).json({ error: "Not signed in." });
  req.user = user;
  next();
});

/** Use after requireAuth. */
export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Admins only." });
  next();
}
