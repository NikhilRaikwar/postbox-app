import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp, ExternalLink, Search } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import { apiErrorMessage, listJobs, retryJob } from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/format";
import { toast } from "sonner";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "in_progress", label: "In progress" },
  { key: "delivery_held", label: "Held" },
  { key: "delivered", label: "Delivered" },
  { key: "rerouted", label: "Rerouted" },
  { key: "failed", label: "Failed" },
];

export default function HistoryPage() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(0);
  const { data, loading, error, refresh } = usePolling(
    () => listJobs({ status, search: search || undefined }),
    8000,
    [status, search]
  );

  const jobs = useMemo(() => {
    const list = [...(data?.jobs || [])];
    list.sort((a, b) => (asc ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
    return list;
  }, [data, asc]);

  const counts = data?.counts || { total: 0, delivered: 0, rerouted: 0, failed: 0 };
  const perPage = 10;
  const pages = Math.max(1, Math.ceil(jobs.length / perPage));
  const clampedPage = Math.min(page, pages - 1);
  const pageJobs = jobs.slice(clampedPage * perPage, clampedPage * perPage + perPage);

  const doRetry = async (id) => {
    try {
      await retryJob(id);
      toast.success("Retrying - same job ID preserved");
      refresh();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  return (
    <div className="mx-auto max-w-[1180px]">
      <h1 data-testid="history-headline" className="font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">Every delivery has a story.</h1>
      <p className="mt-2 text-[15px] text-ink2">Track every task, destination change and completed delivery.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total deliveries", value: counts.total, testid: "stat-total" },
          { label: "Delivered", value: counts.delivered, testid: "stat-delivered" },
          { label: "Rerouted", value: counts.rerouted, testid: "stat-rerouted" },
          { label: "Failed", value: counts.failed, testid: "stat-failed" },
        ].map((s) => (
          <div key={s.label} data-testid={s.testid} className="rounded-2xl border border-line bg-paper p-5 shadow-paper">
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-mutedtx">{s.label}</div>
            <div className="mt-2 font-display text-3xl font-semibold text-ink">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              data-testid={`history-filter-${f.key}`}
              onClick={() => { setStatus(f.key); setPage(0); }}
              className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                status === f.key ? "bg-postal-soft text-postal" : "bg-paper text-ink2 border border-line hover:bg-side"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedtx" />
            <input
              data-testid="history-search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search task or job ID"
              className="h-10 w-56 rounded-[10px] border border-line bg-paper pl-9 pr-3 text-[13px] text-ink placeholder:text-mutedtx focus:border-postal focus:outline-none"
            />
          </div>
          <button
            data-testid="history-sort-toggle"
            onClick={() => setAsc(!asc)}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-paper px-3 text-[13px] text-ink2 transition-colors hover:bg-side"
            title={asc ? "Oldest first" : "Newest first"}
          >
            {asc ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {asc ? "Oldest" : "Newest"}
          </button>
        </div>
      </div>

      <div data-testid="history-table-card" className="mt-5 overflow-x-auto rounded-2xl border border-line bg-paper shadow-paper">
        <table className="w-full min-w-[860px] text-left text-[13px]" data-testid="history-table">
          <thead>
            <tr className="border-b border-line bg-side/60 text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">
              <th className="px-5 py-3.5 font-medium">Task</th>
              <th className="px-4 py-3.5 font-medium">Job ID</th>
              <th className="px-4 py-3.5 font-medium">Return address</th>
              <th className="px-4 py-3.5 font-medium">Destination</th>
              <th className="px-4 py-3.5 font-medium">Status</th>
              <th className="px-4 py-3.5 font-medium">Created</th>
              <th className="px-4 py-3.5 font-medium">Delivered</th>
              <th className="px-5 py-3.5 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {pageJobs.map((j) => (
              <tr key={j.id} data-testid={`history-row-${j.job_id}`} className="transition-colors duration-150 hover:bg-cream/50">
                <td className="max-w-[220px] truncate px-5 py-3.5 font-medium text-ink">{j.task}</td>
                <td className="px-4 py-3.5 font-mono text-[12px] text-ink2">{j.job_id}</td>
                <td className="px-4 py-3.5 font-mono text-[12px] text-ink2">{j.ens_name}</td>
                <td className="px-4 py-3.5 font-mono text-[12px] text-ink2">{j.resolved_inbox || "—"}</td>
                <td className="px-4 py-3.5"><StatusPill status={j.state} /></td>
                <td className="px-4 py-3.5 text-ink2">{fmtDateTime(j.created_at)}</td>
                <td className="px-4 py-3.5 text-ink2">{fmtDateTime(j.delivered_at)}</td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Link to={`/app/deliveries/${j.job_id}`} data-testid={`history-open-${j.job_id}`} className="font-medium text-postal hover:text-postal-deep">
                      Open
                    </Link>
                    {j.state === "failed" && (
                      <button data-testid={`history-retry-${j.job_id}`} onClick={() => doRetry(j.job_id)} className="font-medium text-ink2 hover:text-postal">
                        Retry
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && !jobs.length && (
              <tr data-testid="history-empty">
                <td colSpan={8} className="px-5 py-14 text-center text-ink2">
                  No deliveries yet. Everything you send will be tracked here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2 text-[13px] text-ink2" data-testid="history-pagination">
          <button disabled={clampedPage === 0} onClick={() => setPage(clampedPage - 1)} className="rounded-lg border border-line bg-paper px-3 py-1.5 disabled:opacity-40">Prev</button>
          <span>Page {clampedPage + 1} of {pages}</span>
          <button disabled={clampedPage >= pages - 1} onClick={() => setPage(clampedPage + 1)} className="rounded-lg border border-line bg-paper px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}
      {error && <p className="mt-4 text-sm text-postal-deep" data-testid="history-error">Could not load history: {String(error)}</p>}
    </div>
  );
}
