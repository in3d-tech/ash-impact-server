import { EventName } from "@paddle/paddle-node-sdk";
import { User } from "../auth/User.js";
import { CoursePrice, Payment } from "./models.js";
import { PADDLE_ENV, PADDLE_WEBHOOK_SECRET, paddle } from "./paddle.js";

/*
 * POST /webhooks/paddle: the ONLY place that gives a user a course they paid for.
 * Mount it with express.raw(), before express.json(): the signature covers the raw body.
 * Any answer other than 2xx makes Paddle send the event again.
 */
export async function paddleWebhook(req, res) {
  let event;
  try {
    event = await paddle.webhooks.unmarshal(
      req.body.toString("utf8"),
      PADDLE_WEBHOOK_SECRET,
      req.get("paddle-signature") ?? "",
    );
  } catch (err) {
    console.warn("Paddle webhook rejected:", err.message);
    return res.sendStatus(400);
  }

  try {
    if (event.eventType === EventName.TransactionCompleted) {
      await fulfil(event.data);
    }
    res.sendStatus(200); // other event types are fine to ignore
  } catch (err) {
    console.error(`Paddle webhook ${event.eventId} failed:`, err);
    res.sendStatus(500);
  }
}

/** Safe to run more than once for the same transaction. */
async function fulfil(txn) {
  const userId = txn.customData?.userId;
  if (!userId) {
    // Not from our checkout, e.g. a simulated event or one made in the dashboard
    return console.warn("Paddle transaction without a userId, ignored:", txn.id);
  }

  const priceIds = txn.items.map((i) => i.price?.id);
  const courses = await CoursePrice.find({ priceId: { $in: priceIds } });
  if (courses.length !== new Set(priceIds).size) {
    throw new Error(`${txn.id} contains a price we don't know: ${priceIds.join(", ")}`);
  }
  const user = await User.findById(userId);
  if (!user) throw new Error(`${txn.id} was paid by an unknown user: ${userId}`);

  for (const c of courses) {
    const inCart = user.cart.find((i) => i.key === c.key);
    await User.updateOne(
      { _id: user._id, "courses.key": { $ne: c.key } }, // never adds it twice
      {
        $push: {
          courses: {
            key: c.key,
            title: inCart?.title || c.title,
            price: c.amount / 100, // base USD price; the amount really paid is in Payment
            thumbnail: inCart?.thumbnail,
            folderName: inCart?.folderName,
            folderColor: inCart?.folderColor,
            purchasedAt: new Date(txn.billedAt ?? Date.now()),
          },
        },
      },
    );
  }
  const courseKeys = courses.map((c) => c.key);
  await User.updateOne(
    { _id: user._id },
    { $pull: { cart: { key: { $in: courseKeys } } } },
  );

  await Payment.updateOne(
    { transactionId: txn.id },
    {
      $set: {
        env: PADDLE_ENV,
        customerId: txn.customerId,
        user: user._id,
        courseKeys,
        total: txn.details?.totals?.grandTotal,
        currency: txn.currencyCode,
        completedAt: new Date(txn.billedAt ?? Date.now()),
      },
    },
    { upsert: true },
  );
  console.log(`Paddle ${txn.id}: gave ${user.email} ${courseKeys.length} course(s)`);
}
