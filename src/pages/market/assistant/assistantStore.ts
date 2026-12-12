import { createStore } from "elk-components";
import type { AssistantTool } from "./assistantLLM";

export type AssistantRole = "user" | "assistant";

export interface AssistantStep {
  id: string;
  label: string;
  status: "pending" | "running" | "done" | "error";
  detail?: string;
}

export interface AssistantAction {
  label: string;
  onClick: () => void;
}

export interface AssistantProductRef {
  product_id: string;
  product_name: string;
  product_price: string;
  shop_name: string;
  productImageUrl?: string;
  category?: string;
  inStock: boolean;
}

export interface AssistantServiceRef {
  id: string;
  name: string;
  shop_name: string;
  price: number;
  image_url?: string;
  rating?: number;
  description?: string;
}

export interface AssistantPendingConfirmation {
  id: string;
  tool: AssistantTool;
  title: string;
  prompt: string;
  confirmLabel: string;
  cancelLabel: string;
  danger: boolean;
  status: "pending" | "confirmed" | "cancelled";
}

export interface AssistantMessage {
  id: string;
  role: AssistantRole;
  text: string;
  steps?: AssistantStep[];
  products?: AssistantProductRef[];
  services?: AssistantServiceRef[];
  suggestions?: string[];
  actions?: AssistantAction[];
  confirmation?: AssistantPendingConfirmation;
  createdAt: number;
}

export interface AssistantState extends Record<string, unknown> {
  open: boolean;
  busy: boolean;
  messages: AssistantMessage[];
  /** Last product results, used for follow-up commands like "add these to my inventory". */
  lastProducts: AssistantProductRef[];
  pendingConfirmation?: AssistantPendingConfirmation;
}

const WELCOME: AssistantMessage = {
  id: "welcome",
  role: "assistant",
  text:
    "Hi, I'm your MerchantCore assistant. I can summarise your dashboard, explain inventory and low stock, review your cart, search the market, find products from a shop, and take actions like adding items to your cart or inventory. Ask me anything about your workspace.",
  createdAt: Date.now(),
};

export const assistantStore = createStore<AssistantState>({
  open: false,
  busy: false,
  messages: [WELCOME],
  lastProducts: [],
  pendingConfirmation: undefined,
});

export function openAssistant() {
  assistantStore.setState((s) => ({ ...s, open: true }));
}
export function closeAssistant() {
  assistantStore.setState((s) => ({ ...s, open: false }));
}
export function toggleAssistant() {
  assistantStore.setState((s) => ({ ...s, open: !s.open }));
}

export function pushMessage(message: AssistantMessage) {
  const prev = assistantStore.getState();
  assistantStore.setState({ ...prev, messages: [...(prev.messages || []), message] });
}

export function updateMessage(id: string, patch: Partial<AssistantMessage>) {
  const prev = assistantStore.getState();
  assistantStore.setState({
    ...prev,
    messages: (prev.messages || []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
  });
}

export function setAssistantBusy(busy: boolean) {
  assistantStore.setState({ ...assistantStore.getState(), busy });
}

export function setLastProducts(products: AssistantProductRef[]) {
  assistantStore.setState({ ...assistantStore.getState(), lastProducts: products });
}

export function resetAssistant() {
  assistantStore.setState({
    open: assistantStore.getState().open,
    busy: false,
    messages: [{ ...WELCOME, createdAt: Date.now() }],
    lastProducts: [],
    pendingConfirmation: undefined,
  });
}

export function uid(prefix = "a") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
