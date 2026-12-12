import { useStore } from "elk-components";
import { marketStore } from "../demoMarketStore";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { BILLBOARD_AD_COUNT, useBillboardAds, useBillboardPlayer } from "../billboard";
import { BillboardVideo } from "./BillboardVideo";

/**
 * Full-width billboard banner.
 *
 * On mobile it lives under the market title and stays collapsed until the user
 * pulls down at the top of the page (the pull distance is driven by `pull`).
 * On desktop it is always visible as a full-width promo banner.
 */
export const Bilboards = ({
  hidden,
  pull = 0,
  pulling = false,
}: {
  hidden?: boolean;
  /** Live pull distance (px): while hidden, opens the billboard proportionally
      to track the finger before snapping fully open/closed. */
  pull?: number;
  pulling?: boolean;
}) => {
  const state = useStore(marketStore);
  const advert = state.advert ?? [];
  const billboardAds = useBillboardAds(advert, BILLBOARD_AD_COUNT);
  const { current, next } = useBillboardPlayer(billboardAds);
  const bp = useBreakpoint();

  return (
    <div
      aria-label="Sponsored"
      style={{
        display: "flex",
        flex: "0 0 auto",
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        maxHeight:
          hidden && pull <= 0
            ? "0"
            : hidden
              ? `${pull}px`
              : bp.lg
                ? "17rem"
                : "12rem",
        opacity: hidden ? (pull > 0 ? 0.85 : 0) : 1,
        overflow: "hidden",
        transition: pulling
          ? "none"
          : "max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          minWidth: 0,
          height: bp.lg ? "clamp(180px, 18vw, 260px)" : "11rem",
          borderRadius: bp.lg ? "1.25rem" : "1rem",
          overflow: "hidden",
          boxShadow: "var(--shadow-card)",
          background: "var(--bg-tertiary)",
        }}
      >
        {current ? (
          <BillboardVideo key={current.id} ad={current} onEnded={next} />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "inherit",
              background:
                "linear-gradient(135deg, var(--bg-nav) 0%, var(--bg-tertiary) 100%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: ".75rem",
              border: "1px dashed var(--border-input)",
            }}
          >
            <span style={{ fontSize: "2rem", opacity: 0.4 }}>📢</span>
            <span
              style={{
                color: "var(--text-muted)",
                fontSize: ".9rem",
                fontWeight: 500,
              }}
            >
              No ads available yet
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
