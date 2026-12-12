import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  CheckCircle2,
  Circle,
  Loader2,
  Send,
  Sparkles,
  X,
  AlertCircle,
  ShoppingCart,
  PackagePlus,
  RotateCcw,
  GripHorizontal,
  Copy,
  Check,
} from "lucide-react";
import { useStore } from "elk-components";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Authcontext } from "@/context/auth_context";
import { getOrgSession } from "@/data/organisations";
import { getOwnerKey } from "../marketUpload";
import { GracefulImage } from "@/components/GracefulImage";
import { valueFormater } from "../market";
import {
  assistantStore,
  closeAssistant,
  resetAssistant,
  type AssistantMessage,
} from "./assistantStore";
import { runAssistantCommand, confirmPendingAction } from "./assistantEngine";

const SUGGESTIONS = [
  "Summarize my dashboard",
  "What stock is low?",
  "What is in my cart?",
  "Find latest phone items",
  "Get all products from VR store",
];

function StepIcon({ status }: { status: "pending" | "running" | "done" | "error" }) {
  if (status === "running") return <Loader2 size={14} className="spin" style={{ color: "var(--text-info)" }} />;
  if (status === "done") return <CheckCircle2 size={14} style={{ color: "var(--text-success)" }} />;
  if (status === "error") return <AlertCircle size={14} style={{ color: "var(--text-danger)" }} />;
  return <Circle size={14} style={{ color: "var(--text-placeholder)" }} />;
}

function CopyButton({ text, dark }: { text: string; dark?: boolean }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for browsers without the async clipboard API (or insecure contexts).
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
      } catch {
        // Ignore: nothing else we can do if the browser blocks copying.
      }
      document.body.removeChild(area);
    }
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      className="click"
      onClick={() => void copy()}
      title={copied ? "Copied" : "Copy text"}
      aria-label={copied ? "Copied" : "Copy text"}
      style={{
        display: "inline-flex", alignItems: "center", gap: ".25rem",
        padding: ".2rem .42rem", borderRadius: ".45rem",
        border: `1px solid ${dark ? "rgba(255,255,255,.28)" : "var(--border-default)"}`,
        background: dark ? "rgba(255,255,255,.14)" : "var(--bg-page)",
        color: dark ? "inherit" : "var(--text-muted)",
        fontSize: ".62rem", fontWeight: 700, cursor: "pointer", flexShrink: 0,
        lineHeight: 1,
      }}
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function MessageBubble({
  msg,
  onAction,
  onSuggestion,
}: {
  msg: AssistantMessage;
  onAction: (fn: () => void) => void;
  onSuggestion: (text: string) => void;
}) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", width: "100%" }}>
      <div
        style={{
          maxWidth: isUser ? "82%" : "92%",
          padding: ".75rem .9rem",
          borderRadius: isUser ? "1rem 1rem .25rem 1rem" : "1rem 1rem 1rem .25rem",
          background: isUser ? "var(--bg-nav-active)" : "var(--bg-surface)",
          color: isUser ? "var(--bg-surface)" : "var(--text-primary)",
          border: isUser ? "none" : "none",
          boxShadow: isUser ? "var(--shadow-card)" : "none",
        }}
      >
        {!isUser && (
          <div style={{ display: "flex", alignItems: "center", gap: ".4rem", marginBottom: ".35rem", fontSize: ".68rem", fontWeight: 800, color: "var(--text-info)", textTransform: "uppercase", letterSpacing: ".06em" }}>
            <Sparkles size={12} /> Assistant
          </div>
        )}

        {/* Steps/progress first (sequential live updates), then the response text */}
        {!isUser && msg.steps && msg.steps.length > 0 && (
          <div style={{ marginBottom: msg.text ? ".7rem" : 0, display: "flex", flexDirection: "column", gap: ".45rem" }}>
            {msg.steps.map((step) => (
              <div key={step.id} style={{ display: "flex", alignItems: "flex-start", gap: ".5rem", fontSize: ".75rem", color: step.status === "running" ? "var(--text-primary)" : "var(--text-muted)" }}>
                <span style={{ marginTop: ".1rem", flexShrink: 0 }}><StepIcon status={step.status} /></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ fontWeight: step.status === "running" ? 700 : 500 }}>{step.label}</span>
                  {step.detail && <span style={{ display: "block", fontSize: ".7rem", color: "var(--text-muted)", marginTop: ".1rem" }}>{step.detail}</span>}
                </span>
              </div>
            ))}
          </div>
        )}

        {(msg.text || isUser) && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: ".5rem" }}>
            <div style={{ flex: 1, minWidth: 0, fontSize: ".84rem", lineHeight: 1.55, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{msg.text || (isUser ? "" : " ")}</div>
            {msg.text ? <CopyButton text={msg.text} dark={isUser} /> : null}
          </div>
        )}

        {/* Keep user messages unchanged; assistant steps are rendered above */}
        {isUser && msg.steps && msg.steps.length > 0 && (
          <div style={{ marginTop: ".7rem", display: "flex", flexDirection: "column", gap: ".45rem" }}>
            {msg.steps.map((step) => (
              <div key={step.id} style={{ display: "flex", alignItems: "flex-start", gap: ".5rem", fontSize: ".75rem", color: step.status === "running" ? "var(--text-primary)" : "var(--text-muted)" }}>
                <span style={{ marginTop: ".1rem", flexShrink: 0 }}><StepIcon status={step.status} /></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ fontWeight: step.status === "running" ? 700 : 500 }}>{step.label}</span>
                  {step.detail && <span style={{ display: "block", fontSize: ".7rem", color: "var(--text-muted)", marginTop: ".1rem" }}>{step.detail}</span>}
                </span>
              </div>
            ))}
          </div>
        )}

        {msg.products && msg.products.length > 0 && (
          <div style={{ marginTop: ".75rem", display: "flex", flexDirection: "column", gap: ".5rem" }}>
            {msg.products.map((p) => (
              <div key={p.product_id} style={{ display: "flex", gap: ".6rem", alignItems: "center", padding: ".45rem", borderRadius: ".7rem", background: "var(--bg-page)", border: "1px solid var(--border-default)", minWidth: 0 }}>
                <div style={{ width: "2.6rem", height: "2.6rem", borderRadius: ".5rem", overflow: "hidden", background: "var(--bg-tertiary)", flexShrink: 0 }}>
                  {p.productImageUrl ? <GracefulImage src={p.productImageUrl} alt={p.product_name} /> : <div style={{ width: "100%", height: "100%" }} />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: ".76rem", fontWeight: 700, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.product_name}</div>
                  <div style={{ fontSize: ".67rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.shop_name}{p.category ? ` · ${p.category}` : ""}</div>
                </div>
                <div style={{ fontSize: ".74rem", fontWeight: 800, color: "var(--text-primary)", flexShrink: 0 }}>NLE{valueFormater(p.product_price)}</div>
              </div>
            ))}
          </div>
        )}

        {msg.services && msg.services.length > 0 && (
          <div style={{ marginTop: ".75rem", display: "flex", flexDirection: "column", gap: ".5rem" }}>
            {msg.services.map((service) => (
              <div key={service.id} style={{ display: "flex", gap: ".6rem", alignItems: "center", padding: ".45rem", borderRadius: ".7rem", background: "var(--bg-page)", border: "1px solid var(--border-default)", minWidth: 0 }}>
                <div style={{ width: "2.6rem", height: "2.6rem", borderRadius: ".5rem", overflow: "hidden", background: "var(--bg-tertiary)", flexShrink: 0 }}>
                  {service.image_url ? <GracefulImage src={service.image_url} alt={service.name} /> : <div style={{ width: "100%", height: "100%" }} />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: ".76rem", fontWeight: 700, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{service.name}</div>
                  <div style={{ fontSize: ".67rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{service.shop_name}{service.rating ? ` · ★ ${service.rating}` : ""}</div>
                </div>
                <div style={{ fontSize: ".74rem", fontWeight: 800, color: "var(--text-primary)", flexShrink: 0 }}>NLE{valueFormater(String(service.price))}</div>
              </div>
            ))}
          </div>
        )}

        {msg.suggestions && msg.suggestions.length > 0 && (
          <div style={{ marginTop: ".7rem", display: "flex", flexWrap: "wrap", gap: ".4rem" }}>
            {msg.suggestions.map((suggestion) => (
              <button
                key={`${msg.id}-suggestion-${suggestion}`}
                className="click"
                onClick={() => onSuggestion(suggestion)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: ".3rem",
                  padding: ".38rem .65rem", borderRadius: "3rem",
                  border: "1px dashed var(--border-default)", background: "var(--bg-page)",
                  color: "var(--text-secondary)", fontSize: ".68rem", fontWeight: 600, cursor: "pointer",
                }}
              >
                <Sparkles size={11} /> {suggestion}
              </button>
            ))}
          </div>
        )}

        {msg.confirmation && msg.confirmation.status === "pending" && (
          <div style={{ marginTop: ".8rem", display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
            <button
              className="click"
              onClick={() => onAction(() => { (window as Window & { __merchantcoreConfirmAssistantAction?: (confirmed: boolean) => void }).__merchantcoreConfirmAssistantAction?.(true); })}
              style={{
                padding: ".48rem .85rem", borderRadius: ".7rem", border: "none",
                background: msg.confirmation.danger ? "var(--text-danger, #dc2626)" : "var(--bg-nav-active)",
                color: "#fff", fontSize: ".72rem", fontWeight: 800, cursor: "pointer",
              }}
            >
              {msg.confirmation.confirmLabel}
            </button>
            <button
              className="click"
              onClick={() => onAction(() => { (window as Window & { __merchantcoreConfirmAssistantAction?: (confirmed: boolean) => void }).__merchantcoreConfirmAssistantAction?.(false); })}
              style={{
                padding: ".48rem .85rem", borderRadius: ".7rem",
                border: "1px solid var(--border-default)", background: "var(--bg-surface)",
                color: "var(--text-primary)", fontSize: ".72rem", fontWeight: 700, cursor: "pointer",
              }}
            >
              {msg.confirmation.cancelLabel}
            </button>
          </div>
        )}
        {msg.confirmation && msg.confirmation.status !== "pending" && (
          <div style={{ marginTop: ".65rem", fontSize: ".7rem", fontWeight: 700, color: msg.confirmation.status === "confirmed" ? "var(--text-success)" : "var(--text-muted)" }}>
            {msg.confirmation.status === "confirmed" ? "Confirmed." : "Cancelled."}
          </div>
        )}

        {msg.actions && msg.actions.length > 0 && (
          <div style={{ marginTop: ".75rem", display: "flex", flexWrap: "wrap", gap: ".4rem" }}>
            {msg.actions.map((action, i) => (
              <button
                key={`${msg.id}-action-${i}`}
                className="click"
                onClick={() => onAction(action.onClick)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: ".3rem",
                  padding: ".42rem .7rem", borderRadius: "3rem",
                  border: "1px solid var(--border-default)", background: "var(--bg-surface)",
                  color: "var(--text-primary)", fontSize: ".7rem", fontWeight: 700, cursor: "pointer",
                }}
              >
                {action.label.toLowerCase().includes("inventory") ? <PackagePlus size={12} /> : action.label.toLowerCase().includes("cart") ? <ShoppingCart size={12} /> : <Sparkles size={12} />}
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AIAssistant() {
  const { open, busy, messages } = useStore(assistantStore);
  const bp = useBreakpoint();
  const navigate = useNavigate();
  const { requireAuth } = useRequireAuth();
  const { user, orgUser, orgName } = useContext(Authcontext);
  const orgSession = getOrgSession();
  const ownerKey = getOwnerKey(user, orgUser, orgSession?.orgId ?? null);
  const isOrgMember = !!orgUser;
  const isLoggedIn = !!user || !!orgUser;

  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // desktop draggable/resizable window state
  const [pos, setPos] = useState({ x: 24, y: 80 });
  const dragRef = useRef<{ dragging: boolean; ox: number; oy: number; sx: number; sy: number } | null>(null);
  const [size, setSize] = useState({ w: 420, h: 640 });
  const resizeRef = useRef<{ resizing: boolean; ow: number; oh: number; sx: number; sy: number } | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 120);
      setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }), 80);
    }
  }, [open]);

  const lastMessage = messages[messages.length - 1];
  const lastMessageText = lastMessage?.text;
  const lastMessageSteps = lastMessage?.steps;
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, lastMessageText, lastMessageSteps]);

  const ctx = useMemo(() => ({
    ownerKey,
    isOrgMember,
    isLoggedIn,
    navigate: (path: string) => { navigate(path); },
    requireAuth,
    userName: user?.full_name || orgUser?.name,
    userEmail: user?.email || orgUser?.email,
    orgName: orgName || orgSession?.orgName,
    orgRole: orgUser?.role,
  }), [ownerKey, isOrgMember, isLoggedIn, navigate, requireAuth, user, orgUser, orgName, orgSession?.orgName]);

  const send = async (value?: string) => {
    const text = (value ?? input).trim();
    if (!text || busy) return;
    setInput("");
    await runAssistantCommand(text, ctx);
  };

  useEffect(() => {
    const w = window as Window & { __merchantcoreConfirmAssistantAction?: (confirmed: boolean) => void };
    w.__merchantcoreConfirmAssistantAction = (confirmed: boolean) => { void confirmPendingAction(confirmed, ctx); };
    return () => { delete w.__merchantcoreConfirmAssistantAction; };
  }, [ctx]);

  const onDragStart = (e: React.PointerEvent) => {
    if (!bp.lg) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { dragging: true, ox: pos.x, oy: pos.y, sx: e.clientX, sy: e.clientY };
  };
  const onDragMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d?.dragging) return;
    // Panel is positioned via right/bottom, so deltas are inverted.
    const nx = Math.max(8, Math.min(window.innerWidth - 120, d.ox - (e.clientX - d.sx)));
    const ny = Math.max(8, Math.min(window.innerHeight - 120, d.oy - (e.clientY - d.sy)));
    setPos({ x: nx, y: ny });
  };
  const onDragEnd = () => { if (dragRef.current) dragRef.current.dragging = false; };

  const onResizeStart = (e: React.PointerEvent) => {
    if (!bp.lg) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    resizeRef.current = { resizing: true, ow: size.w, oh: size.h, sx: e.clientX, sy: e.clientY };
  };
  const onResizeMove = (e: React.PointerEvent) => {
    const r = resizeRef.current;
    if (!r?.resizing) return;
    const maxW = Math.max(320, Math.min(window.innerWidth - pos.x - 8, window.innerWidth - 32));
    const maxH = Math.max(380, Math.min(window.innerHeight - pos.y - 8, window.innerHeight - 96));
    // Top-left grip: dragging left/up grows the panel because it is anchored right/bottom.
    const nw = Math.min(maxW, Math.max(320, r.ow + (r.sx - e.clientX)));
    const nh = Math.min(maxH, Math.max(380, r.oh + (r.sy - e.clientY)));
    setSize({ w: nw, h: nh });
  };
  const onResizeEnd = () => { if (resizeRef.current) resizeRef.current.resizing = false; };

  if (!open) return null;

  const panel = (
    <div
      style={
        bp.lg
          ? {
              position: "fixed",
              right: pos.x,
              bottom: pos.y,
              width: `min(${size.w}px, calc(100vw - 2rem))`,
              height: `min(${size.h}px, calc(100vh - 6rem))`,
              zIndex: 1200,
              display: "flex",
              flexDirection: "column",
              background: "var(--bg-page)",
              border: "1px solid var(--border-default)",
              borderRadius: "1.25rem",
              boxShadow: "0 20px 60px rgba(0,0,0,.28)",
              overflow: "hidden",
            }
          : {
              position: "fixed",
              inset: 0,
              zIndex: 1200,
              display: "flex",
              flexDirection: "column",
              background: "var(--bg-page)",
            }
      }
    >
      {bp.lg && (
        <div
          onPointerDown={onResizeStart}
          onPointerMove={onResizeMove}
          onPointerUp={onResizeEnd}
          onPointerCancel={onResizeEnd}
          title="Drag to resize"
          aria-hidden="true"
          style={{
            position: "absolute", left: 0, top: 0, width: "1.15rem", height: "1.15rem",
            zIndex: 3, cursor: "nwse-resize", touchAction: "none",
            display: "flex", alignItems: "flex-start", justifyContent: "flex-start",
            color: "var(--text-muted)", opacity: 0.75,
          }}
        >
          <svg width="13" height="13" viewBox="0 0 13 13" style={{ marginLeft: 2, marginTop: 2 }}>
            <path d="M1 12V5.5A4.5 4.5 0 0 1 5.5 1H12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M1 7.5 7.5 1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
          </svg>
        </div>
      )}

      {/* Header */}
      <div
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: ".75rem",
          padding: bp.lg ? ".85rem 1rem" : "calc(.85rem + var(--safe-top)) 1rem .85rem",
          borderBottom: "1px solid var(--border-default)",
          background: "var(--bg-nav)",
          cursor: bp.lg ? "grab" : "default",
          userSelect: "none",
          touchAction: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: ".7rem", minWidth: 0 }}>
          <div style={{ width: "2.2rem", height: "2.2rem", borderRadius: ".8rem", background: "var(--bg-nav-active)", color: "var(--bg-surface)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Bot size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: ".35rem", fontSize: ".92rem", fontWeight: 800, color: "var(--text-primary)" }}>
              MerchantCore Assistant
              {bp.lg && <GripHorizontal size={14} style={{ color: "var(--text-muted)" }} />}
            </div>
            <div style={{ fontSize: ".68rem", color: "var(--text-muted)" }}>
              {busy
                ? "Working on your request..."
                : "Dashboard, inventory, market & actions"}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: ".35rem" }}>
          <button className="click" onClick={() => resetAssistant()} title="Clear chat" style={{ width: "2rem", height: "2rem", borderRadius: ".6rem", border: "1px solid var(--border-default)", background: "var(--bg-surface)", color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <RotateCcw size={14} />
          </button>
          <button className="click" onClick={closeAssistant} aria-label="Close assistant" style={{ width: "2rem", height: "2rem", borderRadius: ".6rem", border: "1px solid var(--border-default)", background: "var(--bg-surface)", color: "var(--text-primary)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={listRef} style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "1rem", display: "flex", flexDirection: "column", gap: ".75rem", minHeight: 0 }}>
        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} onAction={(fn) => fn()} onSuggestion={(suggestion) => void send(suggestion)} />
        ))}
        {busy && (
          <div style={{ display: "flex", alignItems: "center", gap: ".5rem", fontSize: ".74rem", color: "var(--text-muted)", padding: ".25rem .25rem" }}>
            <Loader2 size={14} className="spin" /> Working...
          </div>
        )}
      </div>

      {/* Suggestions */}
      {messages.length <= 2 && !busy && (
        <div style={{ padding: "0 1rem .6rem", display: "flex", flexWrap: "wrap", gap: ".4rem" }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} className="click" onClick={() => void send(s)} style={{ padding: ".4rem .7rem", borderRadius: "3rem", border: "1px solid var(--border-default)", background: "var(--bg-surface)", color: "var(--text-secondary)", fontSize: ".7rem", fontWeight: 600, cursor: "pointer" }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: bp.lg ? ".85rem 1rem 1rem" : ".75rem 1rem calc(.9rem + var(--safe-bottom))", borderTop: "1px solid var(--border-default)", background: "var(--bg-surface)" }}>
        <form
          onSubmit={(e) => { e.preventDefault(); void send(); }}
          style={{ display: "flex", alignItems: "center", gap: ".5rem" }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your dashboard, inventory, market..."
            disabled={busy}
            style={{
              flex: 1, minWidth: 0, height: "2.75rem", padding: "0 .9rem",
              borderRadius: ".85rem", border: "1px solid var(--border-default)",
              background: "var(--bg-page)", color: "var(--text-primary)", fontSize: ".84rem", outline: "none",
            }}
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="click"
            style={{
              width: "2.75rem", height: "2.75rem", borderRadius: ".85rem", border: "none",
              background: busy || !input.trim() ? "var(--bg-tertiary)" : "var(--bg-nav-active)",
              color: busy || !input.trim() ? "var(--text-muted)" : "var(--bg-surface)",
              display: "flex", alignItems: "center", justifyContent: "center", cursor: busy || !input.trim() ? "not-allowed" : "pointer", flexShrink: 0,
            }}
          >
            <Send size={16} />
          </button>
        </form>
        <div style={{ marginTop: ".45rem", fontSize: ".64rem", color: "var(--text-muted)", textAlign: "center" }}>
          Can make mistakes. Check important actions before relying on them.
        </div>
      </div>
    </div>
  );

  return createPortal(panel, document.body);
}
