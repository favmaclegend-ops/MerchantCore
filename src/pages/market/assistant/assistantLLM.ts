import { api } from "@/lib/api";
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
  | { type: "inventory_create"; item: { name: string; sku?: string; price?: number; stock?: number; category?: string; image?: string } }
  | { type: "inventory_update"; match: { id?: string; sku?: string; name?: string }; patch: { name?: string; sku?: string; price?: number; stock?: number; category?: string; image?: string } }
  | { type: "inventory_delete"; match: { id?: string; sku?: string; name?: string } }
  | { type: "market_publish"; match: { id?: string; sku?: string; name?: string } }
  | { type: "market_remove"; match: { marketProductId?: string; name?: string } }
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

export type ChatMessage = { role: "user" | "assistant"; text: string };

function asString(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function cleanMatch(v: unknown): { id?: string; sku?: string; name?: string; marketProductId?: string } {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const out: { id?: string; sku?: string; name?: string; marketProductId?: string } = {};
  for (const k of ["id", "sku", "name", "marketProductId"] as const) {
    const s = asString(o[k]);
    if (s) out[k] = s;
  }
  return out;
}

function cleanItem(v: unknown): { name: string; sku?: string; price?: number; stock?: number; category?: string; image?: string } | null {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const name = asString(o.name);
  if (!name) return null;
  const item: { name: string; sku?: string; price?: number; stock?: number; category?: string; image?: string } = { name };
  const sku = asString(o.sku); if (sku) item.sku = sku;
  const category = asString(o.category); if (category) item.category = category;
  const image = asString(o.image); if (image) item.image = image;
  if (o.price !== undefined && o.price !== null && o.price !== "") {
    const n = Number(o.price); if (Number.isFinite(n)) item.price = Math.max(0, n);
  }
  if (o.stock !== undefined && o.stock !== null && o.stock !== "") {
    const n = Number(o.stock); if (Number.isFinite(n)) item.stock = Math.max(0, Math.floor(n));
  }
  return item;
}

function normalizeTool(value: unknown): AssistantTool {
  const tool = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const rawType = String(tool.type || (typeof value === "string" ? value : "none")).toLowerCase();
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
    create_inventory_item: "inventory_create",
    update_inventory_item: "inventory_update",
    delete_inventory_item: "inventory_delete",
    publish_to_market: "market_publish",
    add_to_market: "market_publish",
    remove_from_market: "market_remove",
    delete_from_market: "market_remove",
    summarize_dashboard: "none",
    dashboard_summary: "none",
    inventory_summary: "none",
    cart_summary: "none",
    answer: "none",
  };
  const type = aliases[rawType] || rawType;
  const query = asString(tool.query);
  const shop = asString(tool.shop);
  const path = asString(tool.path);

  switch (type) {
    case "market_search": return query ? { type, query } : { type: "none" };
    case "market_latest": return { type, query: query || undefined };
    case "market_shop": return shop ? { type, shop } : { type: "none" };
    case "service_search": return { type, query: query || undefined };
    case "inventory_low_stock":
    case "add_last_to_cart":
    case "add_last_to_inventory":
    case "none":
      return { type } as AssistantTool;
    case "navigate": return path ? { type, path } : { type: "none" };
    case "inventory_create": {
      const item = cleanItem(tool.item || tool);
      return item ? { type, item } : { type: "none" };
    }
    case "inventory_update": {
      const match = cleanMatch(tool.match);
      const pRaw = tool.patch && typeof tool.patch === "object" ? (tool.patch as Record<string, unknown>) : {};
      const patchOut: { name?: string; sku?: string; price?: number; stock?: number; category?: string; image?: string } = {};
      const n = asString(pRaw.name); if (n) patchOut.name = n;
      const sku = asString(pRaw.sku); if (sku) patchOut.sku = sku;
      const cat = asString(pRaw.category); if (cat) patchOut.category = cat;
      const img = asString(pRaw.image); if (img) patchOut.image = img;
      if (pRaw.price !== undefined && pRaw.price !== "") { const num = Number(pRaw.price); if (Number.isFinite(num)) patchOut.price = Math.max(0, num); }
      if (pRaw.stock !== undefined && pRaw.stock !== "") { const num = Number(pRaw.stock); if (Number.isFinite(num)) patchOut.stock = Math.max(0, Math.floor(num)); }
      if (!match.id && !match.sku && !match.name) return { type: "none" };
      if (Object.keys(patchOut).length === 0) return { type: "none" };
      return { type, match: { id: match.id, sku: match.sku, name: match.name }, patch: patchOut };
    }
    case "inventory_delete": {
      const match = cleanMatch(tool.match || tool);
      return (match.id || match.sku || match.name) ? { type, match: { id: match.id, sku: match.sku, name: match.name } } : { type: "none" };
    }
    case "market_publish": {
      const match = cleanMatch(tool.match || tool);
      return (match.id || match.sku || match.name) ? { type, match: { id: match.id, sku: match.sku, name: match.name } } : { type: "none" };
    }
    case "market_remove": {
      const match = cleanMatch(tool.match || tool);
      return (match.marketProductId || match.name) ? { type, match: { marketProductId: match.marketProductId, name: match.name } } : { type: "none" };
    }
    default:
      return { type: "none" };
  }
}

function normalizePlan(value: unknown): AssistantPlan {
  const obj = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const reply = asString(obj.reply) || asString(obj.message) || "How can I help you?";
  const suggestions = Array.isArray(obj.suggestions)
    ? obj.suggestions.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 4)
    : undefined;
  return { reply, tool: normalizeTool(obj.tool ?? obj.action), suggestions };
}

export async function interpretAssistantCommand(args: {
  input: string;
  history: ChatMessage[];
  appContext: AssistantAppContext;
  canAddInventory: boolean;
}): Promise<{ plan: AssistantPlan; provider: string; model: string; permissions?: Record<string, unknown> }> {
  const data = await api.assistant.plan({
    message: args.input,
    history: args.history.slice(-10),
    context: args.appContext as unknown as Record<string, unknown>,
  });
  return {
    plan: normalizePlan(data.plan),
    provider: String(data.provider || "server"),
    model: String(data.model || ""),
    permissions: (data.permissions as Record<string, unknown>) || undefined,
  };
}

export async function summarizeAssistantToolResult(args: {
  input: string;
  plan: AssistantPlan;
  result: AssistantToolResult;
  appContext: AssistantAppContext;
}): Promise<{ text: string; provider: string; model: string }> {
  const data = await api.assistant.summarize({
    message: args.input,
    plan: args.plan as unknown as Record<string, unknown>,
    result: args.result as unknown as Record<string, unknown>,
    context: args.appContext as unknown as Record<string, unknown>,
  });
  return {
    text: asString(data.text) || args.result.summary,
    provider: String(data.provider || "server"),
    model: String(data.model || ""),
  };
}
