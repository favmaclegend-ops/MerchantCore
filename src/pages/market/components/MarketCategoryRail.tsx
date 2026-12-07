import { LayoutGrid, Package, Sparkles, Store } from "lucide-react";
import { useBreakpoint } from "@/hooks/useBreakpoint";

export type MarketJumpTarget = "top" | "products" | "services" | "shops";

interface MarketCategoryRailProps {
  categories: string[];
  showShops?: boolean;
  onJump: (target: MarketJumpTarget) => void;
  onCategory: (category: string) => void;
}

const chipBase: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: ".35rem",
  flex: "0 0 auto",
  padding: ".5rem .95rem",
  borderRadius: "3rem",
  border: "1px solid var(--border-default)",
  background: "var(--bg-surface)",
  color: "var(--text-secondary)",
  fontSize: ".8rem",
  fontWeight: 700,
  whiteSpace: "nowrap",
  cursor: "pointer",
  transition: "background .2s ease, color .2s ease, border-color .2s ease",
};

const activeChip: React.CSSProperties = {
  ...chipBase,
  background: "var(--bg-nav-active)",
  borderColor: "var(--bg-nav-active)",
  color: "var(--bg-surface)",
};

export function MarketCategoryRail({
  categories,
  showShops = true,
  onJump,
  onCategory,
}: MarketCategoryRailProps) {
  const bp = useBreakpoint();

  const quickLinks: Array<{
    target: MarketJumpTarget;
    label: string;
    icon: typeof Package;
  }> = [
    { target: "top", label: "All", icon: LayoutGrid },
    { target: "products", label: "Products", icon: Package },
    { target: "services", label: "Services", icon: Sparkles },
    ...(showShops
      ? [{ target: "shops" as MarketJumpTarget, label: "Top shops", icon: Store }]
      : []),
  ];

  // Keep "All" plus real categories, removing duplicates and the placeholder
  // "All" entry so the rail never shows the same label twice.
  const productCategories = categories.filter(
    (category) => category && category.toLowerCase() !== "all",
  );

  return (
    <nav
      aria-label="Browse the market"
      style={{
        display: "flex",
        alignItems: "center",
        gap: ".5rem",
        width: "100%",
        minWidth: 0,
        overflowX: "auto",
        overflowY: "hidden",
        padding: bp.lg ? ".1rem 0" : ".1rem 0 .15rem",
        scrollbarWidth: "none",
        WebkitOverflowScrolling: "touch",
      }}
    >
      {quickLinks.map((link) => (
        <button
          key={link.target}
          className="click"
          onClick={() => onJump(link.target)}
          style={link.target === "top" ? activeChip : chipBase}
        >
          <link.icon size={14} />
          {link.label}
        </button>
      ))}

      {productCategories.length > 0 && (
        <span
          aria-hidden="true"
          style={{
            flex: "0 0 auto",
            width: "1px",
            height: "1.4rem",
            margin: "0 .15rem",
            background: "var(--border-default)",
          }}
        />
      )}

      {productCategories.map((category) => (
        <button
          key={category}
          className="click"
          onClick={() => onCategory(category)}
          style={chipBase}
        >
          {category}
        </button>
      ))}
    </nav>
  );
}
