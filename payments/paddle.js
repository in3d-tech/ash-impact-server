import { Environment, Paddle } from "@paddle/paddle-node-sdk";

/*
 * The Paddle client. Refuses to start with missing or mismatched settings,
 * so the app never runs against the wrong Paddle account by accident.
 */

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name} in .env (see .env.example)`);
  return value;
}

export const PADDLE_ENV = required("PADDLE_ENV");
if (PADDLE_ENV !== "sandbox" && PADDLE_ENV !== "production") {
  throw new Error('PADDLE_ENV must be "sandbox" or "production"');
}

const apiKey = required("PADDLE_API_KEY");
if (apiKey.includes("_sdbx") !== (PADDLE_ENV === "sandbox")) {
  throw new Error(`PADDLE_API_KEY doesn't belong to PADDLE_ENV=${PADDLE_ENV}`);
}

/** Signing secret of the notification destination. Not the API key. */
export const PADDLE_WEBHOOK_SECRET = required("PADDLE_WEBHOOK_SECRET");

export const paddle = new Paddle(apiKey, {
  environment:
    PADDLE_ENV === "sandbox" ? Environment.sandbox : Environment.production,
});
