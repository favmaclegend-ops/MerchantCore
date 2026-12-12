import { useStore } from "elk-components";
import { useNavigate } from "react-router-dom";
<<<<<<< HEAD
import { useEffect } from "react";
import { ArrowLeft, Sparkles, Ban } from "lucide-react";
=======
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Sparkles,
  Ban,
  Search,
  LayoutGrid,
  List,
} from "lucide-react";
>>>>>>> origin/recent
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { MarketServiceCard } from "./components/MarketServiceCard";
import { fetchMarketServices, marketServicesStore } from "./servicesStore";
import { marketBasePath } from "./market";

export function ServicesPage() {
  const bp = useBreakpoint();
  const navigate = useNavigate();
  const { items, loading, error } = useStore(marketServicesStore);
<<<<<<< HEAD
=======
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
>>>>>>> origin/recent

  useEffect(() => {
    if (!marketServicesStore.getState().loaded) fetchMarketServices();
  }, []);

<<<<<<< HEAD
  return (
      <div
        style={{
          width: "100%",
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          background: "var(--bg-primary)",
        }}
      >
=======
  const filtered = items.filter((service) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [service.name, service.shop_name, service.description]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "var(--bg-page)",
        boxSizing: "border-box",
        overflowY: "auto",
        overflowX: "hidden",
        WebkitOverflowScrolling: "touch",
      }}
    >
>>>>>>> origin/recent
      <div
        style={{
          position: "sticky",
          top: 0,
<<<<<<< HEAD
          paddingTop: "var(--safe-top)",
          zIndex: 20,
          display: "flex",
          alignItems: "center",
          gap: ".75rem",
=======
          zIndex: 20,
          display: "flex",
          flexDirection: "column",
          gap: ".7rem",
          paddingTop: "var(--safe-top)",
>>>>>>> origin/recent
          paddingBottom: ".85rem",
          paddingLeft: "1rem",
          paddingRight: "1rem",
          borderBottom: "1px solid var(--border-default)",
          background: "var(--bg-nav)",
        }}
      >
<<<<<<< HEAD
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
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
          <Sparkles size={18} color="var(--text-info)" />
          <h1
            style={{
              margin: 0,
              fontSize: "1.05rem",
              fontWeight: 800,
              color: "var(--text-primary)",
            }}
          >
            Services
          </h1>
=======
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".5rem",
              minWidth: 0,
            }}
          >
            <Sparkles size={18} color="var(--text-info)" />
            <h1
              style={{
                margin: 0,
                fontSize: "1.05rem",
                fontWeight: 800,
                color: "var(--text-primary)",
                whiteSpace: "nowrap",
              }}
            >
              Services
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
              {items.length}
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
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
              placeholder="Search services..."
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
        {loading && items.length === 0 ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: ".5rem",
              padding: "4rem 0",
              color: "var(--text-muted)",
              fontSize: ".9rem",
            }}
          >
            <Sparkles size={18} className="spin" /> Loading services...
          </div>
        ) : items.length === 0 ? (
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
              {error ? "Could not load services." : "No services listed yet."}
            </span>
          </div>
<<<<<<< HEAD
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: bp.lg
                ? "repeat(auto-fill, minmax(270px, 1fr))"
                : "repeat(auto-fill, minmax(min(100%, 230px), 1fr))",
              gap: "1rem",
            }}
          >
            {items.map((service) => (
              <div key={service.id} style={{ justifyContent: "center", display: "flex" }}>
                <MarketServiceCard
                  service={service}
                  onClick={() => navigate(`${marketBasePath()}/services/${service.id}`)}
                />
              </div>
=======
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
              No services found for this search.
            </span>
          </div>
        ) : (
          <div
            style={{
              display: layout === "grid" ? "grid" : "flex",
              flexDirection: layout === "list" ? "column" : undefined,
              gridTemplateColumns:
                layout === "grid"
                  ? bp.xxsm
                    ? "1fr"
                    : bp.lg
                      ? "repeat(auto-fill, minmax(260px, 1fr))"
                      : "repeat(2, minmax(0, 1fr))"
                  : undefined,
              gap:
                layout === "list" ? ".7rem" : bp.lg ? "1rem" : ".8rem",
              width: "100%",
              minWidth: 0,
            }}
          >
            {filtered.map((service) => (
              <MarketServiceCard
                key={service.id}
                service={service}
                fluid
                layout={layout}
                onClick={() =>
                  navigate(`${marketBasePath()}/services/${service.id}`)
                }
              />
>>>>>>> origin/recent
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
