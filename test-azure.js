import { AzureOpenAI } from "openai";

for (const k of [
  "AZURE_OPENAI_ENDPOINT",
  "AZURE_OPENAI_API_KEY",
  "AZURE_OPENAI_DEPLOYMENT",
]) {
  if (!process.env[k]) {
    console.error(`Missing ${k} in .env`);
    process.exit(1);
  }
}

const client = new AzureOpenAI({
  endpoint: process.env.AZURE_OPENAI_ENDPOINT,
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  apiVersion: "2024-10-21",
  deployment: process.env.AZURE_OPENAI_DEPLOYMENT,
});

try {
  const r = await client.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT,
    messages: [{ role: "user", content: "How much is 15 * 15?" }],
    max_tokens: 100,
  });
  console.log("Answer:", r.choices[0].message.content);
} catch (err) {
  console.error("Azure call failed:", err.status, err.message);
}
