import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Copy, Download, Eye, Pause, Play, RefreshCw, Fingerprint, FileCheck } from "lucide-react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import Timeline from "@/components/Timeline";
import { apiErrorMessage, getJob, holdJob, releaseJob, retryJob } from "@/lib/api";
import { usePolling, downloadJSON } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/format";

function Row({ label, value, mono = false, testid }) {
  return (
    <div className="min-w-0">
      <div className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-mutedtx">{label}</div>
      <div data-testid={testid} className={`mt-1 truncate text-[13.5px] text-ink ${mono ? "font-mono text-[12.5px]" : ""}`}>
        {value || "—"}
      </div>
    </div>
  );
}

export default function DeliveryDetails() {
  const { id } = useParams();
  const { data, error, refresh } = usePolling(() => getJob(id), 3000, [id]);
  const job = data?.job;
  const events = data?.events || [];
  const resolutionEvent = events.find((e) => e.event_type === "fresh_ens_resolution");

  const copy = (text, label) => {
    navigator.clipboard.writeText(text || "");
    toast.success(`${label} copied`);
  };

  if (error) {
    return (
      <div className="mx-auto max-w-3xl">
        <p data-testid="job-not-found" className="rounded-2xl border border-line bg-paper p-10 text-center text-ink2 shadow-paper">
          This delivery does not exist (or was never created).
        </p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" data-testid="delivery-details-skeleton">
        <div className="h-10 w-2/3 rounded bg-disabledbg" />
        <div className="h-40 rounded-2xl bg-disabledbg" />
      </div>
    );
  }

  const control = async (fn, msg) => {
    try {
      await fn(id);
      toast.success(msg);
      refresh();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/app" data-testid="back-to-studio" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink2 transition-colors hover:text-postal">
            <ArrowLeft className="h-4 w-4" /> Delivery Studio
          </Link>
          <h1 data-testid="delivery-details-headline" className="mt-3 font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">
            Your task is on its way.
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <StatusPill status={job.state} />
          {data.receipt_id && (
            <Link
              to={`/app/receipts/${data.receipt_id}`}
              data-testid="view-receipt-button"
              className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-side"
            >
              <FileCheck className="h-4 w-4" /> View receipt
            </Link>
          )}
          {["queued", "researching", "result_ready"].includes(job.state) && !job.hold_delivery && (
            <button
              data-testid="hold-delivery-button"
              onClick={() => control(holdJob, "Delivery held - the worker will wait before shipping the result")}
              className="inline-flex items-center gap-2 rounded-[10px] border border-amberp/40 bg-amberp-soft px-4 py-2 text-[13px] font-medium text-amberp transition-colors hover:bg-[#EFE0BC]"
            >
              <Pause className="h-4 w-4" /> Hold delivery
            </button>
          )}
          {job.state === "delivery_held" && (
            <button
              data-testid="release-delivery-button"
              onClick={() => control(releaseJob, "Released - resolving your return address fresh now")}
              className="inline-flex items-center gap-2 rounded-[10px] bg-postal px-4 py-2 text-[13px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep"
            >
              <Play className="h-4 w-4" /> Release delivery
            </button>
          )}
          {job.state === "failed" && (
            <button
              data-testid="retry-delivery-button"
              onClick={() => control(retryJob, "Retrying - same job ID preserved")}
              className="inline-flex items-center gap-2 rounded-[10px] bg-postal px-4 py-2 text-[13px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          )}
        </div>
      </div>

      {job.hold_delivery && job.state !== "delivered" && (
        <div data-testid="delivery-held-banner" className="mt-6 flex items-center gap-3 rounded-xl bg-amberp-soft px-5 py-3.5 text-[13.5px] text-amberp">
          <Pause className="h-4 w-4" />
          Delivery is intentionally held. The research will complete, and the result waits here until you release it.
        </div>
      )}

      <section data-testid="delivery-overview" className="mt-6 grid gap-x-8 gap-y-5 rounded-2xl border border-line bg-paper p-6 shadow-paper sm:grid-cols-2 lg:grid-cols-4">
        <Row label="Job ID" value={job.job_id} mono testid="overview-job-id" />
        <Row label="Task" value={job.task} testid="overview-task" />
        <Row
          label="Repository"
          testid="overview-repo"
          value={
            <a className="inline-flex items-center gap-1.5 text-postal hover:text-postal-deep" href={`https://${job.repo_full_name}`} target="_blank" rel="noreferrer">
              {job.repo_full_name}
            </a>
          }
        />
        <Row label="Requesting agent identity" value={job.ens_name} mono testid="overview-return-address" />
        <Row label="Worker identity" value={job.result?.model ? `postbox-research-worker (${job.result.model})` : "postbox-research-worker"} testid="overview-worker" />
        <Row label="Created" value={fmtDateTime(job.created_at)} testid="overview-created" />
        <Row label="Delivered" value={fmtDateTime(job.delivered_at)} testid="overview-delivered" />
        <Row label="Delivery attempts" value={String(job.delivery_attempts)} testid="overview-attempts" />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <section data-testid="event-timeline-card" className="rounded-2xl border border-line bg-paper p-6 shadow-paper">
          <h2 className="font-display text-[22px] font-semibold text-ink">Event timeline</h2>
          {events.length ? (
            <Timeline events={events} className="mt-5" />
          ) : (
            <p className="mt-4 text-sm text-ink2">Events will appear as the worker makes progress.</p>
          )}
        </section>

        <div className="space-y-6">
          {job.result ? (
            <section data-testid="research-result-panel" className="rounded-2xl border border-line bg-paper p-6 shadow-paper">
              <h2 className="font-display text-[22px] font-semibold text-ink">Research result</h2>
              <div className="mt-4 space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-mutedtx">Repository</span>
                  <span className="font-medium text-ink">{job.result.repo_full_name}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-mutedtx">Release version</span>
                  <a data-testid="result-release-link" href={job.result.release?.url} target="_blank" rel="noreferrer" className="font-medium text-postal hover:text-postal-deep">
                    {job.result.release?.tag}
                  </a>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-mutedtx">Release date</span>
                  <span className="text-ink2">{fmtDateTime(job.result.release?.published_at)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-mutedtx">Result hash (SHA-256)</span>
                  <button data-testid="copy-result-hash" onClick={() => copy(job.result_hash, "Result hash")} className="inline-flex items-center gap-1.5 font-mono text-[12px] text-ink hover:text-postal">
                    {job.result_hash?.slice(0, 14)}… <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-4 max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-xl bg-cream p-4 text-[13.5px] leading-relaxed text-ink" data-testid="result-summary">
                {job.result.summary_markdown}
              </div>
              <button
                data-testid="download-result-json"
                onClick={() => downloadJSON(`${job.job_id}-result.json`, { job_id: job.job_id, ens_name: job.ens_name, result_hash: job.result_hash, ...job.result })}
                className="mt-4 inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-side"
              >
                <Download className="h-4 w-4" /> Download result JSON
              </button>
            </section>
          ) : (
            <section data-testid="research-result-pending" className="rounded-2xl border border-dashed border-line bg-paper p-6 text-sm text-ink2">
              The research result will appear here once the worker finishes.
            </section>
          )}

          <section data-testid="address-resolution-panel" className="rounded-2xl border border-line bg-paper p-6 shadow-paper">
            <h2 className="flex items-center gap-2.5 font-display text-[22px] font-semibold text-ink">
              <Fingerprint className="h-5 w-5 text-postal" /> Address resolution
            </h2>
            <div className="mt-4 grid gap-3 text-[13px]">
              <Row label="ENS return name" value={job.ens_name} mono testid="resolution-ens-name" />
              <Row label="Original observed inbox" value={job.original_inbox} mono testid="resolution-original-inbox" />
              <Row label="Endpoint resolved before delivery" value={job.resolved_inbox} mono testid="resolution-final-inbox" />
              <Row label="Resolution timestamp" value={job.resolved_at ? fmtDateTime(job.resolved_at) : "—"} testid="resolution-time" />
              <Row label="Block reference" value={resolutionEvent?.extra?.block ? String(resolutionEvent.extra.block) : "—"} mono testid="resolution-block" />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
