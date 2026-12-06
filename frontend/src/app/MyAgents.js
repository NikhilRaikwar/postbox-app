import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftRight, Check, ExternalLink, Loader2, Mail, Power, RefreshCw, Server, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import { MailboxMini } from "@/components/Doodles";
import {
  apiErrorMessage, checkAgentHealth, confirmENSUpdate, disableAgent, enableAgent, ensUpdates,
  listAgents, resolveENS, saveSettings, getSettings,
} from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet";
import { fmtDateTime, sepoliaTxUrl, shortHash, timeAgo } from "@/lib/format";

export default function MyAgents() {
  const { address, connect, hasMetaMask, writeTextRecord } = useWallet();
  const { data: agentsData, refresh: refreshAgents } = usePolling(() => listAgents(), 8000, []);
  const { data: updates, refresh: refreshUpdates } = usePolling(() => ensUpdates(), 15000, []);
  const { data: settingsData } = usePolling(() => getSettings(), 60000, []);

  const [ensName, setEnsName] = useState("");
  const [busy, setBusy] = useState(null);
  const [migrationStep, setMigrationStep] = useState(0);
  const [txHash, setTxHash] = useState(null);
  const [migrationError, setMigrationError] = useState(null);
  const [confirmedInfo, setConfirmedInfo] = useState(null);
  const [currentInbox, setCurrentInbox] = useState(null);

  const agents = agentsData?.agents || [];
  const agentB = agents.find((a) => a.id === "runtime-b");
  const agentA = agents.find((a) => a.id === "runtime-a");

  useEffect(() => {
    const def = agentsData?.destination?.ens_name || settingsData?.settings?.default_ens;
    if (def && !ensName) setEnsName(def);
    if (agentsData?.destination?.inbox) setCurrentInbox(agentsData.destination.inbox);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentsData]);

  const doResolve = async () => {
    if (!ensName.trim()) return;
    try {
      const r = await resolveENS(ensName.trim());
      setCurrentInbox(r.inbox || null);
      return r;
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  const toggleRuntime = async (agent) => {
    setBusy(agent.id);
    try {
      if (agent.online) {
        await disableAgent(agent.id);
        toast.success(`${agent.name} inbox disabled - it now reports offline`);
      } else {
        await enableAgent(agent.id);
        toast.success(`${agent.name} inbox enabled`);
      }
      refreshAgents();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const checkHealth = async (agent) => {
    setBusy(`health-${agent.id}`);
    try {
      const r = await checkAgentHealth(agent.id);
      toast.success(`${agent.name}: ${r.status} (checked just now)`);
      refreshAgents();
    } catch (e) {
      toast.error(`${agent.name}: unreachable`);
    } finally {
      setBusy(null);
    }
  };

  const steps = [
    "Confirm replacement runtime availability",
    "Authorize the ENS record update (wallet)",
    "Wait for transaction confirmation",
    "Resolve the ENS name again",
    "Confirm the new destination",
  ];

  const runMigration = async () => {
    setMigrationError(null);
    setConfirmedInfo(null);
    try {
      setMigrationStep(0);
      const health = await checkAgentHealth("runtime-b");
      if (!health.online) throw new Error("Runtime B is offline - enable its inbox before moving the address");
      setMigrationStep(1);

      if (!ensName.trim()) throw new Error("Set your ENS name first");
      if (!address) await connect();
      const target = agentB?.public_endpoint || agentB?.endpoint;
      const res = await writeTextRecord({
        ensName: ensName.trim().toLowerCase(),
        key: "postbox.inbox",
        value: target,
        onTxHash: (h) => {
          setTxHash(h);
          setMigrationStep(2);
        },
      });
      setMigrationStep(3);
      await confirmENSUpdate({
        name: ensName.trim().toLowerCase(),
        tx_hash: res.txHash,
        new_value: target,
        old_value: currentInbox,
      });
      await doResolve();
      setConfirmedInfo({ txHash: res.txHash, block: res.blockNumber, inbox: target });
      setMigrationStep(5);
      toast.success("Migration confirmed - the ENS name now points to Runtime B");
      refreshUpdates();
      refreshAgents();
    } catch (e) {
      setMigrationError(apiErrorMessage(e) || e.message);
      toast.error(apiErrorMessage(e) || e.message);
    }
  };

  return (
    <div className="mx-auto max-w-[1180px]">
      <h1 data-testid="agents-headline" className="font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">
        Meet your agents.
      </h1>
      <p className="mt-2 text-[15px] text-ink2">Different homes. One permanent identity.</p>

      <section data-testid="agents-summary" className="mt-8 grid gap-4 rounded-2xl border border-line bg-paper p-6 shadow-paper sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Connected ENS name", value: ensName || "Not set", mono: true },
          { label: "Current resolved destination", value: currentInbox || "Not set", mono: true },
          { label: "Network", value: "Sepolia Testnet" },
          { label: "Last successful resolution", value: agentsData?.destination?.timestamp ? timeAgo(agentsData.destination.timestamp) : "—" },
        ].map((f) => (
          <div key={f.label}>
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-mutedtx">{f.label}</div>
            <div data-testid={`agents-summary-${f.label.toLowerCase().replace(/\s+/g, "-")}`} className={`mt-1.5 truncate text-[14px] text-ink ${f.mono ? "font-mono text-[12.5px]" : ""}`}>
              {f.value}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        {[agentA, agentB].filter(Boolean).map((a) => (
          <div key={a.id} data-testid={`agent-card-${a.id}`} className="rounded-2xl border border-line bg-paper p-6 shadow-paper">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream shadow-paper">
                  <MailboxMini className="h-8 w-8" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">{a.name}</h2>
                  <div className="text-[13px] text-mutedtx">{a.role}</div>
                </div>
              </div>
              <StatusPill status={a.online ? "online" : a.status === "disabled" ? "disabled" : "offline"} />
            </div>
            <div className="mt-5 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-mutedtx">Endpoint</span>
                <span data-testid={`agent-endpoint-${a.id}`} className="truncate font-mono text-[12px] text-ink">{a.endpoint}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-mutedtx">Last checked</span>
                <span data-testid={`agent-last-checked-${a.id}`} className="text-ink2">{timeAgo(a.last_checked)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-mutedtx">Received deliveries</span>
                <span data-testid={`agent-received-count-${a.id}`} className="font-medium text-ink">{a.received_count}</span>
              </div>
            </div>
            <div className="mt-5 flex gap-2.5">
              <button
                data-testid={`check-health-${a.id}`}
                onClick={() => checkHealth(a)}
                disabled={busy === `health-${a.id}`}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[10px] border border-line bg-paper text-[13px] font-medium text-ink transition-colors duration-200 hover:bg-side disabled:opacity-50"
              >
                {busy === `health-${a.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Check health
              </button>
              <button
                data-testid={`toggle-inbox-${a.id}`}
                onClick={() => toggleRuntime(a)}
                disabled={busy === a.id}
                className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-[10px] px-4 text-[13px] font-medium transition-colors duration-200 disabled:opacity-50 ${
                  a.online
                    ? "border border-postal/40 bg-postal-soft text-postal hover:bg-[#F0CFC2]"
                    : "border border-sage/40 bg-sage-soft text-sage hover:bg-[#d9e2c8]"
                }`}
              >
                <Power className="h-4 w-4" />
                {a.online ? "Disable inbox" : "Enable inbox"}
              </button>
            </div>
          </div>
        ))}
      </section>

      <section id="migration" data-testid="migration-panel" className="mt-8 rounded-2xl border border-line bg-paper shadow-paper">
        <div className="border-b border-line border-dashed p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-[26px] font-semibold text-ink">Moving day!</h2>
            <span className="flex items-center gap-2 rounded-full bg-amberp-soft px-3.5 py-1.5 text-[12px] font-medium text-amberp">
              <ShieldCheck className="h-3.5 w-3.5" /> Wallet-authorized ENS update
            </span>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { label: "Original destination", value: agentA?.endpoint, testid: "migration-original" },
              { label: "Replacement destination", value: agentB?.endpoint, testid: "migration-replacement" },
              { label: "Permanent ENS identity", value: ensName || "Set in Delivery Studio / Settings", testid: "migration-ens" },
            ].map((f) => (
              <div key={f.label} className="rounded-xl bg-cream p-4">
                <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-mutedtx">{f.label}</div>
                <div data-testid={f.testid} className="mt-1.5 truncate font-mono text-[12.5px] text-ink">{f.value || "—"}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-line bg-cream p-4">
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-mutedtx">Proposed postbox.inbox record update</div>
            <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[12.5px]">
              <span data-testid="migration-record-old" className="rounded-lg bg-paper px-3 py-1.5 text-ink2 line-through decoration-postal/50">{currentInbox || "(empty)"}</span>
              <ArrowLeftRight className="h-4 w-4 text-postal" />
              <span data-testid="migration-record-new" className="rounded-lg bg-sage-soft px-3 py-1.5 text-sage">{agentB?.public_endpoint || agentB?.endpoint || "—"}</span>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-mutedtx">
              This writes the <span className="font-mono">postbox.inbox</span> text record on Sepolia through your own wallet. Postbox never asks for your private key. Use the public inbox URL above so the record works from anywhere.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <ol className="space-y-3">
            {steps.map((s, i) => {
              const done = migrationStep > i;
              const active = migrationStep === i;
              return (
                <li key={s} data-testid={`migration-step-${i}`} className="flex items-center gap-3 text-[14px]">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-semibold transition-colors duration-200 ${
                      done
                        ? "border-sage bg-sage text-white"
                        : active
                        ? "border-postal text-postal animate-pulsedot"
                        : "border-line text-mutedtx"
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={done ? "text-ink2" : "text-ink"}>{s}</span>
                </li>
              );
            })}
          </ol>

          {txHash && (
            <div data-testid="migration-tx" className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-cream px-4 py-3 text-[13px]">
              <span className="text-mutedtx">Transaction:</span>
              <a href={sepoliaTxUrl(txHash)} target="_blank" rel="noreferrer" data-testid="migration-tx-hash" className="inline-flex items-center gap-1.5 font-mono text-[12px] text-postal hover:text-postal-deep">
                {shortHash(txHash, 16)} <ExternalLink className="h-3 w-3" />
              </a>
              {confirmedInfo && <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-medium text-sage">confirmed{confirmedInfo.block ? ` · block ${confirmedInfo.block}` : ""}</span>}
            </div>
          )}
          {migrationError && (
            <p data-testid="migration-error" className="mt-4 rounded-xl bg-postal-soft px-4 py-3 text-[13px] text-postal-deep">{migrationError}</p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              data-testid="move-address-button"
              onClick={runMigration}
              disabled={migrationStep > 0 && migrationStep < 5}
              className="inline-flex items-center gap-2 rounded-xl bg-postal px-6 py-3 text-[14px] font-medium text-[#FFF6EC] transition-colors duration-200 hover:bg-postal-deep disabled:opacity-60"
            >
              <ArrowLeftRight className="h-4 w-4" />
              Move address to Runtime B
            </button>
            {!hasMetaMask && (
              <span data-testid="metamask-missing-note" className="text-[13px] text-amberp">
                MetaMask not detected in this browser - install it to authorize the record update.
              </span>
            )}
            {hasMetaMask && !address && (
              <button
                data-testid="migration-connect-wallet"
                onClick={() => connect().catch((e) => toast.error(e.message))}
                className="rounded-xl border border-line bg-paper px-5 py-3 text-[13px] font-medium text-ink transition-colors hover:bg-side"
              >
                Connect wallet first
              </button>
            )}
          </div>
        </div>
      </section>

      <section data-testid="migration-history" className="mt-8 rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-8">
        <h2 className="font-display text-[22px] font-semibold text-ink">Migration event history</h2>
        {(updates?.updates || []).length ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]" data-testid="migration-history-table">
              <thead>
                <tr className="border-b border-line text-[11.5px] uppercase tracking-[0.1em] text-mutedtx">
                  <th className="pb-3 pr-4 font-medium">Previous endpoint</th>
                  <th className="pb-3 pr-4 font-medium">Updated endpoint</th>
                  <th className="pb-3 pr-4 font-medium">Transaction</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {updates.updates.map((u, i) => (
                  <tr key={i} data-testid="migration-history-row">
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink2">{u.old_value || "(empty)"}</td>
                    <td className="py-3 pr-4 font-mono text-[12px] text-ink">{u.new_value}</td>
                    <td className="py-3 pr-4">
                      <a href={sepoliaTxUrl(u.tx_hash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-[12px] text-postal hover:text-postal-deep">
                        {shortHash(u.tx_hash, 12)} <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="py-3 pr-4"><StatusPill status={u.re_resolved ? "verified" : "researching"} /></td>
                    <td className="py-3 text-ink2">{fmtDateTime(u.confirmed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p data-testid="migration-history-empty" className="mt-4 text-sm text-ink2">
            No ENS record updates confirmed yet. Moving the address will record the transaction here.
          </p>
        )}
        <p className="mt-6 rounded-xl bg-cream px-4 py-3 text-[12.5px] leading-relaxed text-ink2">
          Note: moving the inbox address changes where results are delivered. It does not migrate the agent&rsquo;s memory, filesystem or execution state.
        </p>
      </section>
    </div>
  );
}
