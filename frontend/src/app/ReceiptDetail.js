import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Download, ExternalLink, Loader2, RefreshCw, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import { apiErrorMessage, getReceipt, verifyReceipt } from "@/lib/api";
import { usePolling, downloadJSON } from "@/lib/hooks";
import { fmtDateTime, sepoliaTxUrl } from "@/lib/format";

function Field({ label, value, mono = true, testid, copyable = false }) {
  return (
    <div className="min-w-0 rounded-xl bg-cream px-4 py-3">
      <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mutedtx">{label}</div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <div data-testid={testid} className={`truncate text-[12.5px] text-ink ${mono ? "font-mono" : ""}`}>
          {value || "—"}
        </div>
        {copyable && value && (
          <button
            data-testid={`${testid}-copy`}
            onClick={() => { navigator.clipboard.writeText(value); toast.success(`${label} copied`); }}
            className="shrink-0 text-mutedtx transition-colors hover:text-postal"
            aria-label={`Copy ${label}`}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function ReceiptDetail() {
  const { id } = useParams();
  const { data, error, refresh } = usePolling(() => getReceipt(id), 30000, [id]);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl">
        <p data-testid="receipt-not-found" className="rounded-2xl border border-line bg-paper p-10 text-center text-ink2 shadow-paper">Receipt not found.</p>
      </div>
    );
  }
  if (!data) {
    return <div className="mx-auto h-64 max-w-3xl rounded-2xl bg-disabledbg" data-testid="receipt-skeleton" />;
  }

  const r = data;
  const verified = r.verified;

  const doVerify = async () => {
    setVerifying(true);
    try {
      const res = await verifyReceipt(id);
      setVerifyResult(res);
      if (res.verified) toast.success("Acknowledgment signature verified - bound to job, result hash and runtime");
      else toast.error(`Verification failed: ${res.reason || "signature mismatch"}`);
      refresh();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="mx-auto max-w-[860px]">
      <Link to="/app/receipts" data-testid="back-to-receipts" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink2 transition-colors hover:text-postal">
        <ArrowLeft className="h-4 w-4" /> Receipts
      </Link>

      <div data-testid="receipt-postcard" className="relative mt-6 overflow-hidden rounded-3xl border border-line bg-paper shadow-paper">
        <div className="airmail h-3 w-full" />
        <div className="p-6 sm:p-10">
          {verified && (
            <div data-testid="delivered-stamp" className="animate-stamp absolute right-6 top-10 rounded-lg border-4 border-postal px-4 py-2 sm:right-12">
              <span className="font-display text-xl font-bold uppercase tracking-[0.22em] text-postal">Delivered</span>
              <div className="mt-0.5 text-center font-mono text-[9px] uppercase tracking-widest text-postal/80">Sepolia · Postbox</div>
            </div>
          )}
          <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-postal">Postal receipt</div>
          <h1 className="mt-3 max-w-[420px] font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
            Good things find their way home.
          </h1>
          <p className="mt-3 text-[13.5px] text-ink2">
            This acknowledgment is cryptographically bound to the job ID, the result hash and the receiving runtime.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Field label="Receipt ID" value={r.receipt_id} testid="receipt-id" copyable />
            <Field label="Job ID" value={r.job_id} testid="receipt-job-id" copyable />
            <Field label="Permanent ENS return address" value={r.ens_name} testid="receipt-ens" copyable />
            <Field label="Network" value="Sepolia Testnet" mono={false} testid="receipt-network" />
            <Field label="Original observed inbox" value={r.original_inbox} testid="receipt-original-inbox" />
            <Field label="Final resolved inbox" value={r.final_inbox} testid="receipt-final-inbox" />
            <Field label="Job created" value={fmtDateTime(r.created_at)} mono={false} testid="receipt-created" />
            <Field label="Delivered" value={fmtDateTime(r.delivered_at)} mono={false} testid="receipt-delivered" />
            <Field
              label="ENS update transaction"
              testid="receipt-ens-tx"
              value={
                r.ens_tx_hash ? (
                  <a href={sepoliaTxUrl(r.ens_tx_hash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-postal hover:text-postal-deep">
                    {r.ens_tx_hash.slice(0, 18)}… <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  "None (destination unchanged)"
                )
              }
            />
            <Field label="Result hash" value={r.result_hash} testid="receipt-result-hash" copyable />
            <Field label="Receiver signing address" value={r.signer_address} testid="receipt-signer" copyable />
            <Field label="Acknowledgment signature" value={r.signature} testid="receipt-signature" copyable />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3" data-testid="receipt-verification">
            <span className="text-[13px] text-mutedtx">Signature verification:</span>
            {verifyResult ? (
              <span data-testid="receipt-verify-result" className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ${verifyResult.verified ? "bg-sage-soft text-sage" : "bg-postal-soft text-postal-deep"}`}>
                {verifyResult.verified ? <Check className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
                {verifyResult.verified ? "Verified just now" : "Invalid"}
                {verifyResult.recovered_address ? ` · ${verifyResult.recovered_address.slice(0, 10)}…` : ""}
              </span>
            ) : (
              <StatusPill status={verified ? "verified" : "queued"} />
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-2.5 border-t border-line border-dashed pt-6">
            <button
              data-testid="verify-ack-button"
              onClick={doVerify}
              disabled={verifying}
              className="inline-flex items-center gap-2 rounded-[10px] bg-postal px-5 py-2.5 text-[13px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep disabled:opacity-60"
            >
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Verify acknowledgment
            </button>
            <button
              data-testid="copy-receipt-button"
              onClick={() => { navigator.clipboard.writeText(JSON.stringify(r, null, 2)); toast.success("Receipt JSON copied"); }}
              className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side"
            >
              <Copy className="h-4 w-4" /> Copy receipt
            </button>
            <button
              data-testid="download-receipt-button"
              onClick={() => downloadJSON(`${r.receipt_id}.json`, r)}
              className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side"
            >
              <Download className="h-4 w-4" /> Download JSON
            </button>
            {r.ens_tx_hash && (
              <a
                data-testid="view-ens-tx-button"
                href={sepoliaTxUrl(r.ens_tx_hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side"
              >
                <ExternalLink className="h-4 w-4" /> View ENS transaction
              </a>
            )}
            <button
              data-testid="share-receipt-button"
              onClick={() => {
                const url = `${window.location.origin}/receipts/${r.receipt_id}`;
                navigator.clipboard.writeText(url);
                toast.success("Public receipt link copied");
              }}
              className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side"
            >
              <Share2 className="h-4 w-4" /> Share public receipt
            </button>
            {data.job?.job_id && (
              <Link
                to={`/app/deliveries/${data.job.job_id}`}
                data-testid="receipt-open-job"
                className="inline-flex items-center gap-2 rounded-[10px] border border-line bg-paper px-5 py-2.5 text-[13px] font-medium text-ink transition-colors hover:bg-side"
              >
                Open delivery details
              </Link>
            )}
          </div>
        </div>
        <div className="airmail h-3 w-full" />
      </div>
    </div>
  );
}
