import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getPublicReceipt } from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { fmtDateTime } from "@/lib/format";
import Logo from "@/components/PostboxLogo";

function Field({ label, value, mono = true }) {
  return (
    <div className="rounded-xl bg-cream px-4 py-3 text-left">
      <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mutedtx">{label}</div>
      <div data-testid={`public-receipt-${label.toLowerCase().replace(/\s+/g, "-")}`} className={`mt-1 truncate text-[12.5px] text-ink ${mono ? "font-mono" : ""}`}>
        {value || "—"}
      </div>
    </div>
  );
}

export default function PublicReceipt() {
  const { id } = useParams();
  const { data, error } = usePolling(() => getPublicReceipt(id), 60000, [id]);

  return (
    <div className="flex min-h-screen flex-col items-center bg-cream px-4 py-10">
      <Link to="/" data-testid="public-receipt-home" className="flex items-center gap-2 self-start">
        <Logo textClass="text-xl" markClass="h-7 w-7" />
      </Link>
      <div data-testid="public-receipt-card" className="mt-10 w-full max-w-[640px] overflow-hidden rounded-3xl border border-line bg-paper shadow-paper">
        <div className="airmail h-2.5 w-full" />
        <div className="p-8 sm:p-10">
          <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-postal">Public delivery receipt</div>
          <h1 className="mt-3 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            Good things find their way home.
          </h1>
          {error ? (
            <p data-testid="public-receipt-not-found" className="mt-8 rounded-xl bg-postal-soft px-4 py-3 text-[13.5px] text-postal-deep">
              This receipt does not exist. Check the link and try again.
            </p>
          ) : !data ? (
            <div className="mt-8 h-40 rounded-xl bg-disabledbg" data-testid="public-receipt-skeleton" />
          ) : (
            <>
              <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-sage-soft px-4 py-1.5 text-[12.5px] font-medium text-sage" data-testid="public-receipt-verified">
                <ShieldCheck className="h-4 w-4" />
                {data.verified ? "Signature verified on Sepolia" : "Not yet verified"}
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Field label="Receipt ID" value={data.receipt_id} />
                <Field label="Job ID" value={data.job_id} />
                <Field label="ENS return address" value={data.ens_name} />
                <Field label="Repository" value={data.repository} />
                <Field label="Result hash" value={data.result_hash} />
                <Field label="Signer address" value={data.signer_address} />
                <Field label="Created" value={fmtDateTime(data.created_at)} mono={false} />
                <Field label="Delivered" value={fmtDateTime(data.delivered_at)} mono={false} />
                <Field label="Network" value="Sepolia Testnet" mono={false} />
              </div>
              <p className="mt-6 text-[12px] leading-relaxed text-mutedtx">
                This public receipt excludes private task contents, credentials and runtime configuration.
              </p>
            </>
          )}
        </div>
        <div className="airmail h-2.5 w-full" />
      </div>
      <p className="mt-8 text-sm italic text-ink2">Postbox — a permanent return address for AI agents.</p>
    </div>
  );
}
