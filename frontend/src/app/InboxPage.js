import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Copy, Download, Eye, FileCheck, Inbox as InboxIcon, Search } from "lucide-react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import { EnvelopeFace } from "@/components/Doodles";
import { api, apiErrorMessage, listInbox, listReceipts, markInboxRead } from "@/lib/api";
import { usePolling, downloadJSON } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/format";

const FILTERS = [
  { key: "all", label: "All deliveries" },
  { key: "unread", label: "Unread" },
  { key: "received", label: "Received results" },
];

export default function InboxPage() {
  const [box, setBox] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const { data, refresh } = usePolling(() => listInbox({ box, search: search || undefined }), 5000, [box, search]);
  const { data: receiptsData } = usePolling(() => listReceipts(), 30000, []);

  const messages = data?.messages || [];

  useEffect(() => {
    if (selected && !messages.find((m) => m.runtime === selected.runtime && m.job_id === selected.job_id)) {
      setSelected(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const openMessage = async (m) => {
    setSelected(m);
    setExpanded(false);
    try {
      const r = await api.get(`/inbox/message`, { params: { runtime: m.runtime, job_id: m.job_id } });
      setSelected(r.data.message);
    } catch (e) {
      /* keep list version */
    }
    if (!m.read) {
      try {
        await markInboxRead({ runtime: m.runtime, job_id: m.job_id });
        refresh();
      } catch (e) {
        /* non-blocking */
      }
    }
  };

  const receiptFor = (jobId) => (receiptsData?.receipts || []).find((r) => r.job_id === jobId);

  const copyResult = (m) => {
    navigator.clipboard.writeText(m.result_markdown || "");
    toast.success("Result copied to clipboard");
  };

  if (selected) {
    const m = selected;
    const receipt = receiptFor(m.job_id);
    return (
      <div className="mx-auto max-w-[1100px]">
        <button
          data-testid="inbox-back-button"
          onClick={() => setSelected(null)}
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink2 hover:text-postal lg:hidden"
        >
          <ArrowLeft className="h-4 w-4" /> Back to inbox
        </button>
        <article data-testid="inbox-message-detail" className="rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 data-testid="inbox-message-title" className="font-display text-[26px] font-semibold text-ink">{m.task}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-mutedtx">
                <span data-testid="inbox-message-runtime">Received by {m.runtime}</span>
                <span data-testid="inbox-message-time">{fmtDateTime(m.received_at)}</span>
                <span className="font-mono">{m.job_id}</span>
              </div>
            </div>
            <StatusPill status={m.ack_signature ? "verified" : "queued"} />
          </div>

          <div className="mt-6 grid gap-3 rounded-xl bg-cream p-4 text-[13px] sm:grid-cols-2">
            <div>
              <div className="text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">Source repository</div>
              <a data-testid="inbox-message-repo" href={`https://github.com/${m.repo_full_name}`} target="_blank" rel="noreferrer" className="mt-1 block font-medium text-postal hover:text-postal-deep">
                {m.repo_full_name}
              </a>
            </div>
            <div>
              <div className="text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">Return address</div>
              <div data-testid="inbox-message-ens" className="mt-1 font-mono text-[12.5px] text-ink">{m.ens_name}</div>
            </div>
            <div>
              <div className="text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">Result hash</div>
              <button data-testid="inbox-message-result-hash" onClick={() => { navigator.clipboard.writeText(m.result_hash || ""); toast.success("Result hash copied"); }} className="mt-1 inline-flex items-center gap-1.5 font-mono text-[12px] text-ink hover:text-postal">
                {m.result_hash?.slice(0, 18)}… <Copy className="h-3 w-3" />
              </button>
            </div>
            <div>
              <div className="text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">Signed acknowledgment</div>
              <div data-testid="inbox-message-ack" className="mt-1">
                {m.ack_signature ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-2.5 py-0.5 text-[12px] font-medium text-sage">
                    <span className="h-1.5 w-1.5 rounded-full bg-sage" /> Signed by {m.signer_address?.slice(0, 8)}…
                  </span>
                ) : (
                  <span className="text-mutedtx">No signature</span>
                )}
              </div>
            </div>
          </div>

          <h2 className="mt-7 font-display text-[19px] font-semibold text-ink">Completed research</h2>
          <div
            data-testid="inbox-message-result"
            className={`mt-3 whitespace-pre-wrap rounded-xl border border-line bg-[#FDFBF6] p-5 text-[14px] leading-relaxed text-ink ${expanded ? "" : "max-h-[420px] overflow-y-auto"}`}
          >
            {m.result_markdown}
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button data-testid="inbox-copy-result" onClick={() => copyResult(m)} className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-4 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side">
              <Copy className="h-4 w-4" /> Copy result
            </button>
            <button
              data-testid="inbox-download-json"
              onClick={() => downloadJSON(`${m.job_id}-result.json`, { job_id: m.job_id, ens_name: m.ens_name, repo: m.repo_full_name, result_hash: m.result_hash, result: m.result_markdown, ack_signature: m.ack_signature, signer: m.signer_address })}
              className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-4 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side"
            >
              <Download className="h-4 w-4" /> Download JSON
            </button>
            <button data-testid="inbox-view-full-result" onClick={() => setExpanded(!expanded)} className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-4 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side">
              <Eye className="h-4 w-4" /> {expanded ? "Collapse" : "View full result"}
            </button>
            {receipt && (
              <Link to={`/app/receipts/${receipt.receipt_id}`} data-testid="inbox-view-receipt" className="inline-flex items-center gap-2 rounded-[10px] bg-postal px-4 py-2.5 text-[13px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep">
                <FileCheck className="h-4 w-4" /> View receipt
              </Link>
            )}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 data-testid="inbox-headline" className="font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">You&rsquo;ve got mail!</h1>
      <p className="mt-2 text-[15px] text-ink2">All the results that found their way home.</p>

      <div data-testid="inbox-layout" className="mt-8 grid overflow-hidden rounded-2xl border border-line bg-paper shadow-paper lg:grid-cols-[380px_1fr]">
        <div className="border-b border-line lg:border-b-0 lg:border-r">
          <div className="space-y-3 p-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedtx" />
              <input
                data-testid="inbox-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks or job IDs"
                className="h-10 w-full rounded-[10px] border border-line bg-[#FDFBF6] pl-10 pr-3 text-[13.5px] text-ink placeholder:text-mutedtx focus:border-postal focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  data-testid={`inbox-filter-${f.key}`}
                  onClick={() => setBox(f.key)}
                  className={`flex-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200 ${
                    box === f.key ? "bg-postal-soft text-postal" : "bg-cream text-ink2 hover:bg-[#EDE6D8]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div data-testid="inbox-message-list" className="max-h-[560px] divide-y divide-line overflow-y-auto">
            {messages.map((m) => (
              <button
                key={`${m.runtime}-${m.job_id}`}
                data-testid={`inbox-message-${m.job_id}`}
                onClick={() => openMessage(m)}
                className="flex w-full items-start gap-3 p-4 text-left transition-colors duration-150 hover:bg-cream/70"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream">
                  <InboxIcon className="h-4 w-4 text-ink2" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={`truncate text-[13.5px] ${m.read ? "font-medium text-ink2" : "font-semibold text-ink"}`}>{m.task}</span>
                    {!m.read && <span data-testid={`unread-dot-${m.job_id}`} className="h-2 w-2 shrink-0 rounded-full bg-postal" />}
                  </span>
                  <span className="mt-0.5 flex items-center justify-between gap-2 text-[11.5px] text-mutedtx">
                    <span className="truncate font-mono">{m.job_id} · {m.runtime}</span>
                    <span>{fmtDateTime(m.received_at)}</span>
                  </span>
                </span>
              </button>
            ))}
            {!messages.length && (
              <div data-testid="inbox-empty" className="flex flex-col items-center px-6 py-16 text-center">
                <EnvelopeFace className="h-14 w-16" />
                <p className="mt-5 font-medium text-ink">Your postbox is empty.</p>
                <p className="mt-1 text-sm text-ink2">Your completed agent tasks will appear here.</p>
              </div>
            )}
          </div>
        </div>
        <div className="hidden items-center justify-center p-10 text-center lg:flex">
          {messages.length ? (
            <p className="max-w-[280px] text-sm text-mutedtx">Select a message to read the completed research.</p>
          ) : (
            <div data-testid="inbox-detail-empty">
              <EnvelopeFace className="mx-auto h-20 w-24" />
              <p className="mt-6 font-display text-xl font-semibold text-ink">Your postbox is empty.</p>
              <p className="mt-1.5 text-sm text-ink2">Your completed agent tasks will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
