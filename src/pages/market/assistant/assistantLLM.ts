import { aiConfig, normalizeGeminiModel, type AIConfig } from "./aiConfig";
import type { AssistantAppContext } from "./assistantContext";

export type AssistantTool =
  | { type: "none" }
  | { type: "market_search"; query: string }
  | { type: "market_latest"; query?: string }
  | { type: "market_shop"; shop: string }
  | { type: "service_search"; query?: string }
  | { type: "add_last_to_cart" }
  | { type: "add_last_to_inventory" }
  | { type: "inventory_low_stock" }
  | { type: "navigate"; path: string };

export interface AssistantPlan {
  reply: string;
  tool: AssistantTool;
  suggestions?: string[];
}

export interface AssistantToolResult {
  /** Deterministic result text, used if the model's follow-up summary fails. */
  summary: string;
  /** Compact, JSON-safe data about what was actually done/found. */
  data?: unknown;
}

export interface AssistantToolExecution extends AssistantToolResult {
  displayReply?: string;
  suggestions?: string[];
}

type ChatMessage = { role: "user" | "assistant"; text: string };

type ModelMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function systemPrompt(appContext: AssistantAppContext, canAddInventory: boolean) {
  return `You are MerchantCore Assistant, a full in-app AI assistant for a business and marketplace app.

You are NOT only a market search box. You can:
- answer general questions and explain how to use the app
- summarise and explain dashboard/business data
- answer inventory, low-stock, cart, market and alert questions
- search the market, show latest products, list products from a shop, and find services
- add previously found market products to the cart or to the organisation inventory
- navigate the user to a page

You receive live app data below. Use it to answer directly. Never invent numbers or claim to have done something unless the app data shows it.

Execution rules:
- For greetings, general questions, help, dashboard summaries, inventory summaries, cart summaries, and data questions, use tool type "none" and answer the question directly in "reply".
- Use "market_search" only when the user wants to find/search/browse products or asks for items matching a term.
- Use "market_latest" for newest/latest/new arrivals/recent products.
- Use "market_shop" when the user asks for products from a named shop/store.
- Use "service_search" for services.
- Use "inventory_low_stock" when the user asks what stock is low, what needs restocking, or wants low/out-of-stock inventory items.
- Use "add_last_to_cart" only when the user explicitly asks to add previously found products to the cart.
- Use "add_last_to_inventory" only when the user explicitly asks to add/import/save previously found products to inventory. This is only allowed when canAddInventory is true.
- Use "navigate" when the user asks to open/go to/show a page. Use only a path from the available routes list.
- If the request is ambiguous, use "none" and ask a short clarifying question.
- Do not use a market tool for dashboard, inventory, cart, business or general questions.

Reply style:
- "reply" must be the natural-language answer to show the user. It can be multi-line.
- Use plain text only. No markdown symbols such as **, #, or code fences.
- Keep it useful and concise. Include concrete numbers and names from the context when relevant.
- For actions, briefly say what you are about to do. The app will execute the action and then ask you for a final result summary.

Available routes:
${JSON.stringify(appContext.routes)}

Live app context:
${JSON.stringify(appContext)}

canAddInventory: ${canAddInventory}

Return ONLY valid JSON with this shape:
{
  "reply": "natural language answer or short action preface",
  "tool": { "type": "none" },
  "suggestions": ["optional short follow-up suggestions"]
}

Tool variants:
{ "type": "market_search", "query": "..." }
{ "type": "market_latest", "query": "optional filter" }
{ "type": "market_shop", "shop": "..." }
{ "type": "service_search", "query": "optional query" }
{ "type": "inventory_low_stock" }
{ "type": "add_last_to_cart" }
{ "type": "add_last_to_inventory" }
{ "type": "navigate", "path": "/home/..." }`;
}

function summaryPrompt(args: {
  input: string;
  plan: AssistantPlan;
  result: AssistantToolResult;
  appContext: AssistantAppContext;
}) {
  return `You are MerchantCore Assistant. An in-app action has just been executed for the user.

Write the final user-facing answer. Describe what was actually done or found using the execution result. Do not invent anything. Do not claim success if the result shows a failure or zero matches.

Rules:
- Plain text only, no markdown symbols.
- Be concise but useful. Include counts, names, and prices from the result.
- If something failed or needs a login/org workspace, explain that clearly.
- If products were found, mention the most relevant ones and the total count.
- If an action added items, state exactly how many were added/skipped/failed.
- Do not output JSON. Output only the final message.

User request: ${args.input}
Planned response: ${args.plan.reply}
Executed tool: ${JSON.stringify(args.plan.tool)}
Execution result: ${JSON.stringify(args.result)}
App context (for names/currency): ${JSON.stringify({
    user: args.appContext.user,
    cart: args.appContext.cart,
    inventory: args.appContext.inventory
      ? {
          count: args.appContext.inventory.count,
          lowStock: args.appContext.inventory.lowStock,
          outOfStock: args.appContext.inventory.outOfStock,
        }
      : undefined,
  })}`;
}

function extractTextFromGemini(data: unknown): string {
  const root = data as { candidates?: Array<{ content?: { parts?: Array<{ text?: unknown }> } }> };
  const parts = root?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.map((p) => (typeof p?.text === "string" ? p.text : "")).join("").trim();
}

function parseJsonObject(text: string): Record<string, unknown> {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown;
        return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    }
    return {};
  }
}

function normalizeTool(value: unknown): AssistantTool {
  const tool = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const rawType = String(tool.type || (typeof value === "string" ? value : "none")).toLowerCase();
  const query = typeof tool.query === "string" ? tool.query.trim() : "";
  const shop = typeof tool.shop === "string" ? tool.shop.trim() : "";
  const path = typeof tool.path === "string" ? tool.path.trim() : "";

  // Models sometimes return tool names as a plain string or use older aliases.
  const aliases: Record<string, string> = {
    search_products: "market_search",
    find_products: "market_search",
    latest_products: "market_latest",
    search_shop_products: "market_shop",
    get_shop_products: "market_shop",
    search_services: "service_search",
    add_to_cart: "add_last_to_cart",
    add_to_inventory: "add_last_to_inventory",
    low_stock: "inventory_low_stock",
    summarize_dashboard: "none",
    dashboard_summary: "none",
    inventory_summary: "none",
    cart_summary: "none",
    answer: "none",
  };
  const type = aliases[rawType] || rawType;

  switch (type) {
    case "market_search":
      return query ? { type, query } : { type: "none" };
    case "market_latest":
      return { type, query: query || undefined };
    case "market_shop":
      return shop ? { type, shop } : { type: "none" };
    case "service_search":
      return { type, query: query || undefined };
    case "inventory_low_stock":
      return { type };
    case "add_last_to_cart":
      return { type };
    case "add_last_to_inventory":
      return { type };
    case "navigate":
      return path ? { type, path } : { type: "none" };
    case "none":
    default:
      return { type: "none" };
  }
}

function parsePlan(text: string): AssistantPlan {
  const obj = parseJsonObject(text);
  const reply =
    typeof obj.reply === "string"
      ? obj.reply.trim()
      : typeof obj.message === "string"
        ? obj.message.trim()
        : "How can I help you?";
  const suggestions = Array.isArray(obj.suggestions)
    ? obj.suggestions.filter((s): s is string => typeof s === "string").slice(0, 4)
    : undefined;
  return {
    reply: reply || "How can I help you?",
    tool: normalizeTool(obj.tool ?? obj.action),
    suggestions,
  };
}

async function callGroqModel(
  model: string,
  messages: ModelMessage[],
  config: AIConfig,
  jsonMode: boolean,
): Promise<string> {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.groqApiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; code?: string };
    message?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  if (!res.ok) {
    const msg = data?.error?.message || data?.message || `Groq request failed (${res.status})`;
    const error = new Error(msg) as Error & { status?: number; model?: string; code?: string };
    error.status = res.status;
    error.model = model;
    error.code = data?.error?.code;
    throw error;
  }
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new Error("Groq returned an empty response.");
  return text;
}

async function callGroq(
  messages: ModelMessage[],
  config: AIConfig,
  jsonMode: boolean,
): Promise<string> {
  // Groq also retires models. Fall back to currently available models if the
  // configured one is missing/renamed.
  const candidates = Array.from(
    new Set([config.groqModel, "qwen/qwen3.8-27b", "openai/gpt-oss-120b"]),
  );
  let lastError: Error | null = null;
  for (const model of candidates) {
    try {
      return await callGroqModel(model, messages, config, jsonMode);
    } catch (e) {
      const err = e as Error & { status?: number; code?: string };
      lastError = err;
      const fallbackable =
        err.status === 404 ||
        err.code === "model_not_found" ||
        /model.*(not found|does not exist)|decommissioned|not available/i.test(err.message);
      if (!fallbackable) throw err;
    }
  }
  throw lastError || new Error("Groq request failed.");
}

async function callGeminiModel(
  model: string,
  messages: ModelMessage[],
  config: AIConfig,
  jsonMode: boolean,
): Promise<string> {
  const system = messages.find((m) => m.role === "system")?.content || "";
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      normalizeGeminiModel(model),
    )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: {
          temperature: 0.2,
          ...(jsonMode ? { responseMimeType: "application/json" } : {}),
        },
      }),
    },
  );
  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; status?: string };
    message?: string;
  };
  if (!res.ok) {
    const msg = data?.error?.message || data?.message || `Gemini request failed (${res.status})`;
    const error = new Error(msg) as Error & { status?: number; model?: string };
    error.status = res.status;
    error.model = model;
    throw error;
  }
  const text = extractTextFromGemini(data);
  if (!text) throw new Error("Gemini returned an empty response.");
  return text;
}

async function callGemini(
  messages: ModelMessage[],
  config: AIConfig,
  jsonMode: boolean,
): Promise<string> {
  // Google retires Gemini model IDs over time. If the configured model has been
  // retired (404) or is temporarily overloaded (503), retry with a current
  // low-latency model instead of surfacing a dead endpoint to the user.
  const configured = normalizeGeminiModel(config.geminiModel);
  const candidates = Array.from(
    new Set([configured, "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3.1-flash-lite"]),
  );

  let lastError: Error | null = null;
  for (const model of candidates) {
    try {
      return await callGeminiModel(model, messages, config, jsonMode);
    } catch (e) {
      const err = e as Error & { status?: number; model?: string };
      lastError = err;
      const fallbackable =
        err.status === 404 ||
        err.status === 503 ||
        /no longer available|not found|high demand|unavailable/i.test(err.message);
      if (!fallbackable) throw err;
    }
  }
  throw lastError || new Error("Gemini request failed.");
}

async function callModel(
  messages: ModelMessage[],
  config: AIConfig,
  jsonMode: boolean,
): Promise<{ text: string; model: string }> {
  if (config.provider === "gemini") {
    const text = await callGemini(messages, config, jsonMode);
    return { text, model: normalizeGeminiModel(config.geminiModel) };
  }
  const text = await callGroq(messages, config, jsonMode);
  return { text, model: config.groqModel };
}

export async function interpretAssistantCommand(args: {
  input: string;
  history: ChatMessage[];
  appContext: AssistantAppContext;
  canAddInventory: boolean;
}): Promise<{ plan: AssistantPlan; provider: string; model: string }> {
  const config = aiConfig;
  const messages: ModelMessage[] = [
    { role: "system", content: systemPrompt(args.appContext, args.canAddInventory) },
    ...args.history.slice(-10).map((m) => ({ role: m.role, content: m.text })),
    { role: "user", content: args.input },
  ];

  const { text, model } = await callModel(messages, config, true);
  return { plan: parsePlan(text), provider: config.provider, model };
}

export async function summarizeAssistantToolResult(args: {
  input: string;
  plan: AssistantPlan;
  result: AssistantToolResult;
  appContext: AssistantAppContext;
}): Promise<{ text: string; provider: string; model: string }> {
  const config = aiConfig;
  const messages: ModelMessage[] = [
    { role: "system", content: summaryPrompt(args) },
    {
      role: "user",
      content: `Give the final answer for this request: ${args.input}`,
    },
  ];
  const { text, model } = await callModel(messages, config, false);
  return { text: text.trim(), provider: config.provider, model };
}
