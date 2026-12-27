import { CoursePrice } from "./models.js";
import { PADDLE_ENV, paddle } from "./paddle.js";

/*
 * SANDBOX ONLY: gives every library video a Paddle product and price, using the
 * same mock price the shop shows. Live prices must be set on purpose, so this
 * does nothing in production.
 */

const PRICES = [29, 39, 49, 59, 69, 79];

// Same calculation as mockStatsFor() in the client's courseData.ts
export function mockPriceFor(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const seed = ((h >>> 0) + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const random = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return PRICES[Math.floor(random * PRICES.length)];
}

let running = false;

export async function syncSandboxCatalog(videos) {
  if (PADDLE_ENV !== "sandbox" || running) return;
  running = true;
  try {
    const existing = await CoursePrice.find({ env: PADDLE_ENV });
    const done = new Set(existing.map((p) => p.key));
    let created = 0;

    for (const v of videos) {
      if (!v.id || done.has(v.id)) continue;
      const title = (v.title || "(untitled)").slice(0, 200);
      const amount = mockPriceFor(v.id) * 100;

      const product = await paddle.products.create({
        name: title,
        taxCategory: "standard",
        customData: { courseKey: v.id },
      });
      const price = await paddle.prices.create({
        productId: product.id,
        description: "One-time course purchase",
        unitPrice: { amount: String(amount), currencyCode: "USD" },
        quantity: { minimum: 1, maximum: 1 },
        customData: { courseKey: v.id },
      });
      await CoursePrice.create({
        env: PADDLE_ENV,
        key: v.id,
        title,
        productId: product.id,
        priceId: price.id,
        amount,
      });
      done.add(v.id);
      created++;
    }
    if (created) console.log(`Paddle sandbox: added ${created} course prices`);
  } catch (err) {
    // Stops here; the next library refresh carries on where this left off
    console.error("Paddle catalog sync failed:", err.code ?? "", err.detail ?? err.message);
  } finally {
    running = false;
  }
}
