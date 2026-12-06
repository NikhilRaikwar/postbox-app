const TONES = {
  sage: "bg-sage-soft text-sage border-sage/30",
  red: "bg-postal-soft text-postal-deep border-postal/25",
  amber: "bg-amberp-soft text-amberp border-amberp/30",
  neutral: "bg-[#F1ECE1] text-ink2 border-line",
};

const STATUS_MAP = {
  online: { label: "Online", tone: "sage" },
  delivered: { label: "Delivered", tone: "sage" },
  verified: { label: "Verified", tone: "sage" },
  configured: { label: "Configured", tone: "sage" },
  offline: { label: "Offline", tone: "red" },
  disabled: { label: "Disabled", tone: "red" },
  failed: { label: "Failed", tone: "red" },
  not_configured: { label: "Not configured", tone: "red" },
  connection_failed: { label: "Connection failed", tone: "red" },
  researching: { label: "Researching", tone: "amber" },
  resolving: { label: "Resolving", tone: "amber" },
  delivering: { label: "Delivering", tone: "amber" },
  awaiting_acknowledgment: { label: "Awaiting confirmation", tone: "amber" },
  in_progress: { label: "In progress", tone: "amber" },
  delivery_held: { label: "Held", tone: "amber" },
  queued: { label: "Queued", tone: "neutral" },
  result_ready: { label: "Result ready", tone: "neutral" },
  rerouted: { label: "Rerouted", tone: "amber" },
  no_resolver: { label: "No resolver", tone: "red" },
  no_inbox_record: { label: "No inbox record", tone: "amber" },
  resolved: { label: "Resolved", tone: "sage" },
};

export function statusMeta(state) {
  return STATUS_MAP[state] || { label: state, tone: "neutral" };
}

export default function StatusPill({ status, className = "", dot = true }) {
  const meta = statusMeta(status);
  const showDot = dot && ["sage", "red", "amber"].includes(meta.tone);
  return (
    <span
      data-testid={`status-pill-${meta.label.toLowerCase().replace(/\s+/g, "-")}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[meta.tone]} ${className}`}
    >
      {showDot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            meta.tone === "sage" ? "bg-sage" : meta.tone === "red" ? "bg-postal-deep" : "bg-amberp"
          } ${meta.tone === "amber" ? "animate-pulsedot" : ""}`}
        />
      )}
      {meta.label}
    </span>
  );
}
