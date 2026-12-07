export type AIProvider = "local" | "groq" | "gemini";

export interface AIConfig {
  provider: AIProvider;
  groqApiKey: string;
  groqModel: string;
  geminiApiKey: string;
  geminiModel: string;
}

function env(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  return typeof value === "string" ? value.trim() : "";
}

const providerRaw = env("AI_PROVIDER").toLowerCase();
const provider: AIProvider =
  providerRaw === "groq" || providerRaw === "gemini" ? providerRaw : "local";

/** Gemini model IDs are passed in the URL path and must not include the `models/` prefix. */
export function normalizeGeminiModel(model: string): string {
  return model.trim().replace(/^models\//i, "");
}

export const aiConfig: AIConfig = {
  provider,
  groqApiKey: env("GROQ_API_KEY"),
  groqModel: env("GROQ_MODEL") || "qwen/qwen3.8-27b",
  geminiApiKey: env("GEMINI_API_KEY"),
  // gemini-2.0-flash was retired by Google. Keep a currently-supported default so
  // an unset/old GEMINI_MODEL still works; GEMINI_MODEL still overrides this.
  geminiModel: normalizeGeminiModel(env("GEMINI_MODEL") || "gemini-3.5-flash-lite"),
};

export function isAIProviderConfigured(config: AIConfig = aiConfig): boolean {
  if (config.provider === "groq") return config.groqApiKey.length > 0;
  if (config.provider === "gemini") return config.geminiApiKey.length > 0;
  return true; // local assistant needs no API key
}
