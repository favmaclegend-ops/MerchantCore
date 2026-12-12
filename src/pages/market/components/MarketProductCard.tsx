import { Check, Package, ShoppingCart, Star } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { GracefulImage } from "@/components/GracefulImage";
import { valueFormater } from "../market";
import { getProductRatings } from "../productRatings";
import type { MarketStoreProduct } from "../demoMarketStore";

export type MarketProductCardLayout = "grid" | "list";

export interface MarketProductCardProps {
  product: MarketStoreProduct;
  /** Opens the product details panel. */
  onOpen?: () => void;
  /** Adds the product to the market cart. When omitted the cart button hides. */
  onAddToCart?: () => void;
  /** Briefly swaps the cart icon for a checkmark after adding. */
  added?: boolean;
  /** `grid` renders the portrait tile, `list` renders a wide horizontal row. */
  layout?: MarketProductCardLayout;
}

/**
 * Shared product marketplace card used by both the market landing page and the
 * full products browse page. It is fluid: the parent grid controls its width,
 * so it never overflows its column.
 */
export function MarketProductCard({
  product,
  onOpen,
  onAddToCart,
  added = false,
  layout = "grid",
}: MarketProductCardProps) {
  const bp = useBreakpoint();
  const isList = layout === "list";
  const ratings = getProductRatings(product);
  const rounded = Math.round(ratings.average);

  return (
    <article
      className="click"
      onClick={onOpen}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: isList ? "row" : "column",
        width: "100%",
        minWidth: 0,
        minHeight: isList ? "9rem" : undefined,
        height: isList ? undefined : "100%",
        boxSizing: "border-box",
        borderRadius: "1rem",
        overflow: "hidden",
        cursor: onOpen ? "pointer" : "default",
        background: "var(--bg-surface)",
        border: "1px solid var(--border-default)",
        boxShadow: "var(--shadow-card)",
        contentVisibility: "auto",
        containIntrinsicSize: isList ? "180px" : "340px",
      }}
    >
      <div
        style={{
          position: "relative",
          width: isList ? (bp.sm ? "6.5rem" : "10rem") : "100%",
          aspectRatio: isList ? undefined : "4 / 5",
          alignSelf: isList ? "stretch" : undefined,
          minHeight: isList ? "9rem" : undefined,
          overflow: "hidden",
          background: "var(--bg-tertiary)",
          flexShrink: 0,
        }}
      >
        {product.productImageUrl ? (
          <GracefulImage
            src={product.productImageUrl}
            alt={product.product_name}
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
            }}
          >
            <Package size={30} />
          </div>
        )}

        {!product.inStock && (
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(2, 6, 23, .32)",
              pointerEvents: "none",
            }}
          />
        )}

        <span
          style={{
            position: "absolute",
            top: ".55rem",
            left: ".55rem",
            maxWidth: "calc(100% - 1.1rem)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: ".58rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: ".05em",
            padding: ".22rem .55rem",
            borderRadius: "3rem",
            background: "rgba(2, 6, 23, .58)",
            border: "1px solid rgba(255, 255, 255, .24)",
            color: "#fff",
            backdropFilter: "blur(6px)",
          }}
        >
          {product.category || "Product"}
        </span>

        <span
          style={{
            position: "absolute",
            top: isList ? undefined : ".55rem",
            bottom: isList ? ".55rem" : undefined,
            left: isList ? ".55rem" : undefined,
            right: isList ? undefined : ".55rem",
            fontSize: ".56rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: ".04em",
            padding: ".22rem .5rem",
            borderRadius: "3rem",
            background: product.inStock
              ? "var(--bg-success)"
              : "var(--bg-danger)",
            color: product.inStock
              ? "var(--text-success)"
              : "var(--text-danger)",
            border: `1px solid ${
              product.inStock ? "var(--border-success)" : "var(--border-danger)"
            }`,
          }}
        >
          {product.inStock ? "In stock" : "Sold out"}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: ".3rem",
          padding:
            isList && !bp.sm ? ".85rem 1rem" : ".7rem .8rem .85rem",
          flex: 1,
          minWidth: 0,
        }}
      >
        {product.shop_name && (
          <span
            style={{
              fontSize: ".58rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: ".07em",
              color: "var(--text-info)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {product.shop_name}
          </span>
        )}

        <h3
          style={{
            margin: 0,
            fontSize: ".85rem",
            fontWeight: 700,
            lineHeight: 1.35,
            color: "var(--text-primary)",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            lineClamp: 2,
            overflow: "hidden",
            minHeight: isList ? undefined : "2.3em",
          }}
        >
          {product.product_name}
        </h3>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: ".3rem",
            minWidth: 0,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: ".05rem",
              flexShrink: 0,
              color: "var(--text-warning)",
            }}
          >
            {Array.from({ length: 5 }).map((_, index) => {
              const filled = index < rounded;
              return (
                <Star
                  key={index}
                  size={11}
                  fill={filled ? "currentColor" : "transparent"}
                  color={filled ? "currentColor" : "var(--border-default)"}
                />
              );
            })}
          </span>
          <span
            style={{
              fontSize: ".66rem",
              fontWeight: 600,
              color: "var(--text-muted)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {ratings.count > 0
              ? `${ratings.average.toFixed(1)} (${ratings.count})`
              : "New"}
          </span>
        </div>

        {isList && !bp.sm && product.description && (
          <p
            style={{
              margin: 0,
              fontSize: ".75rem",
              lineHeight: 1.45,
              color: "var(--text-secondary)",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              lineClamp: 2,
              overflow: "hidden",
            }}
          >
            {product.description}
          </p>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: ".4rem",
            marginTop: "auto",
            paddingTop: ".4rem",
            minWidth: 0,
          }}
        >
          <span
            style={{
              fontSize: ".92rem",
              fontWeight: 900,
              color: "var(--text-primary)",
              fontVariantNumeric: "tabular-nums",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            NLE{valueFormater(product.product_price)}
          </span>

          {onAddToCart && (
            <button
              type="button"
              className="click"
              onClick={(event) => {
                event.stopPropagation();
                onAddToCart();
              }}
              disabled={!product.inStock}
              aria-label={`Add ${product.product_name} to cart`}
              title={product.inStock ? "Add to cart" : "Sold out"}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "2rem",
                height: "2rem",
                flexShrink: 0,
                borderRadius: "50%",
                border: "none",
                cursor: product.inStock ? "pointer" : "not-allowed",
                background: added
                  ? "var(--bg-success)"
                  : "var(--bg-nav-active)",
                color: added ? "var(--text-success)" : "var(--bg-surface)",
                boxShadow: added ? "none" : "var(--shadow-card)",
                opacity: product.inStock ? 1 : 0.45,
              }}
            >
              {added ? <Check size={15} /> : <ShoppingCart size={14} />}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
