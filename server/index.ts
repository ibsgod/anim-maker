import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { OpenAIProvider } from "./providers/openai";
import { GeminiProvider } from "./providers/gemini";
import { HuggingFaceProvider } from "./providers/huggingface";
import type { AIProvider, GenerateRequest } from "./providers/types";

// Re-read .env from disk (override existing vars) so editing keys takes effect
// without restarting the server. Called on each provider resolution.
function loadEnv() {
  dotenv.config({ override: true });
}
loadEnv();

const PORT = Number(process.env.PORT) || 8787;
const app = express();

app.use(cors());
// Frames are PNG data URLs; allow large bodies.
app.use(express.json({ limit: "50mb" }));

type ProviderName = "huggingface" | "gemini" | "openai";

/**
 * Decide which provider to use. Set AI_PROVIDER=huggingface|gemini|openai to
 * force one, otherwise auto-detect from whichever API key is present.
 */
function resolveProviderName(): ProviderName | null {
  loadEnv();
  const forced = (process.env.AI_PROVIDER || "").toLowerCase();
  if (forced === "huggingface" || forced === "gemini" || forced === "openai") {
    return forced;
  }
  if (process.env.HF_TOKEN) return "huggingface";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.OPENAI_API_KEY) return "openai";
  return null;
}

let cached: { sig: string; provider: AIProvider } | null = null;
function getProvider(): AIProvider {
  const name = resolveProviderName();
  let provider: AIProvider;
  let sig: string;

  if (name === "huggingface") {
    const token = process.env.HF_TOKEN;
    if (!token) throw new Error("HF_TOKEN is not set.");
    const model =
      process.env.HF_IMAGE_MODEL || "black-forest-labs/FLUX.1-Kontext-dev";
    const hfProvider = process.env.HF_PROVIDER || "auto";
    sig = `hf:${token}:${model}:${hfProvider}`;
    if (cached?.sig === sig) return cached.provider;
    provider = new HuggingFaceProvider(token, model, hfProvider);
  } else if (name === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");
    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
    sig = `gemini:${apiKey}:${model}`;
    if (cached?.sig === sig) return cached.provider;
    provider = new GeminiProvider(apiKey, model);
  } else if (name === "openai") {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");
    const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";
    sig = `openai:${apiKey}:${model}`;
    if (cached?.sig === sig) return cached.provider;
    provider = new OpenAIProvider(apiKey, model);
  } else {
    throw new Error(
      "No API key set. Add HF_TOKEN (or GEMINI_API_KEY / OPENAI_API_KEY) to .env.",
    );
  }

  cached = { sig, provider };
  return provider;
}

app.get("/api/health", (_req, res) => {
  const name = resolveProviderName();
  res.json({ ok: true, hasKey: Boolean(name), provider: name });
});

app.post("/api/generate", async (req, res) => {
  const body = req.body as GenerateRequest;
  if (!body || !body.mode || !Array.isArray(body.references)) {
    return res.status(400).json({ error: "Invalid request payload." });
  }
  try {
    const result = await getProvider().generate({
      mode: body.mode,
      prompt: body.prompt ?? "",
      references: body.references,
      mask: body.mask,
      size: body.size,
    });
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    console.error("[/api/generate]", message);
    res.status(500).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`AI Animation Studio server listening on http://localhost:${PORT}`);
  const name = resolveProviderName();
  if (name) {
    console.log(`AI provider: ${name}`);
  } else {
    console.warn(
      "Warning: no API key set. Add HF_TOKEN (or GEMINI_API_KEY / OPENAI_API_KEY) to .env to enable AI generation.",
    );
  }
});
