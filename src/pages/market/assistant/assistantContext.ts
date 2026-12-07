import { api } from "@/lib/api";
import {
  loadDashboardCache,
  ORG_CACHE_KEY,
  refreshDashboardCache,
  refreshOrgDashboardCache,
  type DashboardCache,
} from "@/lib/dashboardCache";
import { marketStore } from "../demoMarketStore";
import { marketServicesStore, fetchMarketServices } from "../servicesStore";
import { marketCartStore, getMarketCartTotals } from "../cart";
import type { AssistantProductRef } from "./assistantStore";
import { getMyShop, getUploadedProducts } from "../marketUpload";

export interface AssistantInventoryProduct {
  id?: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category: string;
  status: string;
  image?: string;
}

export interface AssistantAppContext {
  generatedAt: string;
  currentPath: string;
  user: {
    name?: string;
    email?: string;
    role?: string;
    orgName?: string;
    isOrgMember: boolean;
    isLoggedIn: boolean;
  };
  dashboard?: {
    source: "cache" | "live";
    stats: DashboardCache["stats"];
    revenueMonths: string[];
    revenueData: number[];
    recentTransactions: DashboardCache["txns"];
    alerts: DashboardCache["alertList"];
  };
  inventory?: {
    count: number;
    totalValue: number;
    lowStock: number;
    outOfStock: number;
    sample: AssistantInventoryProduct[];
    lowStockItems: AssistantInventoryProduct[];
  };
  market: {
    products: number;
    shops: number;
    services: number;
    shopNames: string[];
    categories: string[];
    sampleProducts: Array<{
      id: string;
      name: string;
      shop: string;
      category: string;
      price: string;
      inStock: boolean;
      sourceId?: string;
    }>;
  };
  cart: {
    count: number;
    subtotal: number;
    tax: number;
    total: number;
    items: Array<{ name: string; quantity: number; price: string }>;
  };
  lastMarketResults: Array<{
    marketProductId: string;
    name: string;
    shop: string;
    price: string;
    inStock: boolean;
  }>;
  myShop?: { id: string; name: string } | null;
  myMarketListings?: Array<{ marketProductId: string; sourceId: string; name?: string }>;
  routes: Array<{ path: string; label: string }>;
  capabilities: string[];
}

function compactDashboard(cache: DashboardCache | null, source: "cache" | "live") {
  if (!cache) return undefined;
  return {
    source,
    stats: cache.stats,
    revenueMonths: cache.revenueMonths.slice(-12),
    revenueData: cache.revenueData.slice(-12),
    recentTransactions: cache.txns.slice(0, 8).map((t) => ({
      id: t.id,
      type: t.type,
      customer_name: t.customer_name,
      amount: t.amount,
      status: t.status,
      date: t.created_at || t.date,
    })),
    alerts: cache.alertList.slice(0, 8),
  };
}

function normalizeInventoryProduct(p: Record<string, unknown>): AssistantInventoryProduct {
  return {
    id: p.id ? String(p.id) : undefined,
    name: String(p.name ?? ""),
    sku: String(p.sku ?? ""),
    price: Number(p.price ?? 0),
    stock: Number(p.stock ?? 0),
    category: String(p.category ?? ""),
    status: String(p.status ?? ""),
    image: p.image ? String(p.image) : undefined,
  };
}

function appRoutes(base: "/home" | "/market") {
  if (base === "/market") {
    return [
      { path: "/market", label: "Market home" },
      { path: "/market/products", label: "Products" },
      { path: "/market/services", label: "Services" },
      { path: "/market/orders", label: "Market orders" },
      { path: "/market/chat", label: "Market chats" },
    ];
  }
  return [
    { path: "/home/dashboard", label: "Dashboard" },
    { path: "/home/inventory", label: "Inventory" },
    { path: "/home/pos", label: "Point of sale" },
    { path: "/home/credit", label: "Credit ledger" },
    { path: "/home/customers", label: "Customers" },
    { path: "/home/market", label: "Market home" },
    { path: "/home/market/products", label: "Market products" },
    { path: "/home/market/services", label: "Market services" },
    { path: "/home/market/orders", label: "Market orders" },
    { path: "/home/services", label: "Organisation services" },
    { path: "/home/finance", label: "Finance" },
    { path: "/home/supply", label: "Supply chain" },
    { path: "/home/hrm", label: "HRM" },
    { path: "/home/users", label: "Users" },
    { path: "/home/settings", label: "Settings" },
    { path: "/home/notifications", label: "Notifications" },
    { path: "/home/service-requests", label: "Service requests" },
    { path: "/home/inbox", label: "Inbox" },
  ];
}

export async function buildAssistantAppContext(args: {
  isOrgMember: boolean;
  isLoggedIn: boolean;
  orgName?: string;
  userName?: string;
  userEmail?: string;
  role?: string;
  orgRole?: string;
  ownerKey?: string;
  lastProducts: AssistantProductRef[];
}): Promise<AssistantAppContext> {
  const isOrg = args.isOrgMember;
  const isLoggedIn = args.isLoggedIn;
  const currentPath = typeof window === "undefined" ? "" : window.location.pathname;
  const routeBase: "/home" | "/market" = currentPath.startsWith("/market") ? "/market" : "/home";

  let dashboardCache = loadDashboardCache(isOrg ? ORG_CACHE_KEY : undefined);
  let dashboardSource: "cache" | "live" = "cache";
  if (!dashboardCache && isLoggedIn) {
    try {
      dashboardCache = isOrg ? await refreshOrgDashboardCache() : await refreshDashboardCache();
      dashboardSource = "live";
    } catch {
      dashboardCache = null;
    }
  }

  const inventoryPromise: Promise<AssistantInventoryProduct[]> = !isLoggedIn
    ? Promise.resolve([])
    : isOrg
      ? api.org
          .getProducts()
          .then((items) => (items as unknown as Array<Record<string, unknown>>).map(normalizeInventoryProduct))
          .catch(() => [])
      : api
          .getProducts()
          .then((items) => (items as unknown as Array<Record<string, unknown>>).map(normalizeInventoryProduct))
          .catch(() => []);

  if (marketServicesStore.getState().items.length === 0) {
    await fetchMarketServices().catch(() => undefined);
  }

  const shopPromise = args.ownerKey ? getMyShop(args.ownerKey).catch(() => undefined) : Promise.resolve(undefined);
  const uploadedPromise = args.ownerKey
    ? getUploadedProducts(args.ownerKey).catch(() => [] as Array<{ source_id: string; id: string }>)
    : Promise.resolve([] as Array<{ source_id: string; id: string }>);

  const [inventory, myShop, uploadedMarket] = await Promise.all([inventoryPromise, shopPromise, uploadedPromise]);

  const cartItems = marketCartStore.getState().items ?? [];
  const cartTotals = getMarketCartTotals(cartItems);
  const marketProducts = marketStore.getState().products ?? [];
  const shops = marketStore.getState().shops ?? {};
  const services = marketServicesStore.getState().items ?? [];

  const shopNames = Array.from(
    new Set([
      ...Object.values(shops).map((s) => s?.shop_name).filter(Boolean),
      ...marketProducts.map((p) => p.shop_name).filter(Boolean),
    ]),
  ).slice(0, 40) as string[];

  const categories = Array.from(new Set(marketProducts.map((p) => p.category).filter(Boolean))).slice(0, 40) as string[];
  const lowStockItems = inventory.filter((p) => p.status === "low-stock" || p.status === "out-of-stock" || p.stock <= 20);

  return {
    generatedAt: new Date().toISOString(),
    currentPath,
    user: {
      name: args.userName,
      email: args.userEmail,
      role: args.orgRole || args.role,
      orgName: args.orgName,
      isOrgMember: isOrg,
      isLoggedIn,
    },
    dashboard: compactDashboard(dashboardCache, dashboardSource),
    inventory: isLoggedIn
      ? {
          count: inventory.length,
          totalValue: inventory.reduce((sum, p) => sum + p.stock * p.price, 0),
          lowStock: inventory.filter((p) => p.status === "low-stock" || (p.stock > 0 && p.stock <= 20)).length,
          outOfStock: inventory.filter((p) => p.status === "out-of-stock" || p.stock <= 0).length,
          sample: inventory.slice(0, 40),
          lowStockItems: lowStockItems.slice(0, 25),
        }
      : undefined,
    market: {
      products: marketProducts.length,
      shops: shopNames.length,
      services: services.length,
      shopNames,
      categories,
      sampleProducts: marketProducts.slice(0, 25).map((p) => ({
        id: p.product_id,
        name: p.product_name,
        shop: p.shop_name,
        category: p.category,
        price: p.product_price,
        inStock: p.inStock,
        sourceId: p.sourceId,
      })),
    },
    cart: {
      count: cartItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: cartTotals.subtotal,
      tax: cartTotals.tax,
      total: cartTotals.total,
      items: cartItems.slice(0, 25).map((i) => ({
        name: i.product_name,
        quantity: i.quantity,
        price: i.product_price,
      })),
    },
    lastMarketResults: (args.lastProducts || []).slice(0, 20).map((p) => ({
      marketProductId: p.product_id,
      name: p.product_name,
      shop: p.shop_name,
      price: p.product_price,
      inStock: p.inStock,
    })),
    myShop: myShop?.id ? { id: String(myShop.id), name: myShop.shop_name } : null,
    myMarketListings: (uploadedMarket || []).map((u) => ({ marketProductId: u.id, sourceId: u.source_id })),
    routes: appRoutes(routeBase),
    capabilities: [
      "answer questions and summarise app data (dashboard, inventory, market, cart, alerts)",
      "list low-stock and out-of-stock inventory items",
      "navigate to in-app pages",
      "search market products and services",
      "get products from a shop",
      "add found products to cart",
      "add found products to inventory",
      "create a new inventory item (with confirmation)",
      "edit an inventory item (with confirmation)",
      "delete an inventory item (with confirmation, manager/admin only)",
      "publish an inventory item to your market shop (with confirmation, manager/admin only)",
      "remove a listing from your market shop (with confirmation, manager/admin only)",
    ],
  };
}
