import { ArrowRight, Package, Sparkles, Store } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { GracefulImage } from "@/components/GracefulImage";
import { valueFormater } from "../market";
import type { MarketStoreProduct, MarketStoreShop } from "../demoMarketStore";

interface HeroTile {
  src?: string;
  label: string;
  tag: string;
}

interface MarketHeroProps {
  products: MarketStoreProduct[];
  shops: Record<string, MarketStoreShop>;
  topShops: MarketStoreShop[];
  servicesCount: number;
  onBrowseProducts: () => void;
  onBrowseServices: () => void;
}

function buildTiles(
  products: MarketStoreProduct[],
  shops: Record<string, MarketStoreShop>,
  topShops: MarketStoreShop[],
): HeroTile[] {
  const tiles: HeroTile[] = [];
  const seen = new Set<string>();

  const add = (src: string | undefined, label: string, tag: string) => {
    if (!src || seen.has(src) || tiles.length >= 3) return;
    seen.add(src);
    tiles.push({ src, label, tag });
  };

  for (const shop of topShops) {
    add(shop.shopProfileImage, shop.shop_name, "Shop");
  }

  for (const product of products) {
    add(product.productImageUrl, product.product_name, product.category || "Product");
  }

  if (tiles.length < 3) {
    for (const shop of Object.values(shops)) {
      add(shop.shopProfileImage, shop.shop_name, "Shop");
    }
  }

  return tiles;
}

const HERO_GRADIENT =
  "linear-gradient(160deg, rgba(2,6,23,0) 35%, rgba(2,6,23,0.82) 100%)";

export function MarketHero({
  products,
  shops,
  topShops,
  servicesCount,
  onBrowseProducts,
  onBrowseServices,
}: MarketHeroProps) {
  const bp = useBreakpoint();
  const tiles = buildTiles(products, shops, topShops);
  const shopCount = Object.keys(shops).length;

  const stats = [
    { label: "Products", value: products.length, icon: Package },
    { label: "Shops", value: shopCount, icon: Store },
    { label: "Services", value: servicesCount, icon: Sparkles },
  ];

  return (
    <section
      style={{
        position: "relative",
        width: "100%",
        boxSizing: "border-box",
        display: "grid",
        gridTemplateColumns: bp.lg ? "minmax(0, 1.05fr) minmax(0, 0.95fr)" : "1fr",
        alignItems: "stretch",
        gap: bp.lg ? "2.25rem" : "1.25rem",
        padding: bp.lg ? "2.5rem" : "1.25rem",
        borderRadius: bp.lg ? "1.75rem" : "1.25rem",
        border: "1px solid var(--border-default)",
        background:
          "linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-tertiary) 100%)",
        boxShadow: "var(--shadow-card)",
        overflow: "hidden",
      }}
    >
      {/* Copy */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          minWidth: 0,
          gap: bp.lg ? "1rem" : ".7rem",
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: ".5rem",
            fontSize: ".7rem",
            fontWeight: 800,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "var(--text-info)",
          }}
        >
          <span
            style={{
              width: "1.9rem",
              height: "2px",
              borderRadius: "2px",
              background: "var(--text-info)",
            }}
          />
          Merchant Core Market
        </span>

        <h1
          style={{
            margin: 0,
            fontSize: bp.lg ? "2.7rem" : "1.85rem",
            lineHeight: 1.05,
            fontWeight: 900,
            letterSpacing: "-0.03em",
            color: "var(--text-primary)",
          }}
        >
          Everything you need,
          <br />
          from{" "}
          <span style={{ color: "var(--text-info)" }}>local merchants</span>.
        </h1>

        <p
          style={{
            margin: 0,
            maxWidth: "34rem",
            fontSize: bp.lg ? ".98rem" : ".88rem",
            lineHeight: 1.55,
            color: "var(--text-secondary)",
          }}
        >
          Browse products, book trusted services and discover shops around you —
          all in one marketplace.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: ".6rem",
            marginTop: bp.lg ? ".35rem" : ".15rem",
          }}
        >
          <button
            className="click"
            onClick={onBrowseProducts}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: ".45rem",
              padding: bp.lg ? ".8rem 1.35rem" : ".65rem 1.1rem",
              borderRadius: "3rem",
              border: "none",
              cursor: "pointer",
              background: "var(--bg-nav-active)",
              color: "var(--bg-surface)",
              fontSize: bp.lg ? ".92rem" : ".85rem",
              fontWeight: 800,
            }}
          >
            Shop products
            <ArrowRight size={16} />
          </button>
          <button
            className="click"
            onClick={onBrowseServices}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: ".45rem",
              padding: bp.lg ? ".8rem 1.35rem" : ".65rem 1.1rem",
              borderRadius: "3rem",
              border: "1px solid var(--border-default)",
              cursor: "pointer",
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
              fontSize: bp.lg ? ".92rem" : ".85rem",
              fontWeight: 800,
            }}
          >
            <Sparkles size={15} color="var(--text-info)" />
            Explore services
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: bp.lg ? "2rem" : "1.25rem",
            marginTop: bp.lg ? ".75rem" : ".35rem",
            paddingTop: bp.lg ? "1rem" : ".7rem",
            borderTop: "1px solid var(--border-default)",
          }}
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              style={{ display: "flex", alignItems: "center", gap: ".5rem" }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: bp.lg ? "2.1rem" : "1.8rem",
                  height: bp.lg ? "2.1rem" : "1.8rem",
                  borderRadius: ".7rem",
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-default)",
                  color: "var(--text-info)",
                  flexShrink: 0,
                }}
              >
                <stat.icon size={bp.lg ? 16 : 14} />
              </span>
              <span style={{ display: "flex", flexDirection: "column" }}>
                <strong
                  style={{
                    fontSize: bp.lg ? "1.05rem" : ".92rem",
                    fontWeight: 900,
                    color: "var(--text-primary)",
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1.1,
                  }}
                >
                  {valueFormater(String(stat.value), 0)}
                </strong>
                <span
                  style={{
                    fontSize: ".68rem",
                    fontWeight: 600,
                    color: "var(--text-muted)",
                    letterSpacing: ".02em",
                  }}
                >
                  {stat.label}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Collage */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: bp.lg ? "1.15fr .85fr" : "repeat(3, minmax(0, 1fr))",
          gridTemplateRows: bp.lg ? "repeat(2, minmax(0, 1fr))" : "1fr",
          gap: bp.lg ? ".7rem" : ".5rem",
          height: bp.lg ? "clamp(260px, 30vw, 360px)" : "7.75rem",
          minWidth: 0,
        }}
      >
        {Array.from({ length: 3 }).map((_, index) => {
          const tile = tiles[index];
          const isLead = bp.lg && index === 0;
          return (
            <div
              key={tile?.src ?? `hero-empty-${index}`}
              style={{
                position: "relative",
                gridRow: isLead ? "span 2" : undefined,
                minWidth: 0,
                minHeight: 0,
                borderRadius: bp.lg ? "1.1rem" : ".85rem",
                overflow: "hidden",
                border: "1px solid var(--border-default)",
                background:
                  "linear-gradient(145deg, var(--bg-nav-active) 0%, var(--text-info) 160%)",
              }}
            >
              {tile?.src ? (
                <GracefulImage src={tile.src} alt={tile.label} eager />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "rgba(255,255,255,.55)",
                  }}
                >
                  <Store size={bp.lg && isLead ? 38 : 22} />
                </div>
              )}

              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: HERO_GRADIENT,
                  pointerEvents: "none",
                }}
              />

              {tile && (
                <div
                  style={{
                    position: "absolute",
                    left: ".6rem",
                    right: ".6rem",
                    bottom: ".55rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: ".28rem",
                    color: "#fff",
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      alignSelf: "flex-start",
                      fontSize: ".58rem",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      letterSpacing: ".06em",
                      padding: ".16rem .45rem",
                      borderRadius: "3rem",
                      background: "rgba(255,255,255,.16)",
                      backdropFilter: "blur(6px)",
                      border: "1px solid rgba(255,255,255,.28)",
                    }}
                  >
                    {tile.tag}
                  </span>
                  {(!bp.lg || isLead) && (
                    <span
                      style={{
                        fontSize: isLead ? ".9rem" : ".72rem",
                        fontWeight: 700,
                        lineHeight: 1.25,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {tile.label}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
