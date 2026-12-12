import { useStore } from "elk-components";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
<<<<<<< HEAD
import { Sparkles, ChevronRight } from "lucide-react";
=======
import { Sparkles, ArrowRight } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
>>>>>>> origin/recent
import { MarketServiceCard } from "./MarketServiceCard";
import { fetchMarketServices, marketServicesStore } from "../servicesStore";
import { marketBasePath } from "../market";

<<<<<<< HEAD

=======
>>>>>>> origin/recent
export const SERVICES_PANEL_MAX = 6;

export function ServicesSection() {
  const navigate = useNavigate();
<<<<<<< HEAD
=======
  const bp = useBreakpoint();
>>>>>>> origin/recent
  const { items, loading, loaded } = useStore(marketServicesStore);

  useEffect(() => {
    if (!loaded) fetchMarketServices();
  }, [loaded]);

  if (!loading && !loaded && items.length === 0) return null;
  if (items.length === 0) return null;

  const visible = items.slice(0, SERVICES_PANEL_MAX);
  const total = items.length;
<<<<<<< HEAD
=======
  const goToServices = () => navigate(`${marketBasePath()}/services`);
>>>>>>> origin/recent

  return (
    <section
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
<<<<<<< HEAD
        gap: ".6rem",
        padding: "1rem 0",
=======
        gap: "1rem",
        padding: "0",
>>>>>>> origin/recent
      }}
    >
      <div
        style={{
          display: "flex",
<<<<<<< HEAD
          alignItems: "center",
          justifyContent: "space-between",
          gap: ".5rem",
          padding: "0 1rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
          <Sparkles size={18} color="var(--text-info)" />
          <h2
            style={{
              margin: 0,
              fontSize: "1rem",
              fontWeight: 800,
=======
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: ".75rem",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: ".2rem", minWidth: 0 }}>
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
            <Sparkles size={13} />
            Book & hire
          </span>
          <h2
            style={{
              margin: 0,
              fontSize: "1.15rem",
              fontWeight: 900,
              letterSpacing: "-0.02em",
>>>>>>> origin/recent
              color: "var(--text-primary)",
            }}
          >
            Services
<<<<<<< HEAD
          </h2>
        </div>
        {total > SERVICES_PANEL_MAX && (
          <button
            className="click"
            onClick={() => navigate(`${marketBasePath()}/services`)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".2rem",
              padding: ".35rem .7rem",
              borderRadius: "3rem",
              cursor: "pointer",
              border: "1px solid var(--border-info)",
              background: "var(--bg-nav)",
              color: "var(--text-info)",
              fontSize: ".78rem",
              fontWeight: 700,
            }}
          >
            Explore More
            <ChevronRight size={14} />
          </button>
        )}
      </div>

      <div
        style={{
          display: "flex",
          gap: ".85rem",
          overflowX: "auto",
          scrollSnapType: "x proximity",
          padding: "0 1rem .5rem",
          scrollPaddingLeft: "1rem",
          WebkitOverflowScrolling: "touch",
       
        }}
      >
        {visible.map((service) => (
          <div
            key={service.id}
            style={{
              scrollSnapAlign: "start",
              flexShrink: 0,
              contentVisibility: "auto",
              containIntrinsicSize: "270px",
              boxShadow: '0 5px 5px var(--hover-bx-sh)',
              borderRadius: '1rem'
              
              
            }}
          >
            <MarketServiceCard
              service={service}
              onClick={() => navigate(`${marketBasePath()}/services/${service.id}`)}
            />
          </div>
        ))}
        {total > SERVICES_PANEL_MAX && (
          <button
            className="click"
            onClick={() => navigate(`${marketBasePath()}/services`)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: ".5rem",
              minWidth: "150px",
              width: "150px",
              borderRadius: "1rem",
              cursor: "pointer",
              border: "1px dashed var(--border-info)",
              background: "var(--bg-surface)",
              color: "var(--text-info)",
              fontSize: ".85rem",
              fontWeight: 700,
              alignSelf: "stretch",
            }}
          >
            <Sparkles size={22} />
            Explore all services
          </button>
        )}
      </div>
=======
            <span
              style={{
                marginLeft: ".5rem",
                fontSize: ".72rem",
                fontWeight: 700,
                color: "var(--text-muted)",
                verticalAlign: "middle",
              }}
            >
              {total}
            </span>
          </h2>
          <span style={{ fontSize: ".78rem", color: "var(--text-muted)" }}>
            Trusted professionals around you
          </span>
        </div>

        <button
          className="click"
          onClick={goToServices}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: ".25rem",
            flexShrink: 0,
            padding: ".45rem .85rem",
            borderRadius: "3rem",
            border: "1px solid var(--border-default)",
            background: "var(--bg-surface)",
            color: "var(--text-primary)",
            fontSize: ".76rem",
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Explore more
          <ArrowRight size={14} />
        </button>
      </div>

      {bp.lg ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "1rem",
          }}
        >
          {visible.map((service) => (
            <MarketServiceCard
              key={service.id}
              service={service}
              fluid
              onClick={() => navigate(`${marketBasePath()}/services/${service.id}`)}
            />
          ))}
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            gap: ".85rem",
            overflowX: "auto",
            scrollSnapType: "x proximity",
            padding: "0 0 .5rem",
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
          }}
        >
          {visible.map((service) => (
            <div
              key={service.id}
              style={{
                scrollSnapAlign: "start",
                flexShrink: 0,
                contentVisibility: "auto",
                containIntrinsicSize: "270px",
              }}
            >
              <MarketServiceCard
                service={service}
                onClick={() => navigate(`${marketBasePath()}/services/${service.id}`)}
              />
            </div>
          ))}
          {total > SERVICES_PANEL_MAX && (
            <button
              className="click"
              onClick={goToServices}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: ".5rem",
                minWidth: "150px",
                width: "150px",
                borderRadius: "1rem",
                cursor: "pointer",
                border: "1px dashed var(--border-default)",
                background: "var(--bg-surface)",
                color: "var(--text-info)",
                fontSize: ".85rem",
                fontWeight: 700,
                alignSelf: "stretch",
              }}
            >
              <Sparkles size={22} />
              Explore all services
            </button>
          )}
        </div>
      )}
>>>>>>> origin/recent
    </section>
  );
}
