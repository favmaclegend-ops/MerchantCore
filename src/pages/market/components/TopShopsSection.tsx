import { Link } from "react-router-dom";
import { useStore } from "elk-components";
import { ArrowUpRight, MapPin, Package, Star, Store } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { GracefulImage } from "@/components/GracefulImage";
import { marketStore } from "../demoMarketStore";
import type { MarketStoreShop } from "../demoMarketStore";
import { marketBasePath } from "../market";

function ratingValue(shop: MarketStoreShop): number {
  const value = parseFloat(shop.rating ?? "0");
  return Number.isFinite(value) ? value : 0;
}

export function TopShopsSection() {
  const bp = useBreakpoint();
  const state = useStore(marketStore);
  const products = state.products ?? [];
  const shops = state.shops ?? {};

  // Prefer the backend's pre-ranked list, then fall back to every known shop so
  // the row still appears when the ranking payload is empty.
  const unique = new Map<string, MarketStoreShop>();
  for (const shop of [...(state.top4tRatingShops ?? []), ...Object.values(shops)]) {
    if (!shop?.shop_id || unique.has(shop.shop_id)) continue;
    unique.set(shop.shop_id, shop);
  }

  const shopsRow = [...unique.values()]
    .filter((shop) => Boolean(shop.shop_name))
    .sort((a, b) => ratingValue(b) - ratingValue(a))
    .slice(0, 12);

  if (shopsRow.length === 0) return null;

  return (
    <section
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: ".75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: ".2rem",
            minWidth: 0,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: ".35rem",
              fontSize: ".66rem",
              fontWeight: 800,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              color: "var(--text-info)",
            }}
          >
            <Store size={13} />
            Trusted merchants
          </span>
          <h2
            style={{
              margin: 0,
              fontSize: "1.15rem",
              fontWeight: 900,
              letterSpacing: "-0.02em",
              color: "var(--text-primary)",
            }}
          >
            Top rated shops
            <span
              style={{
                marginLeft: ".5rem",
                fontSize: ".72rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                verticalAlign: "middle",
              }}
            >
              {shopsRow.length}
            </span>
          </h2>
          <span style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>
            Browse the highest-rated merchants in the market
          </span>
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: ".3rem",
            flexShrink: 0,
            padding: ".35rem .7rem",
            borderRadius: "3rem",
            background: "var(--bg-warning)",
            border: "1px solid var(--border-warning)",
            color: "var(--text-warning)",
            fontSize: ".72rem",
            fontWeight: 800,
          }}
        >
          <Star size={12} fill="currentColor" />
          Top rated
        </span>
      </div>

      <div
        style={{
          display: "flex",
          gap: "1rem",
          overflowX: "auto",
          scrollSnapType: "x proximity",
          paddingBottom: ".5rem",
          marginInline: bp.lg ? 0 : "-1rem",
          paddingInline: bp.lg ? 0 : "1rem",
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
        }}
      >
        {shopsRow.map((shop) => {
          const productCount = products.filter(
            (p) => p.group_id === shop.shop_id || p.group_id === shop.product_id,
          ).length;
          const rating = ratingValue(shop);

          return (
            <Link
              key={shop.shop_id}
              to={`${marketBasePath()}/${shop.shop_id}`}
              className="click"
              style={{
                display: "flex",
                flexDirection: "column",
                flexShrink: 0,
                width: bp.lg ? "240px" : "205px",
                scrollSnapAlign: "start",
                borderRadius: "1rem",
                overflow: "hidden",
                background: "var(--bg-surface)",
                border: "1px solid var(--border-default)",
                boxShadow: "var(--shadow-card)",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  height: bp.lg ? "9.5rem" : "8.5rem",
                  overflow: "hidden",
                  background: "var(--bg-tertiary)",
                }}
              >
                {shop.shopProfileImage ? (
                  <GracefulImage
                    src={shop.shopProfileImage}
                    alt={shop.shop_name}
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--text-placeholder)",
                      background:
                        "linear-gradient(145deg, var(--bg-nav-active) 0%, var(--text-info) 160%)",
                    }}
                  >
                    <Store size={30} color="rgba(255,255,255,.65)" />
                  </div>
                )}

                {rating > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: ".55rem",
                      left: ".55rem",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: ".2rem",
                      padding: ".24rem .55rem",
                      borderRadius: "3rem",
                      background: "rgba(2, 6, 23, .62)",
                      border: "1px solid rgba(255,255,255,.24)",
                      color: "#fff",
                      fontSize: ".68rem",
                      fontWeight: 800,
                      backdropFilter: "blur(6px)",
                    }}
                  >
                    <Star size={11} fill="currentColor" />
                    {rating.toFixed(1)}
                  </span>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: ".35rem",
                  padding: ".7rem .8rem .8rem",
                  flex: 1,
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: ".9rem",
                    fontWeight: 800,
                    color: "var(--text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {shop.shop_name}
                </h3>

                {shop.owner && (
                  <span
                    style={{
                      fontSize: ".7rem",
                      fontWeight: 600,
                      color: "var(--text-muted)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {shop.owner}
                  </span>
                )}

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: ".4rem",
                    marginTop: "auto",
                    paddingTop: ".35rem",
                    borderTop: "1px solid var(--border-default)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: ".3rem",
                      minWidth: 0,
                      fontSize: ".68rem",
                      fontWeight: 600,
                      color: "var(--text-secondary)",
                    }}
                  >
                    {shop.location?.city ? (
                      <>
                        <MapPin size={12} />
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {shop.location.city}
                        </span>
                      </>
                    ) : (
                      <>
                        <Package size={12} />
                        Shop
                      </>
                    )}
                  </span>

                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: ".4rem",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        fontSize: ".66rem",
                        fontWeight: 700,
                        color: "var(--text-muted)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {productCount} item{productCount === 1 ? "" : "s"}
                    </span>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "1.7rem",
                        height: "1.7rem",
                        flexShrink: 0,
                        borderRadius: "50%",
                        background: "var(--bg-nav-active)",
                        color: "var(--bg-surface)",
                      }}
                    >
                      <ArrowUpRight size={14} />
                    </span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
