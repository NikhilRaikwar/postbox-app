import { Link } from "react-router-dom";
import { FileCheck, ShieldCheck } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import { listReceipts } from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { fmtDateTime, shortHash } from "@/lib/format";

export default function ReceiptsPage() {
  const { data, loading } = usePolling(() => listReceipts(), 10000, []);
  const receipts = data?.receipts || [];

  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 data-testid="receipts-headline" className="font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">
        Proof that it found its way home.
      </h1>
      <p className="mt-2 text-[15px] text-ink2">Verifiable receipts for completed agent deliveries.</p>

      <div data-testid="receipts-list" className="mt-8 overflow-hidden rounded-2xl border border-line bg-paper shadow-paper">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]" data-testid="receipts-table">
            <thead>
              <tr className="border-b border-line bg-side/60 text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">
                <th className="px-5 py-3.5 font-medium">Receipt ID</th>
                <th className="px-4 py-3.5 font-medium">Job ID</th>
                <th className="px-4 py-3.5 font-medium">Return identity</th>
                <th className="px-4 py-3.5 font-medium">Destination</th>
                <th className="px-4 py-3.5 font-medium">Signature</th>
                <th className="px-5 py-3.5 font-medium">Delivered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {receipts.map((r) => (
                <tr key={r.id} data-testid={`receipt-row-${r.receipt_id}`} className="transition-colors duration-150 hover:bg-cream/50">
                  <td className="px-5 py-3.5">
                    <Link to={`/app/receipts/${r.receipt_id}`} data-testid={`receipt-link-${r.receipt_id}`} className="inline-flex items-center gap-2 font-mono text-[12px] font-medium text-postal hover:text-postal-deep">
                      <FileCheck className="h-4 w-4" /> {r.receipt_id}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[12px] text-ink2">{r.job_id}</td>
                  <td className="px-4 py-3.5 font-mono text-[12px] text-ink2">{r.ens_name}</td>
                  <td className="px-4 py-3.5 font-mono text-[12px] text-ink2">{shortHash(r.final_inbox, 22)}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className={`h-4 w-4 ${r.verified ? "text-sage" : "text-mutedtx"}`} />
                      <StatusPill status={r.verified ? "verified" : "queued"} />
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-ink2">{fmtDateTime(r.delivered_at)}</td>
                </tr>
              ))}
              {!loading && !receipts.length && (
                <tr data-testid="receipts-empty">
                  <td colSpan={6} className="px-5 py-14 text-center text-ink2">
                    No receipts yet. Every delivered result earns a verifiable receipt.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
