import { useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import { apiErrorMessage, confirmENSUpdate, ensHistory, resolveENS } from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet";
import { fmtDateTime, sepoliaTxUrl, shortHash } from "@/lib/format";
import { getSettings } from "@/lib/api";

const inputCls =
  "h-11 w-full rounded-[10px] border border-line bg-[#FDFBF6] px-3.5 font-mono text-[13px] text-ink placeholder:text-mutedtx transition-colors duration-150 focus:border-postal focus:bg-paper focus:outline-none";

export default function ENSRecords() {
  const { address, connect, hasMetaMask, writeTextRecord } = useWallet();
  const { data: settingsData } = usePolling(() => getSettings(), 60000, []);
  const { data: history, refresh: refreshHistory } = usePolling(() => ensHistory(), 20000, []);

  const [name, setName] = useState("");
  const [resolution, setResolution] = useState(null);
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState(null);

  const [agentContext, setAgentContext] = useState("");
  const [inboxValue, setInboxValue] = useState("");
  const [recordState, setRecordState] = useState({}); // per-key: {phase: idle|sent|confirmed, txHash, error}

  useEffect(() => {
    const def = resolution?.name || settingsData?.settings?.default_ens;
    if (def && !name) setName(def);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsData, resolution]);

  const doResolve = async () => {
    if (!name.trim()) return;
    setResolving(true);
    setResolveError(null);
    try {
      const r = await resolveENS(name.trim());
      setResolution(r);
      if (!r.inbox) setInboxValue("");
      else setInboxValue((v) => v || r.inbox);
      if (r.empty_record) setResolveError("No resolver is set for this name on Sepolia");
      refreshHistory();
    } catch (e) {
      setResolution(null);
      setResolveError(apiErrorMessage(e));
    } finally {
      setResolving(false);
    }
  };

  const saveRecord = async (key, value, { confirmMigration = false } = {}) => {
    if (!value.trim()) return toast.error("Enter a value first");
    const current = recordState[key] || {};
    try {
      setRecordState((s) => ({ ...s, [key]: { ...current, phase: "waiting-wallet", error: null } }));
      if (!address) await connect();
      setRecordState((s) => ({ ...s, [key]: { ...current, phase: "waiting-wallet", error: null } }));
      const res = await writeTextRecord({
        ensName: name.trim().toLowerCase(),
        key,
        value: value.trim(),
        onTxHash: (h) => setRecordState((s) => ({ ...s, [key]: { phase: "tx-sent", txHash: h, error: null } })),
      });
      setRecordState((s) => ({ ...s, [key]: { phase: "confirming", txHash: res.txHash, error: null } }));
      if (confirmMigration) {
        await confirmENSUpdate({ name: name.trim().toLowerCase(), tx_hash: res.txHash, new_value: value.trim(), old_value: resolution?.inbox });
      }
      await doResolve();
      setRecordState((s) => ({ ...s, [key]: { phase: "confirmed", txHash: res.txHash, error: null } }));
      toast.success(`Record '${key}' updated and re-resolved`);
      refreshHistory();
    } catch (e) {
      const msg = apiErrorMessage(e) || e.message;
      setRecordState((s) => ({ ...s, [key]: { ...current, phase: "idle", error: msg } }));
      toast.error(msg);
    }
  };

  const RecordStateBadge = ({ k, testid }) => {
    const st = recordState[k];
    if (!st) return null;
    return (
      <span data-testid={testid} className="inline-flex items-center gap-1.5 text-[12px]">
        {st.phase === "waiting-wallet" && <span className="text-amberp">Waiting for wallet approval…</span>}
        {st.phase === "tx-sent" && st.txHash && (
          <a href={sepoliaTxUrl(st.txHash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-postal hover:text-postal-deep">
            {shortHash(st.txHash, 10)} <ExternalLink className="h-3 w-3" />
          </a>
        )}
        {st.phase === "confirming" && <span className="inline-flex items-center gap-1 text-amberp"><Loader2 className="h-3 w-3 animate-spin" /> Confirming…</span>}
        {st.phase === "confirmed" && <span className="inline-flex items-center gap-1 font-medium text-sage"><Check className="h-3.5 w-3.5" /> Confirmed &amp; re-resolved</span>}
        {st.error && <span className="text-postal-deep">{st.error}</span>}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 data-testid="ens-headline" className="font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">One name. Wherever you go.</h1>
      <p className="mt-2 text-[15px] text-ink2">Manage the permanent identity that connects your agent to its current inbox.</p>

      <section data-testid="ens-resolution-card" className="mt-8 rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-7">
        <h2 className="font-display text-[22px] font-semibold text-ink">ENS resolution</h2>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <input
            data-testid="ens-name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doResolve()}
            placeholder="yourname.eth"
            className={`${inputCls} max-w-[320px] flex-1`}
          />
          <button
            data-testid="resolve-name-button"
            onClick={doResolve}
            disabled={resolving || !name.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-postal px-6 text-[14px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep disabled:opacity-60"
          >
            {resolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Resolve name
          </button>
        </div>
        {resolveError && <p data-testid="ens-resolve-error" className="mt-4 rounded-xl bg-postal-soft px-4 py-3 text-[13px] text-postal-deep">{resolveError}</p>}
        {resolution && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="ens-resolution-grid">
            {[
              { label: "Registered ENS name", value: resolution.name },
              { label: "Network", value: "Sepolia Testnet", mono: false },
              { label: "Resolver contract", value: resolution.resolver || "No resolver" },
              { label: "Resolved ETH address", value: resolution.eth_address || "—" },
              { label: "Current inbox endpoint", value: resolution.inbox || "Not set" },
              { label: "Last resolved", value: fmtDateTime(resolution.timestamp), mono: false },
            ].map((f) => (
              <div key={f.label} className="rounded-xl bg-cream px-4 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mutedtx">{f.label}</div>
                <div data-testid={`ens-field-${f.label.toLowerCase().replace(/\s+/g, "-")}`} className={`mt-1 truncate text-[12.5px] text-ink ${f.mono === false ? "" : "font-mono"}`}>
                  {f.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section data-testid="ens-record-editor" className="mt-6 rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[22px] font-semibold text-ink">Agent records</h2>
          {!hasMetaMask && <span className="text-[12.5px] text-amberp">MetaMask required to edit records on Sepolia</span>}
          {hasMetaMask && address && <span className="font-mono text-[12px] text-ink2">wallet: {address.slice(0, 6)}…{address.slice(-4)}</span>}
        </div>

        <div className="mt-6 space-y-5">
          <div data-testid="record-postbox-inbox" className="rounded-xl border border-line p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[13.5px] font-semibold text-ink">postbox.inbox</span>
              <StatusPill status={resolution?.inbox ? "resolved" : "no_inbox_record"} dot={false} />
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink2">
              A <span className="font-medium">Postbox application-specific text record</span> — not an official ENS standard. It stores the HTTPS callback URL used for result delivery.
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <input data-testid="postbox-inbox-input" value={inboxValue} onChange={(e) => setInboxValue(e.target.value)} placeholder="http://127.0.0.1:8003" className={`${inputCls} max-w-[420px] flex-1`} />
              <button
                data-testid="save-postbox-inbox"
                onClick={() => saveRecord("postbox.inbox", inboxValue, { confirmMigration: true })}
                disabled={recordState["postbox.inbox"]?.phase === "confirming"}
                className="h-11 rounded-[10px] bg-postal px-5 text-[13px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep disabled:opacity-60"
              >
                Save record
              </button>
            </div>
            <div className="mt-2.5"><RecordStateBadge k="postbox.inbox" testid="postbox-inbox-record-state" /></div>
          </div>

          <div data-testid="record-agent-context" className="rounded-xl border border-line p-5">
            <span className="font-mono text-[13.5px] font-semibold text-ink">agent-context</span>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink2">A short description of your agent and its capabilities.</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <input data-testid="agent-context-input" value={agentContext} onChange={(e) => setAgentContext(e.target.value)} placeholder="Research agent that summarizes GitHub releases" className={`${inputCls} max-w-[420px] flex-1`} />
              <button
                data-testid="save-agent-context"
                onClick={() => saveRecord("agent-context", agentContext)}
                disabled={recordState["agent-context"]?.phase === "confirming"}
                className="h-11 rounded-[10px] border border-line bg-paper px-5 text-[13px] font-medium text-ink transition-colors hover:bg-side disabled:opacity-60"
              >
                Save record
              </button>
            </div>
            <div className="mt-2.5"><RecordStateBadge k="agent-context" testid="agent-context-record-state" /></div>
          </div>

          <div data-testid="record-a2a" className="rounded-xl border border-dashed border-line p-5">
            <span className="font-mono text-[13.5px] font-semibold text-mutedtx">agent-endpoint[a2a]</span>
            <p className="mt-1.5 text-[12.5px] text-ink2">
              Displayed only when a real compatible A2A endpoint exists. <span className="font-medium text-ink2">Not configured.</span>
            </p>
          </div>

          <div data-testid="record-eth-address" className="rounded-xl border border-dashed border-line p-5">
            <span className="font-mono text-[13.5px] font-semibold text-mutedtx">ETH address record</span>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink2">
              Used as the expected acknowledgment signer in this MVP — read-only here.
            </p>
            <div className="mt-2 font-mono text-[12.5px] text-ink2" data-testid="eth-address-record-value">
              {resolution?.eth_address || "—"}
            </div>
          </div>
        </div>
      </section>

      <section data-testid="resolution-history-card" className="mt-6 rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-7">
        <h2 className="font-display text-[22px] font-semibold text-ink">Resolution history</h2>
        {(history?.history || []).length ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[13px]" data-testid="resolution-history-table">
              <thead>
                <tr className="border-b border-line text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">
                  <th className="pb-3 pr-4 font-medium">ENS name</th>
                  <th className="pb-3 pr-4 font-medium">Resolved inbox</th>
                  <th className="pb-3 pr-4 font-medium">Timestamp</th>
                  <th className="pb-3 pr-4 font-medium">Network</th>
                  <th className="pb-3 pr-4 font-medium">Block</th>
                  <th className="pb-3 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {history.history.slice(0, 15).map((h, i) => (
                  <tr key={i} data-testid="resolution-history-row">
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink">{h.name}</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink2">{h.resolved_inbox || "—"}</td>
                    <td className="py-3 pr-4 text-ink2">{fmtDateTime(h.timestamp)}</td>
                    <td className="py-3 pr-4 text-ink2">Sepolia</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink2">{h.block ?? "—"}</td>
                    <td className="py-3"><StatusPill status={h.result} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p data-testid="resolution-history-empty" className="mt-4 text-sm text-ink2">No lookups recorded yet. Resolve a name to see live history.</p>
        )}
      </section>
    </div>
  );
}
