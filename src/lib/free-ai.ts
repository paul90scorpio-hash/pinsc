import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { LanguageModel } from "ai";

export type FreeAiProvider = "groq" | "gemini";

export type FreeAiStatus = {
  ready: boolean;
  provider: FreeAiProvider | null;
  /** Human-readable setup hint when not ready. */
  hint: string;
};

/**
 * Free-tier chat models (no paid plan required for light civic use).
 * Prefer Groq, then Google AI Studio Gemini.
 */
export function freeAiStatus(): FreeAiStatus {
  if (process.env.GROQ_API_KEY?.trim()) {
    return {
      ready: true,
      provider: "groq",
      hint: "Using Groq free tier",
    };
  }
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) {
    return {
      ready: true,
      provider: "gemini",
      hint: "Using Google Gemini free tier",
    };
  }
  return {
    ready: false,
    provider: null,
    hint: "Add GROQ_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY to .env.local for live AI (tips still work).",
  };
}

export function getFreeAiModel(): LanguageModel | null {
  const status = freeAiStatus();
  if (!status.ready || !status.provider) return null;

  if (status.provider === "groq") {
    const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
    return groq("llama-3.1-8b-instant");
  }

  const google = createGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  });
  return google("gemini-2.0-flash");
}
