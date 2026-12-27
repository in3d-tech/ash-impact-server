import { Router } from "express";
import { z } from "zod";
import { User, shopOf } from "./User.js";
import { requireAuth, wrap } from "./middleware.js";
import { CoursePrice } from "../payments/models.js";
import { PADDLE_ENV, paddle } from "../payments/paddle.js";

/*
 * The logged-in user's likes, cart and purchased courses.
 * Every /me route except checkout answers with the full, current state:
 * { shop: { likes, cart, courses } }.
 */

const router = Router();
router.use("/me", requireAuth);

const MAX_LIKES = 1000;
const MAX_CART = 100;

const key = z.string().trim().min(1).max(500);
const cartItem = z.object({
  key,
  title: z.string().max(300).default(""),
  thumbnail: z.string().max(2000).optional(),
  folderName: z.string().max(200).optional(),
  folderColor: z.string().max(50).optional(),
});

const bad = (res) => res.status(400).json({ error: "Invalid request." });

async function reply(res, userId, extra = {}) {
  const user = await User.findById(userId);
  res.json({ ...extra, shop: shopOf(user) });
}

// GET /api/shop/prices -> every course that is for sale, with its Paddle price id
router.get(
  "/shop/prices",
  requireAuth,
  wrap(async (_req, res) => {
    const prices = await CoursePrice.find({ env: PADDLE_ENV });
    res.json({
      prices: prices.map((p) => ({ key: p.key, priceId: p.priceId, amount: p.amount })),
    });
  }),
);

// GET /api/me/shop
router.get(
  "/me/shop",
  wrap(async (req, res) => res.json({ shop: shopOf(req.user) })),
);

// POST /api/me/likes  { key, liked: true | false }
router.post(
  "/me/likes",
  wrap(async (req, res) => {
    const p = z.object({ key, liked: z.boolean() }).safeParse(req.body);
    if (!p.success) return bad(res);
    const { key: k, liked } = p.data;

    if (liked) {
      await User.updateOne(
        { _id: req.user._id, [`likes.${MAX_LIKES - 1}`]: { $exists: false } },
        { $addToSet: { likes: k } },
      );
    } else {
      await User.updateOne({ _id: req.user._id }, { $pull: { likes: k } });
    }
    await reply(res, req.user._id);
  }),
);

// POST /api/me/cart/add  { item: { key, title, thumbnail?, folderName?, folderColor? } }
router.post(
  "/me/cart/add",
  wrap(async (req, res) => {
    const p = z.object({ item: cartItem }).safeParse(req.body);
    if (!p.success) return bad(res);
    const item = p.data.item;

    // The price always comes from our own database, never from the browser
    const forSale = await CoursePrice.findOne({ env: PADDLE_ENV, key: item.key });
    if (!forSale) return res.status(409).json({ error: "This course isn't for sale yet." });

    // Only adds if it isn't already in the cart, isn't already owned, and the cart isn't full
    await User.updateOne(
      {
        _id: req.user._id,
        "cart.key": { $ne: item.key },
        "courses.key": { $ne: item.key },
        [`cart.${MAX_CART - 1}`]: { $exists: false },
      },
      { $push: { cart: { ...item, price: forSale.amount / 100, addedAt: new Date() } } },
    );
    await reply(res, req.user._id);
  }),
);

// POST /api/me/cart/remove  { key }
router.post(
  "/me/cart/remove",
  wrap(async (req, res) => {
    const p = z.object({ key }).safeParse(req.body);
    if (!p.success) return bad(res);
    await User.updateOne({ _id: req.user._id }, { $pull: { cart: { key: p.data.key } } });
    await reply(res, req.user._id);
  }),
);

// POST /api/me/checkout -> { transactionId, keys }
// Creates a Paddle transaction for the cart, which the browser opens in Paddle's checkout.
// It gives no access: payments/webhook.js does that once Paddle says it's paid.
router.post(
  "/me/checkout",
  wrap(async (req, res) => {
    const owned = new Set(req.user.courses.map((c) => c.key));
    const items = req.user.cart.filter((i) => !owned.has(i.key));
    if (!items.length) return res.status(400).json({ error: "Your cart is empty." });

    const keys = items.map((i) => i.key);
    const prices = await CoursePrice.find({ env: PADDLE_ENV, key: { $in: keys } });
    const priced = new Set(prices.map((p) => p.key));
    const missing = items.find((i) => !priced.has(i.key));
    if (missing) {
      return res.status(409).json({
        error: `“${missing.title}” isn't for sale right now. Remove it to continue.`,
      });
    }

    try {
      const txn = await paddle.transactions.create({
        items: prices.map((p) => ({ priceId: p.priceId, quantity: 1 })),
        customData: { userId: req.user._id.toString() },
      });
      res.json({ transactionId: txn.id, keys });
    } catch (err) {
      console.error("Paddle transaction failed:", err.code ?? "", err.detail ?? err.message);
      res.status(502).json({ error: "Couldn't open the checkout. Please try again." });
    }
  }),
);

router.use((err, _req, res, _next) => {
  console.error("Shop error:", err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

export default router;
