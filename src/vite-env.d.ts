/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_API_BASE_local_public?: string;
  readonly VITE_API_PRODUCTION?: string;

  // AI assistant (non-VITE names also exposed via vite define)
  readonly AI_PROVIDER?: "local" | "groq" | "gemini";
  readonly GROQ_API_KEY?: string;
  readonly GROQ_MODEL?: string;
  readonly GEMINI_API_KEY?: string;
  readonly GEMINI_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
