import { marketStore, type MarketStoreProduct } from "../demoMarketStore";
import { marketServicesStore, fetchMarketServices, type MarketService } from "../servicesStore";
import { addToMarketCart, getMarketCartTotals, marketCartStore } from "../cart";
import { api } from "@/lib/api";
import { aiConfig, isAIProviderConfigured } from "./aiConfig";
import {
  interpretAssistantCommand,
  summarizeAssistantToolResult,
  type AssistantTool,
  type AssistantToolResult,
} from "./assistantLLM";
import { buildAssistantAppContext, type AssistantAppContext } from "./assistantContext";
import {
  assistantStore,
  pushMessage,
  setAssistantBusy,
  setLastProducts,
  uid,
  updateMessage,
  type AssistantAction,
  type AssistantMessage,
  type AssistantProductRef,
  type AssistantServiceRef,
  type AssistantStep,
} from "./assistantStore";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Ctx = {
  ownerKey: string;
  isOrgMember: boolean;
  isLoggedIn: boolean;
  navigate: (path: string) => void;
  requireAuth: () => boolean;
  userName?: string;
  userEmail?: string;
  orgName?: string;
  orgRole?: string;
};

interface ToolExecution extends AssistantToolResult {
  products?: AssistantProductRef[];
  services?: AssistantServiceRef[];
  actions?: AssistantAction[];
}

interface StepTracker {
  add: (label: string, detail?: string) => string;
  update: (id: string, label: string, detail?: string) => void;
  done: (id: string, detail?: string) => void;
  error: (id: string, detail?: string) => void;
  list: () => AssistantStep[];
}

function createStepTracker(msgId: string): StepTracker {
  const steps: AssistantStep[] = [];
  const emit = () => updateMessage(msgId, { steps: steps.map((s) => ({ ...s })) });
  return {
    add(label, detail) {
      const id = uid("step");
      steps.push({ id, label, status: "running", detail });
      emit();
      return id;
    },
    update(id, label, detail) {
      const step = steps.find((s) => s.id === id);
      if (step) {
        step.label = label;
        step.status = "running";
        if (detail !== undefined) step.detail = detail;
      }
      emit();
    },
    done(id, detail) {
      const step = steps.find((s) => s.id === id);
      if (step) {
        step.status = "done";
        if (detail !== undefined) step.detail = detail;
      }
      emit();
    },
    error(id, detail) {
      const step = steps.find((s) => s.id === id);
      if (step) {
        step.status = "error";
        if (detail !== undefined) step.detail = detail;
      }
      emit();
    },
    list() {
      return steps.map((s) => ({ ...s }));
    },
  };
}

function toRef(p: MarketStoreProduct): AssistantProductRef {
  return {
    product_id: p.product_id,
    product_name: p.product_name,
    product_price: p.product_price,
    shop_name: p.shop_name || "Market",
    productImageUrl: p.productImageUrl,
    category: p.category,
    inStock: p.inStock,
  };
}

function toServiceRef(s: MarketService): AssistantServiceRef {
  return {
    id: s.id,
    name: s.name,
    shop_name: s.shop_name || "Market",
    price: s.price,
    image_url: s.image_url,
    rating: s.rating,
    description: s.description || undefined,
  };
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function includesAny(text: string, words: string[]) {
  return words.some((w) => text.includes(w));
}

function scoreProduct(p: MarketStoreProduct, q: string) {
  const hay = normalize(`${p.product_name} ${p.category} ${(p.keywords || []).join(" ")} ${p.description || ""}`);
  const tokens = normalize(q).split(" ").filter((t) => t.length > 1);
  let score = 0;
  for (const t of tokens) {
    if (normalize(p.product_name).includes(t)) score += 4;
    else if (normalize(p.category).includes(t)) score += 3;
    else if ((p.keywords || []).some((k) => normalize(k).includes(t))) score += 2;
    else if (hay.includes(t)) score += 1;
  }
  // slight boost for in-stock and newer
  if (p.inStock) score += 0.2;
  return score;
}

function findProductsByQuery(query: string, limit = 8): MarketStoreProduct[] {
  const q = normalize(query);
  const tokens = q.split(" ").filter((t) => t.length > 1);
  const products = marketStore.getState().products;
  return products
    .map((p) => ({ p, score: scoreProduct(p, q) }))
    .filter(({ p, score }) => score > 0 || tokens.some((t) => normalize(`${p.product_name} ${p.category} ${(p.keywords || []).join(" ")}`).includes(t)))
    .sort((a, b) => b.score - a.score || Number(b.p.product_rating || 0) - Number(a.p.product_rating || 0))
    .slice(0, limit)
    .map(({ p }) => p);
}

function findProductsByShop(shopQuery: string): MarketStoreProduct[] {
  const q = normalize(shopQuery);
  const products = marketStore.getState().products;
  return products.filter((p) => normalize(p.shop_name || "").includes(q));
}

function latestProducts(limit = 8): MarketStoreProduct[] {
  return [...marketStore.getState().products]
    .sort((a, b) => new Date(b.uploadedAt || 0).getTime() - new Date(a.uploadedAt || 0).getTime())
    .slice(0, limit);
}

function money(value: number) {
  return `NLE ${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function productActions(ctx: Ctx): AssistantAction[] {
  const actions: AssistantAction[] = [];
  if (ctx.isLoggedIn) {
    actions.push({
      label: "Add to inventory",
      onClick: () => { void runAssistantCommand("Add these to my inventory", ctx); },
    });
  }
  actions.push({
    label: "Add to cart",
    onClick: () => { void runAssistantCommand("Add these to the cart", ctx); },
  });
  return actions;
}

function openMarketPath(suffix = ""): string {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/market")
    ? `/market${suffix}`
    : `/home/market${suffix}`;
}

async function addProductsToInventory(
  products: MarketStoreProduct[],
  ctx: Ctx,
  onProgress: (done: number, total: number, name: string) => void,
) {
  const result = { added: 0, skipped: 0, failed: 0 };
  const existing = ctx.isOrgMember
    ? await api.org.getProducts().catch(() => [] as Array<{ sku?: string; name?: string }>)
    : await api.getProducts().catch(() => [] as Array<{ sku?: string; name?: string }>);
  const existingSku = new Set(existing.map((p) => String(p.sku || "").toLowerCase()));
  const existingName = new Set(existing.map((p) => String(p.name || "").toLowerCase()));

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    onProgress(i + 1, products.length, p.product_name);
    const sku = `MKT-${p.product_id.slice(0, 8).toUpperCase()}`;
    if (existingSku.has(sku.toLowerCase()) || existingName.has(p.product_name.toLowerCase())) {
      result.skipped++;
      continue;
    }
    const payload = {
      name: p.product_name,
      sku,
      price: Number(p.product_price) || 0,
      stock: p.inStock ? 10 : 0,
      category: p.category || "Market",
      image: p.productImageUrl,
    };
    try {
      if (ctx.isOrgMember) await api.org.createProduct(payload);
      else await api.createProduct(payload);
      existingSku.add(sku.toLowerCase());
      existingName.add(p.product_name.toLowerCase());
      result.added++;
    } catch {
      result.failed++;
    }
    await sleep(120);
  }
  return result;
}

function lastResultProducts() {
  const source = assistantStore.getState().lastProducts;
  return source
    .map((r) => marketStore.getState().products.find((p) => p.product_id === r.product_id))
    .filter((p): p is MarketStoreProduct => !!p);
}

async function executeTool(
  tool: AssistantTool,
  ctx: Ctx,
  appContext: AssistantAppContext,
  tracker: StepTracker,
): Promise<ToolExecution> {
  switch (tool.type) {
    case "none":
      return { summary: "" };

    case "market_search": {
      const step = tracker.add("Searching the market", `Query: ${tool.query}`);
      await sleep(250);
      const matches = findProductsByQuery(tool.query, 8);
      const refs = matches.map(toRef);
      setLastProducts(refs);
      tracker.done(step, `${matches.length} match(es)`);
      return {
        summary: matches.length
          ? `Found ${matches.length} product(s) matching "${tool.query}".`
          : `No products matched "${tool.query}".`,
        data: {
          query: tool.query,
          count: matches.length,
          products: refs.map((p) => ({ name: p.product_name, shop: p.shop_name, price: p.product_price, inStock: p.inStock })),
        },
        products: refs,
        actions: refs.length
          ? productActions(ctx)
          : [{ label: "Browse products", onClick: () => ctx.navigate(openMarketPath("/products")) }],
      };
    }

    case "market_latest": {
      const step = tracker.add("Finding the latest products", tool.query ? `Filter: ${tool.query}` : "Sorting by newest");
      await sleep(250);
      const matches = tool.query ? findProductsByQuery(tool.query, 8) : latestProducts(8);
      const refs = matches.map(toRef);
      setLastProducts(refs);
      tracker.done(step, `${matches.length} item(s)`);
      return {
        summary: matches.length
          ? `Found ${matches.length} latest item(s)${tool.query ? ` matching "${tool.query}"` : ""}.`
          : `No latest items were found${tool.query ? ` for "${tool.query}"` : ""}.`,
        data: {
          filter: tool.query,
          count: matches.length,
          products: refs.map((p) => ({ name: p.product_name, shop: p.shop_name, price: p.product_price, inStock: p.inStock })),
        },
        products: refs,
        actions: refs.length ? productActions(ctx) : [],
      };
    }

    case "market_shop": {
      const step = tracker.add("Finding shop products", `Shop: ${tool.shop}`);
      await sleep(250);
      const matches = findProductsByShop(tool.shop);
      const refs = matches.slice(0, 10).map(toRef);
      setLastProducts(refs);
      tracker.done(step, `${matches.length} item(s)`);
      return {
        summary: matches.length
          ? `Found ${matches.length} product(s) from "${tool.shop}".`
          : `No products were found for a shop matching "${tool.shop}".`,
        data: {
          shop: tool.shop,
          count: matches.length,
          products: refs.map((p) => ({ name: p.product_name, shop: p.shop_name, price: p.product_price, inStock: p.inStock })),
        },
        products: refs,
        actions: refs.length
          ? productActions(ctx)
          : [{ label: "Browse shops", onClick: () => ctx.navigate(openMarketPath()) }],
      };
    }

    case "service_search": {
      const step = tracker.add("Searching services", tool.query ? `Query: ${tool.query}` : "Loading services");
      if (marketServicesStore.getState().items.length === 0) {
        await fetchMarketServices().catch(() => undefined);
      }
      const q = normalize(tool.query || "");
      const items = marketServicesStore.getState().items
        .filter((s) => !q || normalize(`${s.name} ${s.description || ""} ${s.shop_name || ""}`).includes(q))
        .slice(0, 8);
      const refs = items.map(toServiceRef);
      tracker.done(step, `${items.length} match(es)`);
      return {
        summary: items.length
          ? `Found ${items.length} service(s)${tool.query ? ` matching "${tool.query}"` : ""}.`
          : `No services were found${tool.query ? ` for "${tool.query}"` : ""}.`,
        data: {
          query: tool.query,
          count: items.length,
          services: refs.map((s) => ({ name: s.name, shop: s.shop_name, price: s.price, rating: s.rating })),
        },
        services: refs,
        actions: [{ label: "Open services", onClick: () => ctx.navigate(openMarketPath("/services")) }],
      };
    }

    case "inventory_low_stock": {
      const step = tracker.add("Checking inventory stock levels");
      await sleep(200);
      const inventory = appContext.inventory;
      if (!ctx.isLoggedIn || !inventory) {
        tracker.error(step, "Not signed in");
        return { summary: "You need to be signed in to see inventory stock levels." };
      }
      const items = inventory.lowStockItems;
      tracker.done(step, `${items.length} low/out-of-stock item(s)`);
      return {
        summary: items.length
          ? `${items.length} item(s) need attention: ${items.slice(0, 8).map((p) => `${p.name} (${p.stock} left)`).join(", ")}.`
          : "No low-stock or out-of-stock items were found.",
        data: {
          lowStock: inventory.lowStock,
          outOfStock: inventory.outOfStock,
          items: items.slice(0, 15).map((p) => ({ name: p.name, sku: p.sku, stock: p.stock, status: p.status })),
        },
        actions: [{ label: "Open inventory", onClick: () => ctx.navigate("/home/inventory") }],
      };
    }

    case "add_last_to_cart": {
      const products = lastResultProducts().filter((p) => p.inStock);
      if (products.length === 0) {
        return { summary: "There are no in-stock product results to add. Search for products first." };
      }
      const step = tracker.add(`Adding ${products.length} item(s) to cart`);
      let added = 0;
      for (const p of products) {
        if (addToMarketCart(p)) added++;
        await sleep(80);
      }
      const cart = marketCartStore.getState().items;
      const totals = getMarketCartTotals(cart);
      tracker.done(step, `${added} item(s) added`);
      return {
        summary: `Added ${added} item(s) to the cart.`,
        data: {
          added,
          cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
          total: totals.total,
        },
        actions: [{ label: "Open market cart", onClick: () => ctx.navigate(openMarketPath()) }],
      };
    }

    case "add_last_to_inventory": {
      if (!ctx.isLoggedIn) {
        return { summary: "Adding products to inventory requires a signed-in account." };
      }
      const products = lastResultProducts();
      if (products.length === 0) {
        return {
          summary: "There are no product results to add yet. Ask me to find products first, then say \"Add these to my inventory\".",
        };
      }
      const step = tracker.add(`Adding ${products.length} item(s) to inventory`, "Starting...");
      const res = await addProductsToInventory(products, ctx, (done, total, name) => {
        tracker.update(step, `Adding ${products.length} item(s) to inventory`, `(${done}/${total}) ${name}`);
      });
      tracker.done(step, `Added ${res.added}, skipped ${res.skipped}, failed ${res.failed}`);
      return {
        summary: `Inventory update complete. Added ${res.added}, skipped ${res.skipped}, failed ${res.failed}.`,
        data: res,
        actions: [{ label: "Open inventory", onClick: () => ctx.navigate("/home/inventory") }],
      };
    }

    case "navigate": {
      const route = appContext.routes.find((r) => r.path === tool.path);
      if (!route) {
        return {
          summary: `I can't open "${tool.path}" because it is not an available page. Available pages are ${appContext.routes.map((r) => r.label).join(", ")}.`,
        };
      }
      const step = tracker.add(`Opening ${route.label}`, route.path);
      await sleep(180);
      ctx.navigate(route.path);
      tracker.done(step, "Opened");
      return {
        summary: `Opened ${route.label}.`,
        data: { path: route.path, label: route.label },
      };
    }
  }
}

function dashboardSummary(appContext: AssistantAppContext): string {
  const dashboard = appContext.dashboard;
  if (!dashboard) {
    return "I don't have dashboard data yet. Open your dashboard once so I can load the latest figures, or ask me again in a moment.";
  }
  const s = dashboard.stats;
  const recent = dashboard.recentTransactions
    .slice(0, 3)
    .map((t) => `${t.type || "transaction"}${t.customer_name ? ` for ${t.customer_name}` : ""} (${money(t.amount)}, ${t.status})`)
    .join("; ");
  const alerts = dashboard.alerts.length
    ? ` Alerts: ${dashboard.alerts.slice(0, 3).map((a) => a.description).join("; ")}.`
    : " No active alerts.";
  return [
    "Here is your dashboard summary:",
    `- Total revenue: ${money(s.totalRevenue)}`,
    `- Revenue this month: ${money(s.monthlyRevenue)}`,
    `- Orders: ${s.totalOrders}`,
    `- Active customers: ${s.activeCustomers}`,
    `- Inventory value: ${money(s.inventoryValue)}`,
    `- Low stock alerts: ${s.lowStockAlerts}`,
    `- Credit outstanding: ${money(s.creditOutstanding)}`,
    `- Average order value: ${money(s.avgTicket)}`,
    recent ? `Recent activity: ${recent}.` : "No recent transactions are available.",
  ].join("\n") + alerts;
}

function inventorySummary(appContext: AssistantAppContext): string {
  const inventory = appContext.inventory;
  if (!inventory) {
    return "You need to be signed in to see inventory information.";
  }
  const low = inventory.lowStockItems.slice(0, 6).map((p) => `${p.name} (${p.stock} left)`).join(", ");
  return [
    `Inventory summary: ${inventory.count} product(s), total value ${money(inventory.totalValue)}.`,
    `Low stock: ${inventory.lowStock}. Out of stock: ${inventory.outOfStock}.`,
    low ? `Needs attention: ${low}.` : "No low-stock items need attention.",
  ].join("\n");
}

function cartSummary(appContext: AssistantAppContext): string {
  const cart = appContext.cart;
  if (cart.count === 0) return "Your market cart is empty.";
  const items = cart.items.slice(0, 8).map((i) => `${i.name} × ${i.quantity} (NLE ${i.price})`).join(", ");
  return `Your cart has ${cart.count} item(s): ${items}. Subtotal ${money(cart.subtotal)}, tax ${money(cart.tax)}, total ${money(cart.total)}.`;
}

function localHelp(appContext: AssistantAppContext): string {
  const orgLine = appContext.user.isOrgMember
    ? ` You are working in ${appContext.user.orgName || "your organisation"}${appContext.user.role ? ` as ${appContext.user.role}` : ""}.`
    : " Sign in to an organisation workspace for inventory actions.";
  return `I'm your full MerchantCore assistant. I can summarise your dashboard, review inventory and low stock, check your cart, search the market, find products from a shop, find services, navigate the app, and add market results to your cart or inventory.${orgLine}`;
}

async function runLocalAssistant(
  text: string,
  ctx: Ctx,
  appContext: AssistantAppContext,
  msgId: string,
  tracker: StepTracker,
): Promise<void> {
  const lower = normalize(text);
  const finish = (reply: string, extra?: Partial<AssistantMessage>) => {
    updateMessage(msgId, { text: reply, steps: tracker.list(), ...extra });
  };

  if (includesAny(lower, ["dashboard", "revenue", "sales", "orders", "customers", "business summary", "summarize my", "summary of my"])) {
    finish(dashboardSummary(appContext), {
      suggestions: ["What stock is low?", "What is in my cart?", "Show latest products"],
    });
    return;
  }

  if (includesAny(lower, ["inventory", "stock", "restock", "low stock", "out of stock"])) {
    if (includesAny(lower, ["low", "restock", "out of stock", "attention"])) {
      const execution = await executeTool({ type: "inventory_low_stock" }, ctx, appContext, tracker);
      finish(execution.summary, { actions: execution.actions });
      return;
    }
    finish(inventorySummary(appContext), {
      suggestions: ["What stock is low?", "Open inventory"],
      actions: ctx.isLoggedIn ? [{ label: "Open inventory", onClick: () => ctx.navigate("/home/inventory") }] : undefined,
    });
    return;
  }

  if (includesAny(lower, ["cart", "basket"])) {
    finish(cartSummary(appContext), {
      suggestions: ["Add these to the cart", "Show latest products"],
      actions: [{ label: "Open market", onClick: () => ctx.navigate(openMarketPath()) }],
    });
    return;
  }

  const greeting = /^(hi|hello|hey|yo|good\s+(morning|afternoon|evening)|howdy)[!. ]*$/i.test(text.trim());
  if (greeting || includesAny(lower, ["help", "what can you do", "how can you help", "who are you"])) {
    finish(localHelp(appContext), {
      suggestions: ["Summarize my dashboard", "What stock is low?", "Find latest phone items"],
    });
    return;
  }

  if (includesAny(lower, ["open ", "go to ", "take me to ", "navigate to "])) {
    const route = appContext.routes.find((r) => lower.includes(normalize(r.label)) || lower.includes(r.path));
    if (route) {
      const execution = await executeTool({ type: "navigate", path: route.path }, ctx, appContext, tracker);
      finish(execution.summary);
      return;
    }
  }

  let tool: AssistantTool | null = null;
  const shopMatch = text.match(/(?:from|in|at)\s+(?:the\s+)?(.+?)(?:\s+store|\s+shop)?$/i);
  if (includesAny(lower, ["get all product", "get products", "show products", "products from", "items from"]) && shopMatch) {
    const shop = shopMatch[1].replace(/^(all\s+)?(products?|items?)\s+(from|in|at)\s+/i, "").trim();
    if (shop) tool = { type: "market_shop", shop };
  }

  if (!tool && includesAny(lower, ["latest", "newest", "new arrivals", "recent"])) {
    const query = lower
      .replace(/(bring me|show me|find|get|the|latest|newest|new|arrivals|items|item|products|product|in|market|please)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    tool = { type: "market_latest", query: query || undefined };
  }

  if (!tool && includesAny(lower, ["service", "services"])) {
    const query = lower.replace(/(find|show|get|search|service|services|for|me|please)/g, " ").replace(/\s+/g, " ").trim();
    tool = { type: "service_search", query: query || undefined };
  }

  if (!tool && includesAny(lower, ["find", "search", "show", "get", "browse", "product", "products", "item", "items"])) {
    tool = { type: "market_search", query: text };
  }

  if (tool) {
    const execution = await executeTool(tool, ctx, appContext, tracker);
    finish(execution.summary, {
      products: execution.products,
      services: execution.services,
      actions: execution.actions,
    });
    return;
  }

  // Full-app assistant fallback: never treat arbitrary chat as a product search.
  finish(localHelp(appContext), {
    suggestions: ["Summarize my dashboard", "What stock is low?", "Find latest phone items"],
  });
}

export async function runAssistantCommand(input: string, ctx: Ctx) {
  const text = input.trim();
  if (!text || assistantStore.getState().busy) return;

  const history = assistantStore.getState().messages
    .filter((m) => m.id !== "welcome" && (m.role === "user" || m.role === "assistant"))
    .slice(-10)
    .map((m) => ({ role: m.role, text: m.text }));

  pushMessage({ id: uid("u"), role: "user", text, createdAt: Date.now() });
  setAssistantBusy(true);

  const msgId = uid("m");
  const tracker = createStepTracker(msgId);

  pushMessage({
    id: msgId,
    role: "assistant",
    text: "Reading your workspace...",
    createdAt: Date.now(),
  });

  const readingStep = tracker.add("Reading app data", "Dashboard, inventory, market and cart");
  const providerEnabled = aiConfig.provider !== "local" && isAIProviderConfigured(aiConfig);

  try {
    const appContext = await buildAssistantAppContext({
      isOrgMember: ctx.isOrgMember,
      isLoggedIn: ctx.isLoggedIn,
      orgName: ctx.orgName,
      userName: ctx.userName,
      userEmail: ctx.userEmail,
      orgRole: ctx.orgRole,
      lastProducts: assistantStore.getState().lastProducts,
    });
    tracker.done(
      readingStep,
      `${appContext.user.isLoggedIn ? "Account" : "Guest"}, ${appContext.market.products} market products, ${appContext.inventory?.count ?? 0} inventory items`,
    );

    if (providerEnabled) {
      const planStep = tracker.add(`Understanding your request (${aiConfig.provider})`);
      try {
        const result = await interpretAssistantCommand({
          input: text,
          history,
          appContext,
          canAddInventory: ctx.isLoggedIn,
        });
        tracker.done(planStep, `${result.model}`);

        if (result.plan.tool.type === "none") {
          updateMessage(msgId, {
            text: result.plan.reply,
            steps: tracker.list(),
            suggestions: result.plan.suggestions,
          });
          return;
        }

        const execution = await executeTool(result.plan.tool, ctx, appContext, tracker);

        const responseStep = tracker.add("Writing the response");
        let finalText = execution.summary;
        try {
          const summary = await summarizeAssistantToolResult({
            input: text,
            plan: result.plan,
            result: execution,
            appContext,
          });
          finalText = summary.text || finalText;
          tracker.done(responseStep, `${summary.provider}/${summary.model}`);
        } catch {
          tracker.done(responseStep, "Used action result");
        }

        updateMessage(msgId, {
          text: finalText,
          steps: tracker.list(),
          products: execution.products,
          services: execution.services,
          actions: execution.actions,
          suggestions: result.plan.suggestions,
        });
        return;
      } catch (err) {
        tracker.error(planStep, err instanceof Error ? err.message : "AI request failed");
        // Fall back to the local app-aware assistant instead of a market-only search.
      }
    } else if (aiConfig.provider !== "local") {
      tracker.error(readingStep, `Missing ${aiConfig.provider === "groq" ? "GROQ_API_KEY" : "GEMINI_API_KEY"}; using local mode`);
    }

    await runLocalAssistant(text, ctx, appContext, msgId, tracker);
  } catch (err) {
    updateMessage(msgId, {
      text: err instanceof Error ? err.message : "Something went wrong while running that request.",
      steps: tracker.list(),
    });
  } finally {
    setAssistantBusy(false);
  }
}

