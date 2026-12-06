import "dotenv/config";

const required = [
  "WORKFLOW_ID",
  "WORKFLOW_SECRET",
  "PUBLIC_URL",
  "CALLBACK_TOKEN",
  "NESSA_LIST_WORKFLOW_ID",
  "NESSA_LIST_SECRET",
  "PLAY_BASE_URL",
  "AZURE_OPENAI_ENDPOINT",
  "AZURE_OPENAI_API_KEY",
  "AZURE_OPENAI_DEPLOYMENT",
];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing in .env: ${missing.join(", ")}`);
  process.exit(1);
}

export const config = {
  port: 3000,
  corsOrigin: "http://localhost:5173",
  ...process.env,
};
