import { Router } from "express";
import { z } from "zod";
import { User, shopOf } from "./User.js";
import { requireAuth, wrap } from "./middleware.js";

/*
 * The logged-in user's likes, cart and purchased courses.
 * Every route answers with the full, current state: { shop: { likes, cart, courses } }.
 */

const router = Router();
router.use("/me", requireAuth);

const MAX_LIKES = 1000;
const MAX_CART = 100;

const key = z.string().trim().min(1).max(500);
const cartItem = z.object({
  key,
  title: z.string().max(300).default(""),
  price: z.number().min(0).max(100000),
  thumbnail: z.string().max(2000).optional(),
  folderName: z.string().max(200).optional(),
  folderColor: z.string().max(50).optional(),
});

const bad = (res) => res.status(400).json({ error: "Invalid request." });

async function reply(res, userId, extra = {}) {
  const user = await User.findById(userId);
  res.json({ ...extra, shop: shopOf(user) });
}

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

// POST /api/me/cart/add  { item: { key, title, price, thumbnail?, folderName?, folderColor? } }
router.post(
  "/me/cart/add",
  wrap(async (req, res) => {
    const p = z.object({ item: cartItem }).safeParse(req.body);
    if (!p.success) return bad(res);
    const item = p.data.item;

    // Only adds if it isn't already in the cart, isn't already owned, and the cart isn't full
    await User.updateOne(
      {
        _id: req.user._id,
        "cart.key": { $ne: item.key },
        "courses.key": { $ne: item.key },
        [`cart.${MAX_CART - 1}`]: { $exists: false },
      },
      { $push: { cart: { ...item, addedAt: new Date() } } },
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

// POST /api/me/checkout  -> moves everything in the cart into purchased courses
// SAMPLE ONLY: no payment is taken, and prices come from the client.
// When you add real payments (e.g. Stripe), move courses into `courses`
// from the payment provider's webhook instead, using prices from your server.
router.post(
  "/me/checkout",
  wrap(async (req, res) => {
    const user = await User.findById(req.user._id);
    const owned = new Set(user.courses.map((c) => c.key));
    const bought = user.cart.filter((i) => !owned.has(i.key));
    if (!bought.length) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    const now = new Date();
    for (const i of bought) {
      user.courses.push({
        key: i.key,
        title: i.title,
        price: i.price,
        thumbnail: i.thumbnail,
        folderName: i.folderName,
        folderColor: i.folderColor,
        purchasedAt: now,
      });
    }
    user.cart = [];
    await user.save();

    const shop = shopOf(user);
    res.json({ purchased: shop.courses.filter((c) => bought.some((b) => b.key === c.key)), shop });
  }),
);

router.use((err, _req, res, _next) => {
  console.error("Shop error:", err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

export default router;
