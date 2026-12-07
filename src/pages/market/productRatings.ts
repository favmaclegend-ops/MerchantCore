import type { MarketStoreProduct } from "./demoMarketStore";
import { getOwnerKey } from "./marketUpload";

// Ratings for real product rows come from the backend (`rating`, `rating_count`
// and `rating_breakdown` reflected by `adaptProduct`), so averages, distinct-rater
// counts and per-star levels are authoritative and shared across platforms.
// A tiny per-rater localStorage cache keeps the current user's own star choice
// available for the "Your rating" widget, since the backend only exposes totals.
// Legacy demo rows that carry no backend rating fields keep the previous
// seeded calculation until they are backed by the API.

const RATINGS_KEY = "mc_market_product_ratings_v1";

export type StarRating = 1 | 2 | 3 | 4 | 5;

export interface RatingLevel {
  star: number;
  count: number;
}

export interface ProductRatings {
  userRating: StarRating | undefined;
  average: number;
  count: number;
  levels: RatingLevel[];
}

type RatingsState = Record<string, Partial<Record<string, StarRating>>>;

const STAR_LEVELS: StarRating[] = [5, 4, 3, 2, 1];

function readRatings(): RatingsState {
  try {
    const raw = localStorage.getItem(RATINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as RatingsState;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeRatings(state: RatingsState): void {
  try {
    localStorage.setItem(RATINGS_KEY, JSON.stringify(state));
  } catch {
    // storage unavailable (blocked/quota) — best effort, do not throw
  }
}

export const getRaterKey = (
  user?: { id?: string; email?: string } | null,
  orgUser?: { id?: string; email?: string } | null,
  orgId?: string | null,
): string => getOwnerKey(user, orgUser, orgId);

// Deterministic distribution for products that already carry a historical popularity
// figure, mirroring the previous rating breakdown so seeded items keep their look.
function seedLevels(productId: string, total: number): RatingLevel[] {
  
  let h = productId
    .split("")
    .reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) >>> 0, 7);
  const weights = Array.from({ length: 5 }, () => {
    h = (h * 9301 + 49297) % 233280;
    return (h % 100) + 10;
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  return STAR_LEVELS.map((star, i) => ({
    star,
    count: Math.round((weights[i] / sum) * total),
  }));
}

export function getProductRatings(
  product: MarketStoreProduct,
  raterKey?: string,
): ProductRatings {
  const ratings = readRatings()[product.product_id] ?? {};
  const cached = raterKey ? ratings[raterKey] : undefined;
  const userRating: StarRating | undefined =
    cached != null && typeof cached === "number"
      ? (cached as StarRating)
      : undefined;

  if (
    product.rating_count != null ||
    product.rating != null ||
    product.rating_breakdown != null
  ) {
    const levels = normalizeLevels(product.rating_breakdown);
    const count =
      product.rating_count != null
        ? product.rating_count
        : levels.reduce((a, l) => a + l.count, 0);
    return {
      userRating,
      average: count > 0 ? (product.rating ?? 0) : 0,
      count,
      levels,
    };
  }

  const seedTotal = Math.max(0, parseInt(product.product_rating ?? "0", 10) || 0);
  const counts = new Map<number, number>();
  
  for (const level of seedLevels(product.product_id, seedTotal)) {
    counts.set(level.star, (counts.get(level.star) ?? 0) + level.count);
  }
  for (const star of Object.values(ratings)) {
    if (typeof star === "number" && star >= 1 && star <= 5) {
      counts.set(star, (counts.get(star) ?? 0) + 1);
    }
  }
  const levels: RatingLevel[] = STAR_LEVELS.map((star) => ({
    star,
    count: counts.get(star) ?? 0,
  }));
  const count = levels.reduce((a, l) => a + l.count, 0);
  const average =
    count > 0 ? levels.reduce((a, l) => a + l.star * l.count, 0) / count : 0;
  return { userRating, average, count, levels };
}

function normalizeLevels(
  levels?: Array<{ star: number; count: number }>,
): RatingLevel[] {
  const counts = new Map<number, number>();
  for (const l of levels ?? []) {
    if (l.star >= 1 && l.star <= 5) {
      counts.set(l.star, (counts.get(l.star) ?? 0) + Math.max(0, l.count || 0));
    }
  }
  return STAR_LEVELS.map((star) => ({
    star,
    count: counts.get(star) ?? 0,
  }));
}

export function rememberUserRating(
  productId: string,
  raterKey: string,
  stars: StarRating,
): void {
  const state = readRatings();
  const productRatings = state[productId] ?? {};
  productRatings[raterKey] = stars;
  state[productId] = productRatings;
  writeRatings(state);
}

// The popularity figure shown on product cards. For seeded items this mirrors the
// historical `product_rating` count; for user uploads it grows as buyers rate the
// product, so the market rating display always reflects real user engagement.
export const getProductRatingFigure = (product: MarketStoreProduct): string =>
  String(getProductRatings(product).count);

// Card label like "4.5 (2)" — average followed by the count of distinct raters.
export const getProductRatingLabel = (product: MarketStoreProduct): string => {
  const r = getProductRatings(product);
  return r.count > 0 ? `${r.average.toFixed(1)} (${r.count})` : "No ratings";
};
