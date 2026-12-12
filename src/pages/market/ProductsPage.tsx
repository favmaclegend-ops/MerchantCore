import { useState } from "react";
import { useStore } from "elk-components";
<<<<<<< HEAD
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Package, Ban, Search, ShoppingCart, Star } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { marketStore } from "./demoMarketStore";
import type { MarketStoreProduct } from "./demoMarketStore";
import { valueFormater } from "./market";
import { getProductRatingFigure } from "./productRatings";
import { addToMarketCart } from "./cart";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ProductInfoPanel } from "./components/ProductInfoPanel";
import { GracefulImage } from "@/components/GracefulImage";
=======
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Package, Ban, Search, LayoutGrid, List } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { marketStore } from "./demoMarketStore";
import type { MarketStoreProduct } from "./demoMarketStore";
import { addToMarketCart } from "./cart";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { MarketProductCard } from "./components/MarketProductCard";
import { ProductInfoPanel } from "./components/ProductInfoPanel";
>>>>>>> origin/recent

export function ProductsPage() {
  const bp = useBreakpoint();
  const navigate = useNavigate();
<<<<<<< HEAD
  const { requireAuth } = useRequireAuth();
  const { products, catergories } = useStore(marketStore);
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState(0);
  const [selectedProduct, setSelectedProduct] =
    useState<MarketStoreProduct | null>(null);

  const categories = catergories ?? ["All"];

  const handleAddToCart = (product: MarketStoreProduct) => {
    if (!requireAuth()) return;
    addToMarketCart(product);
=======
  const [searchParams, setSearchParams] = useSearchParams();
  const { requireAuth } = useRequireAuth();
  const { products, catergories } = useStore(marketStore);
  const [query, setQuery] = useState("");
  const [selectedProduct, setSelectedProduct] =
    useState<MarketStoreProduct | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const categories = catergories ?? ["All"];

  // Deep links from the market landing page can preselect a category. Derive
  // the active chip from the URL so no effect/setState round-trip is needed.
  const categoryParam = searchParams.get("category");
  const paramIndex = categoryParam ? categories.indexOf(categoryParam) : -1;
  const activeCat = paramIndex >= 0 ? paramIndex : 0;

  const selectCategory = (idx: number) => {
    const next = new URLSearchParams(searchParams);
    if (idx === 0) next.delete("category");
    else next.set("category", categories[idx]);
    setSearchParams(next, { replace: true });
  };

  const handleAddToCart = (product: MarketStoreProduct) => {
    if (!product.inStock || !requireAuth()) return;
    addToMarketCart(product);
    setAddedId(product.product_id);
    window.setTimeout(() => {
      setAddedId((current) =>
        current === product.product_id ? null : current,
      );
    }, 1200);
>>>>>>> origin/recent
  };

  const baseProducts =
    categories[activeCat] === "All"
      ? products
      : products.filter((p) => p.category === categories[activeCat]);

  const filtered =
    query.trim() === ""
      ? baseProducts
      : baseProducts.filter(
          (p) =>
            p.product_name.toLowerCase().includes(query.toLowerCase()) ||
            p.category.toLowerCase().includes(query.toLowerCase()),
        );

  return (
    <div
      style={{
        width: "100%",
<<<<<<< HEAD
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-primary)",
=======
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-page)",
        boxSizing: "border-box",
        overflowY: "auto",
        overflowX: "hidden",
        WebkitOverflowScrolling: "touch",
>>>>>>> origin/recent
      }}
    >
      <div
        style={{
          position: "sticky",
          top: 0,
          paddingTop: "var(--safe-top)",
          zIndex: 20,
          display: "flex",
          flexDirection: "column",
          gap: ".7rem",
          paddingBottom: ".85rem",
          paddingLeft: "1rem",
          paddingRight: "1rem",
          borderBottom: "1px solid var(--border-default)",
          background: "var(--bg-nav)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: ".75rem",
            width: "100%",
          }}
        >
          <button
            className="click"
            onClick={() => navigate(-1)}
            aria-label="Back"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: ".4rem",
              borderRadius: "50%",
              cursor: "pointer",
              background: "var(--bg-secondary)",
              border: "1px solid var(--border-default)",
              flexShrink: 0,
            }}
          >
            <ArrowLeft size={18} />
          </button>
<<<<<<< HEAD
          <div style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
=======
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".5rem",
              minWidth: 0,
            }}
          >
>>>>>>> origin/recent
            <Package size={18} color="var(--text-info)" />
            <h1
              style={{
                margin: 0,
                fontSize: "1.05rem",
                fontWeight: 800,
                color: "var(--text-primary)",
                whiteSpace: "nowrap",
              }}
            >
              Products
            </h1>
            <span
              style={{
                fontSize: ".75rem",
                fontWeight: 600,
                padding: ".15rem .5rem",
                borderRadius: "3rem",
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-default)",
                color: "var(--text-muted)",
              }}
            >
              {products.length}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
<<<<<<< HEAD
            alignItems: "center",
            gap: ".5rem",
            width: "100%",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-default)",
            borderRadius: ".75rem",
            padding: ".55rem .75rem",
          }}
        >
          <Search size={16} color="var(--text-muted)" />
          <input
            placeholder="Search products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: ".85rem",
            }}
          />
=======
            alignItems: "stretch",
            gap: ".5rem",
            width: "100%",
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".5rem",
              flex: 1,
              minWidth: 0,
              boxSizing: "border-box",
              background: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: ".75rem",
              padding: ".55rem .75rem",
            }}
          >
            <Search size={16} color="var(--text-muted)" />
            <input
              placeholder="Search products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                outline: "none",
                background: "transparent",
                color: "var(--text-primary)",
                fontSize: ".85rem",
              }}
            />
          </div>

          <button
            type="button"
            className="click"
            onClick={() =>
              setLayout((current) => (current === "grid" ? "list" : "grid"))
            }
            aria-label={
              layout === "grid" ? "Switch to list view" : "Switch to grid view"
            }
            title={
              layout === "grid" ? "Switch to list view" : "Switch to grid view"
            }
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "2.6rem",
              flexShrink: 0,
              borderRadius: ".75rem",
              border: "1px solid var(--border-default)",
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
              cursor: "pointer",
            }}
          >
            {layout === "grid" ? <List size={18} /> : <LayoutGrid size={18} />}
          </button>
>>>>>>> origin/recent
        </div>

        {categories.length > 1 && (
          <div
            style={{
              display: "flex",
              gap: ".5rem",
              alignItems: "center",
              width: "100%",
              overflowX: "auto",
              scrollbarWidth: "none",
            }}
          >
            {categories.map((cat, idx) => (
              <button
                key={idx}
                style={{
                  padding: ".4rem .85rem",
                  borderRadius: "2rem",
                  border: "1px solid var(--border-default)",
                  flex: "0 0 auto",
                  cursor: "pointer",
                  fontSize: ".8rem",
                  fontWeight: 500,
                  background:
                    activeCat == idx ? "var(--bg-nav-active)" : "transparent",
                  color:
                    activeCat == idx ? "var(--bg-surface)" : "var(--text-primary)",
                  transition: "background .3s ease, color .3s ease",
                }}
<<<<<<< HEAD
                onClick={() => setActiveCat(idx)}
=======
                onClick={() => selectCategory(idx)}
>>>>>>> origin/recent
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          flex: 1,
          width: "100%",
          maxWidth: "1100px",
          margin: "0 auto",
<<<<<<< HEAD
          padding: bp.lg ? "1.5rem 1rem" : "1rem",
=======
          padding: bp.lg
            ? "1.5rem 1rem 2.5rem"
            : "1rem 1rem calc(6.5rem + var(--safe-bottom))",
          boxSizing: "border-box",
>>>>>>> origin/recent
        }}
      >
        {products.length === 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: ".5rem",
              padding: "4rem 0",
              color: "var(--text-muted)",
            }}
          >
            <Ban size={28} color="var(--text-placeholder)" />
            <span style={{ fontSize: ".9rem" }}>No products listed yet.</span>
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: ".5rem",
              padding: "4rem 0",
              color: "var(--text-muted)",
            }}
          >
            <Ban size={28} color="var(--text-placeholder)" />
            <span style={{ fontSize: ".9rem" }}>
              No products found for this search or category.
            </span>
          </div>
        ) : (
          <div
            style={{
<<<<<<< HEAD
              display: "grid",
              gridTemplateColumns: bp.lg
                ? "repeat(auto-fill, minmax(220px, 1fr))"
                : "repeat(auto-fill, minmax(min(100%, 160px), 1fr))",
              gap: bp.lg ? "1rem" : ".75rem",
            }}
          >
            {filtered.map((product) => {
              const rating = parseFloat(getProductRatingFigure(product) || "0") || 0;
              return (
                <div
                  key={product.product_id}
                  className="click"
                  onClick={() => setSelectedProduct(product)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    width: "100%",
                    contentVisibility: "auto",
                    containIntrinsicSize: "250px",
                    padding: "1rem",
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-default)",
                    borderRadius: "1rem",
                    boxShadow: "var(--shadow-card)",
                    gap: ".5rem",
                    minWidth: "0",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      borderRadius: ".75rem",
                      height: "8rem",
                      background:
                        "linear-gradient(135deg, var(--bg-tertiary), var(--bg-secondary))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <GracefulImage
                      src={product.productImageUrl}
                      alt={product.product_name}
                    />
                    <span
                      style={{
                        position: "absolute",
                        top: ".5rem",
                        left: ".5rem",
                        fontSize: ".7rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: ".04em",
                        padding: ".2rem .6rem",
                        borderRadius: "3rem",
                        background: product.inStock
                          ? "var(--bg-success)"
                          : "var(--bg-danger)",
                        color: product.inStock
                          ? "var(--text-success)"
                          : "var(--text-danger)",
                      }}
                    >
                      {product.inStock ? "In stock" : "Sold out"}
                    </span>
                  </div>

                  <div style={{ minWidth: "0" }}>
                    <h2
                      style={{
                        margin: 0,
                        fontSize: "1rem",
                        fontWeight: "bolder",
                        color: "var(--text-primary)",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        overflow: "hidden",
                      }}
                    >
                      {product.product_name}
                    </h2>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "1rem",
                        marginTop: ".25rem",
                      }}
                    >
                      <strong
                        style={{
                          fontSize: "1rem",
                          color: "var(--text-primary)",
                        }}
                      >
                        NLE{valueFormater(product.product_price)}
                      </strong>
                      <strong
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: ".2rem",
                          color: "var(--text-warning)",
                          fontSize: ".85rem",
                          marginInlineStart: "auto",
                        }}
                      >
                        <Star size={14} fill="currentColor" />
                        {rating.toFixed(1)}
                      </strong>
                    </div>
                  </div>

                  <button
                    className="click"
                    disabled={!product.inStock}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddToCart(product);
                    }}
                    style={{
                      width: "100%",
                      padding: ".6rem",
                      borderRadius: ".75rem",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: ".5rem",
                      cursor: product.inStock ? "pointer" : "not-allowed",
                      background: product.inStock
                        ? "var(--bg-nav-active)"
                        : "var(--text-placeholder)",
                      border: "none",
                      opacity: product.inStock ? 1 : 0.5,
                    }}
                  >
                    <ShoppingCart size={16} color="var(--bg-surface)" />
                    <span style={{ color: "var(--bg-surface)", fontWeight: 600 }}>
                      Add to Cart
                    </span>
                  </button>
                </div>
              );
            })}
=======
              display: layout === "grid" ? "grid" : "flex",
              flexDirection: layout === "list" ? "column" : undefined,
              gridTemplateColumns:
                layout === "grid"
                  ? bp.xxsm
                    ? "1fr"
                    : bp.lg
                      ? "repeat(auto-fill, minmax(220px, 1fr))"
                      : "repeat(2, minmax(0, 1fr))"
                  : undefined,
              gap:
                layout === "list" ? ".7rem" : bp.lg ? "1rem" : ".8rem",
              width: "100%",
              minWidth: 0,
            }}
          >
            {filtered.map((product) => (
              <MarketProductCard
                key={product.product_id}
                product={product}
                layout={layout}
                onOpen={() => setSelectedProduct(product)}
                onAddToCart={() => handleAddToCart(product)}
                added={addedId === product.product_id}
              />
            ))}
>>>>>>> origin/recent
          </div>
        )}
      </div>

      {selectedProduct && (
        <ProductInfoPanel
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}