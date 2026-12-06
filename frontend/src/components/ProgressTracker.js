import { Check, CircleX } from "lucide-react";
import { fmtTime } from "@/lib/format";

const STAGES = [
  { key: "dispatch", label: "Task dispatched", event: "task_created" },
  { key: "research", label: "Research in progress", event: "research_worker_started", sub: "Analyzing GitHub release…" },
  { key: "result", label: "Result ready", event: "ai_result_generated" },
  { key: "resolve", label: "Resolve return address", event: "fresh_ens_resolution", sub: "Pending" },
  { key: "deliver", label: "Deliver result", event: "delivery_attempted", sub: "Pending" },
  { key: "ack", label: "Signed acknowledgment", event: "signature_verified" },
];

export function stageIndex(state) {
  switch (state) {
    case "queued": return 0;
    case "researching": return 1;
    case "result_ready": return 2;
    case "delivery_held": return 2;
    case "resolving": return 3;
    case "delivering": return 4;
    case "awaiting_acknowledgment": return 4;
    case "delivered": return 6;
    case "failed": return -1;
    default: return 0;
  }
}

export default function ProgressTracker({ state, events = [], className = "" }) {
  const idx = stageIndex(state);
  const failed = state === "failed";
  const byType = {};
  events.forEach((e) => {
    if (!byType[e.event_type]) byType[e.event_type] = e.timestamp;
  });

  return (
    <div data-testid="delivery-progress-tracker" className={`flex flex-col sm:flex-row sm:items-start gap-0 ${className}`}>
      {STAGES.map((s, i) => {
        const done = !failed && i < idx;
        const current = !failed && i === idx;
        const ts = byType[s.event] ? fmtTime(byType[s.event]) : done ? "" : null;
        return (
          <div key={s.key} className="flex-1 flex sm:flex-col items-center gap-3 sm:gap-2 relative">
            {i > 0 && (
              <div
                className={`hidden sm:block absolute top-[13px] right-1/2 w-full h-[2px] ${
                  done || (current && i <= idx) ? "bg-sage/60" : "bg-line"
                }`}
              />
            )}
            {i > 0 && <div className="sm:hidden absolute left-[13px] top-0 h-full w-[2px] bg-line -z-0" />}
            <div
              className={`relative z-10 flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 bg-paper transition-colors duration-200 ${
                done
                  ? "border-sage bg-sage text-white"
                  : current
                  ? "border-postal text-postal"
                  : failed && i === Math.abs(idx) - 1
                  ? "border-postal-deep text-postal-deep"
                  : "border-line text-mutedtx"
              }`}
            >
              {done ? (
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              ) : failed && i === Math.abs(idx) - 1 ? (
                <CircleX className="h-3.5 w-3.5" />
              ) : current ? (
                <span className="h-2 w-2 rounded-full bg-postal animate-pulsedot" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-line" />
              )}
            </div>
            <div className="sm:text-center pb-4 sm:pb-0">
              <div className={`text-[13px] leading-tight font-medium ${done || current ? "text-ink" : "text-ink2"}`}>{s.label}</div>
              <div className="text-xs text-mutedtx mt-0.5">
                {failed && i === Math.abs(idx) - 1
                  ? "Delivery failed"
                  : done
                  ? ts || "Done"
                  : current
                  ? state === "delivery_held"
                    ? "Held on purpose"
                    : s.sub || "In progress…"
                  : s.sub || "Pending"}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
