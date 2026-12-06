import { useEffect, useState } from "react";
import { toast } from "sonner";
import StatusPill from "@/components/StatusPill";
import { apiErrorMessage, getIntegrations, getSettings, saveSettings } from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet";

const inputCls =
  "h-11 w-full rounded-[10px] border border-line bg-[#FDFBF6] px-3.5 text-[14px] text-ink placeholder:text-mutedtx transition-colors duration-150 focus:border-postal focus:bg-paper focus:outline-none";

function Section({ title, children, testid }) {
  return (
    <section data-testid={testid} className="rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-7">
      <h2 className="font-display text-[22px] font-semibold text-ink">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { address, connect, disconnect, hasMetaMask } = useWallet();
  const { data: settingsData, refresh } = usePolling(() => getSettings(), 60000, []);
  const { data: integrations } = usePolling(() => getIntegrations(), 30000, []);

  const [form, setForm] = useState(null);
  useEffect(() => {
    if (settingsData?.settings && !form) setForm(settingsData.settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsData]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    try {
      await saveSettings({
        display_name: form.display_name,
        default_ens: form.default_ens,
        default_task: form.default_task,
        hold_delivery_default: !!form.hold_delivery_default,
        retry_policy: form.retry_policy,
        delivery_timeout: Number(form.delivery_timeout) || 20,
        health_interval: Number(form.health_interval) || 30,
      });
      toast.success("Settings saved");
      refresh();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  const s = form || {};

  return (
    <div className="mx-auto max-w-[900px]">
      <h1 data-testid="settings-headline" className="font-display text-[34px] font-semibold tracking-[-0.02em] text-ink">Make Postbox yours.</h1>

      <div className="mt-8 space-y-6">
        <Section title="General" testid="settings-general">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Display name</label>
              <input data-testid="settings-display-name" value={s.display_name || ""} onChange={(e) => set("display_name", e.target.value)} placeholder="Your team or agent name" className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Default return ENS address</label>
              <input data-testid="settings-default-ens" value={s.default_ens || ""} onChange={(e) => set("default_ens", e.target.value)} placeholder="agent.postbox.eth" className={`${inputCls} font-mono text-[13px]`} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Default research task</label>
              <input data-testid="settings-default-task" value={s.default_task || ""} onChange={(e) => set("default_task", e.target.value)} className={inputCls} />
            </div>
          </div>
        </Section>

        <Section title="Runtime configuration" testid="settings-runtime">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Runtime A endpoint</label>
              <input value={s.runtime_a_endpoint || "http://127.0.0.1:8002"} readOnly data-testid="settings-runtime-a" className={`${inputCls} bg-disabledbg font-mono text-[13px] text-ink2`} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Runtime B endpoint</label>
              <input value={s.runtime_b_endpoint || "http://127.0.0.1:8003"} readOnly data-testid="settings-runtime-b" className={`${inputCls} bg-disabledbg font-mono text-[13px] text-ink2`} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Health-check interval (seconds)</label>
              <input type="number" min="10" max="300" data-testid="settings-health-interval" value={s.health_interval ?? 30} onChange={(e) => set("health_interval", e.target.value)} className={inputCls} />
            </div>
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-mutedtx">
            Endpoints are fixed by the pod deployment. Operator-level changes require server access.
          </p>
        </Section>

        <Section title="Network and wallet" testid="settings-network">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-mutedtx">Active chain</div>
              <div className="mt-2 flex items-center gap-2" data-testid="settings-chain">
                <span className="h-2 w-2 rounded-full bg-sage" />
                <span className="text-[14px] text-ink">Sepolia Testnet (chain 11155111)</span>
              </div>
            </div>
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-mutedtx">Connected wallet</div>
              <div className="mt-2 font-mono text-[13px] text-ink" data-testid="settings-wallet">{address || "Not connected"}</div>
            </div>
          </div>
          <div className="mt-5 flex gap-2.5">
            <button data-testid="settings-connect-wallet" onClick={() => connect().catch((e) => toast.error(e.message))} disabled={!hasMetaMask} className="h-10 rounded-[10px] bg-postal px-5 text-[13px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep disabled:opacity-50">
              Reconnect wallet
            </button>
            <button data-testid="settings-disconnect-wallet" onClick={() => { disconnect(); toast.success("Wallet disconnected (browser-level disconnect happens in MetaMask)"); }} disabled={!address} className="h-10 rounded-[10px] border border-line bg-paper px-5 text-[13px] font-medium text-ink transition-colors hover:bg-side disabled:opacity-50">
              Disconnect wallet
            </button>
          </div>
        </Section>

        <Section title="Delivery preferences" testid="settings-delivery">
          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-cream px-4 py-3" data-testid="settings-hold-default">
            <input type="checkbox" checked={!!s.hold_delivery_default} onChange={(e) => set("hold_delivery_default", e.target.checked)} className="h-4 w-4 accent-[#C84E35]" />
            <span>
              <span className="block text-[13.5px] font-medium text-ink">Hold delivery by default</span>
              <span className="block text-[12.5px] text-mutedtx">Research completes, delivery waits until you release it</span>
            </span>
          </label>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Retry policy</label>
              <select data-testid="settings-retry-policy" value={s.retry_policy || "manual"} onChange={(e) => set("retry_policy", e.target.value)} className={`${inputCls} appearance-none`}>
                <option value="manual">Manual retry</option>
                <option value="auto">Automatic retry (up to 3 attempts)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-ink">Delivery timeout: {s.delivery_timeout ?? 20}s</label>
              <input type="range" min="10" max="60" step="5" data-testid="settings-delivery-timeout" value={s.delivery_timeout ?? 20} onChange={(e) => set("delivery_timeout", e.target.value)} className="w-full accent-[#C84E35]" />
              <p className="mt-1 text-[12px] text-mutedtx">Capped at 60s by the server for safe operation.</p>
            </div>
          </div>
        </Section>

        <Section title="Integrations" testid="settings-integrations">
          <div className="space-y-3">
            {Object.entries(integrations?.integrations || {}).map(([key, integ]) => (
              <div key={key} data-testid={`integration-${key}`} className="flex items-center justify-between gap-3 rounded-xl bg-cream px-4 py-3">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-ink">{integ.label}</div>
                  <div className="truncate text-[12px] text-mutedtx">{integ.detail}</div>
                </div>
                <StatusPill status={integ.status} />
              </div>
            ))}
            {!integrations && <div className="h-24 rounded-xl bg-disabledbg" data-testid="integrations-skeleton" />}
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-mutedtx">
            API keys live server-side only — they are never exposed to the browser.
          </p>
        </Section>

        <div className="flex justify-end pb-6">
          <button data-testid="settings-save" onClick={save} className="h-11 rounded-[10px] bg-postal px-8 text-[14px] font-medium text-[#FFF6EC] transition-colors hover:bg-postal-deep">
            Save settings
          </button>
        </div>
      </div>
    </div>
  );
}
