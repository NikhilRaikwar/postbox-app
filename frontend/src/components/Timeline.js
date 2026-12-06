import {
  Send, RefreshCw, Github, Bot, Clock, Fingerprint, ArrowLeftRight, Mail,
  Power, Inbox, FileCheck, CircleCheck, CircleX, PackageCheck,
} from "lucide-react";
import { fmtDateTime } from "@/lib/format";

const ICONS = {
  task_created: { icon: Send, tone: "red" },
  research_worker_started: { icon: RefreshCw, tone: "amber" },
  github_release_fetched: { icon: Github, tone: "neutral" },
  ai_result_generated: { icon: Bot, tone: "sage" },
  delivery_held: { icon: Clock, tone: "amber" },
  delivery_released: { icon: Send, tone: "amber" },
  fresh_ens_resolution: { icon: Fingerprint, tone: "neutral" },
  ens_record_update_confirmed: { icon: ArrowLeftRight, tone: "sage" },
  delivery_attempted: { icon: Mail, tone: "amber" },
  original_runtime_unavailable: { icon: Power, tone: "red" },
  result_received: { icon: Inbox, tone: "sage" },
  acknowledgment_signed: { icon: FileCheck, tone: "sage" },
  signature_verified: { icon: CircleCheck, tone: "sage" },
  signature_verification_failed: { icon: CircleX, tone: "red" },
  delivery_completed: { icon: PackageCheck, tone: "sage" },
  job_failed: { icon: CircleX, tone: "red" },
  research_retry: { icon: RefreshCw, tone: "amber" },
  delivery_retry: { icon: RefreshCw, tone: "amber" },
};

const TONE_CLS = {
  sage: "bg-sage-soft text-sage",
  red: "bg-postal-soft text-postal-deep",
  amber: "bg-amberp-soft text-amberp",
  neutral: "bg-[#F1ECE1] text-ink2",
};

export function humanEventName(type) {
  return (type || "").replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Timeline({ events = [], className = "" }) {
  return (
    <div data-testid="delivery-timeline" className={`relative ${className}`}>
      <div className="absolute left-[15px] top-2 bottom-2 w-[2px] bg-line" />
      <ul className="space-y-4">
        {events.map((e, i) => {
          const meta = ICONS[e.event_type] || { icon: Mail, tone: "neutral" };
          const Icon = meta.icon;
          return (
            <li key={e.id || i} data-testid="timeline-event" className="relative flex gap-4 animate-fadeup" style={{ animationDelay: `${Math.min(i * 60, 400)}ms` }}>
              <div className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line ${TONE_CLS[meta.tone]}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 rounded-xl border border-line bg-paper px-4 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink">{humanEventName(e.event_type)}</span>
                  <span className="font-mono text-[11px] text-mutedtx">{fmtDateTime(e.timestamp)}</span>
                </div>
                {e.detail && <p className="mt-0.5 text-[13px] text-ink2 break-words">{e.detail}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
