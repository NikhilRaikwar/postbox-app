import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot, Clock, ExternalLink, Github, Loader2, Mail, Power, RefreshCw, Send, Server, X,
} from "lucide-react";
import { toast } from "sonner";
import { HeartEnvelope } from "@/components/Doodles";
import StatusPill from "@/components/StatusPill";
import ProgressTracker from "@/components/ProgressTracker";
import {
  apiErrorMessage, createJob, disableAgent, enableAgent, listAgents, listJobs, resolveENS,
} from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { fmtDateTime, fmtTime } from "@/lib/format";

function FieldLabel({ children }) {
  return <label className="mb-1.5 block text-[13px] font-medium text-ink">{children}</label>;
}

const inputCls =
  "h-11 w-full rounded-[10px] border border-line bg-[#FDFBF6] px-3.5 text-[14px] text-ink placeholder:text-mutedtx transition-colors duration-150 focus:border-postal focus:bg-paper focus:outline-none";

export default function DeliveryStudio() {
  const navigate = useNavigate();
  const { data: jobsData, loading, refresh: refreshJobs } = usePolling(() => listJobs({}), 3000, []);
  const { data: agentsData, refresh: refreshAgents } = usePolling(() => listAgents(), 8000, []);

  const [repo, setRepo] = useState("");
  const [task, setTask] = useState("Summarize the latest GitHub release.");
  const [ensName, setEnsName] = useState("");
  const [hold, setHold] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolution, setResolution] = useState(null);
  const [resolveError, setResolveError] = useState(null);
  const [sending, setSending] = useState(false);
  const [busyAgent, setBusyAgent] = useState(null);

  const jobs = jobsData?.jobs || [];
  const activeJob = jobs.find((j) => !["delivered", "failed"].includes(j.state));
  const latestFailed = !activeJob ? jobs.find((j) => j.state === "failed") : null;
  const shownJob = activeJob || latestFailed;

  const doResolve = async (name) => {
    const n = (name ?? ensName).trim();
    if (!n) return;
    setResolving(true);
    setResolveError(null);
    try {
      const r = await resolveENS(n);
      setResolution(r);
      if (!r.inbox) {
        setResolveError(r.empty_record ? "No resolver set for this name on Sepolia" : "No postbox.inbox record found on this name yet");
      }
    } catch (e) {
      setResolution(null);
      setResolveError(apiErrorMessage(e));
    } finally {
      setResolving(false);
    }
  };

  const onEnsChange = (v) => {
    setEnsName(v);
    setResolution(null);
    setResolveError(null);
    clearTimeout(window.__ensDebounce);
    if (v.includes(".")) {
      window.__ensDebounce = setTimeout(() => doResolve(v), 900);
    }
  };

  const sendTask = async () => {
    if (!repo.trim()) return toast.error("Enter a public GitHub repository URL");
    if (!ensName.trim()) return toast.error("Enter your ENS return address");
    if (!resolution?.inbox && !resolveError) await doResolve();
    if (resolveError || !resolution?.inbox) {
      return toast.error(resolveError || "Resolve a working ENS return address first");
    }
    setSending(true);
    try {
      const r = await createJob({ repo_url: repo.trim(), task: task.trim(), ens_name: ensName.trim().toLowerCase(), hold_delivery: hold });
      toast.success(`Task dispatched - ${r.job.job_id}`);
      refreshJobs();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const toggleRuntime = async (agent) => {
    setBusyAgent(agent.id);
    try {
      if (agent.online) {
        await disableAgent(agent.id);
        toast.success(`${agent.name} inbox disabled`);
      } else {
        await enableAgent(agent.id);
        toast.success(`${agent.name} inbox enabled`);
      }
      refreshAgents();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusyAgent(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px]">
      <div className="mb-8 flex items-start justify-between gap-6">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-postal">Delivery Studio</div>
          <h1 data-testid="studio-headline" className="mt-2 max-w-[640px] font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[38px]">
            Send a task. Move your agent. Get the result.
          </h1>
          <p className="mt-3 max-w-[520px] text-[15px] text-ink2">
            Give an AI agent a task, change its runtime, and watch the result find its new home.
          </p>
        </div>
        <HeartEnvelope className="mt-2 hidden h-20 w-20 shrink-0 lg:block" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <section data-testid="create-delivery-card" className="rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-7">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-postal-soft text-postal">
                <Mail className="h-5 w-5" />
              </span>
              <h2 className="font-display text-[22px] font-semibold text-ink">Create a new delivery</h2>
            </div>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel>GitHub Repository</FieldLabel>
                <div className="relative">
                  <Github className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" />
                  <input
                    data-testid="input-github-repo"
                    value={repo}
                    onChange={(e) => setRepo(e.target.value)}
                    placeholder="github.com/owner/repo"
                    className={`${inputCls} pl-10`}
                  />
                </div>
              </div>
              <div>
                <FieldLabel>Task</FieldLabel>
                <div className="relative">
                  <RefreshCw className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink2" />
                  <input data-testid="input-task" value={task} onChange={(e) => setTask(e.target.value)} className={`${inputCls} pl-10`} />
                </div>
              </div>
            </div>
            <div className="mt-5">
              <FieldLabel>Return Address (ENS)</FieldLabel>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path d="M12 2 L19 12 L12 15 L5 12 Z" fill="#78844A" /><path d="M12 16.5 L19 13.5 L12 22 L5 13.5 Z" fill="#678253" /></svg>
                  </span>
                  <input
                    data-testid="input-ens-return-address"
                    value={ensName}
                    onChange={(e) => onEnsChange(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && doResolve()}
                    placeholder="yourname.eth"
                    className={`${inputCls} pl-10 font-mono text-[13px]`}
                  />
                </div>
                <div className="flex gap-2.5">
                  <button
                    data-testid="button-resolve-ens"
                    onClick={() => doResolve()}
                    disabled={resolving || !ensName.trim()}
                    className="h-11 flex-1 rounded-[10px] border border-line bg-paper px-4 text-[13px] font-medium text-ink transition-colors duration-200 hover:bg-side disabled:opacity-50 sm:flex-none"
                  >
                    {resolving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Resolve"}
                  </button>
                  <button
                    data-testid="button-send-task"
                    onClick={sendTask}
                    disabled={sending}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-postal px-6 text-[14px] font-medium text-[#FFF6EC] transition-colors duration-200 hover:bg-postal-deep disabled:opacity-60 sm:flex-none"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send Task
                  </button>
                </div>
              </div>
              {resolution && (
                <div data-testid="ens-resolution-result" className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="text-ink2">Resolved:</span>
                  {resolution.inbox ? (
                    <span className="rounded-full bg-sage-soft px-3 py-1 font-mono text-[12px] text-sage">{resolution.inbox}</span>
                  ) : (
                    <span className="rounded-full bg-amberp-soft px-3 py-1 text-[12px] text-amberp">No postbox.inbox record set</span>
                  )}
                  {resolution.eth_address && <span className="font-mono text-[12px] text-mutedtx">{resolution.eth_address}</span>}
                </div>
              )}
              {resolveError && (
                <p data-testid="ens-resolution-error" className="mt-3 text-[13px] text-postal-deep">
                  {resolveError}
                </p>
              )}
              <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-cream px-4 py-3" data-testid="hold-delivery-toggle">
                <input type="checkbox" checked={hold} onChange={(e) => setHold(e.target.checked)} className="h-4 w-4 accent-[#C84E35]" />
                <span>
                  <span className="block text-[13.5px] font-medium text-ink">Hold delivery</span>
                  <span className="block text-[12.5px] text-mutedtx">Finish the research, then wait while you move the agent - release when ready</span>
                </span>
              </label>
            </div>
          </section>

          <section data-testid="active-delivery-card" className="rounded-2xl border border-line bg-paper p-6 shadow-paper sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-postal-soft text-postal">
                  <RefreshCw className={`h-5 w-5 ${activeJob ? "animate-spin" : ""}`} style={activeJob ? { animationDuration: "2.5s" } : {}} />
                </span>
                <h2 className="font-display text-[22px] font-semibold text-ink">Active Delivery</h2>
              </div>
              {shownJob && (
                <div className="flex items-center gap-3">
                  <span data-testid="active-job-id" className="font-mono text-[12.5px] text-mutedtx">Job #{shownJob.job_id}</span>
                  <Link to={`/app/deliveries/${shownJob.job_id}`} data-testid="open-active-job-link" className="text-[13px] font-medium text-postal hover:text-postal-deep">
                    Open tracking →
                  </Link>
                </div>
              )}
            </div>

            {loading ? (
              <div className="mt-8 space-y-4" data-testid="active-delivery-skeleton">
                <div className="h-6 w-2/3 rounded bg-disabledbg" />
                <div className="h-16 rounded-xl bg-disabledbg" />
              </div>
            ) : shownJob ? (
              <div className="mt-6">
                <ProgressTracker state={shownJob.state} />
                <div className="mt-6 grid gap-3 rounded-xl bg-cream p-4 sm:grid-cols-2" data-testid="active-delivery-meta">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-paper shadow-paper">
                      <Github className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <div className="text-[11.5px] text-mutedtx">Running research on:</div>
                      <div className="text-[13.5px] font-medium text-ink">{shownJob.repo_full_name}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-paper shadow-paper">
                      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path d="M12 2 L19 12 L12 15 L5 12 Z" fill="#78844A" /><path d="M12 16.5 L19 13.5 L12 22 L5 13.5 Z" fill="#678253" /></svg>
                    </span>
                    <div>
                      <div className="text-[11.5px] text-mutedtx">Return address:</div>
                      <div className="flex items-center gap-1.5 font-mono text-[13px] font-medium text-ink">
                        {shownJob.ens_name}
                        <a href={`https://app.ens.domains/${shownJob.ens_name}`} target="_blank" rel="noreferrer" className="text-mutedtx hover:text-postal">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                  {shownJob.state === "failed" && (
                    <div data-testid="active-job-error" className="rounded-lg bg-postal-soft px-4 py-2.5 text-[13px] text-postal-deep sm:col-span-2">
                      {shownJob.error} —{" "}
                      <button
                        data-testid="retry-active-job-button"
                        className="font-medium underline"
                        onClick={async () => {
                          const { retryJob } = await import("@/lib/api");
                          try {
                            await retryJob(shownJob.job_id);
                            toast.success("Retrying - same job ID preserved");
                            refreshJobs();
                          } catch (e) {
                            toast.error(apiErrorMessage(e));
                          }
                        }}
                      >
                        Retry delivery
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div data-testid="active-delivery-empty" className="mt-8 rounded-xl border border-dashed border-line bg-cream px-6 py-10 text-center">
                <p className="font-medium text-ink">No deliveries in progress.</p>
                <p className="mt-1 text-sm text-ink2">Send your first task to get started.</p>
              </div>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section data-testid="my-agents-summary-card" className="rounded-2xl border border-line bg-paper p-6 shadow-paper">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1ECE1] text-ink2">
                  <Bot className="h-5 w-5" />
                </span>
                <h2 className="font-display text-[21px] font-semibold text-ink">My Agents</h2>
              </div>
              <Link to="/app/agents" data-testid="manage-agents-link" className="flex items-center gap-1 text-[13px] font-medium text-postal hover:text-postal-deep">
                Manage <span>→</span>
              </Link>
            </div>
            <div className="mt-5 space-y-4">
              {(agentsData?.agents || []).map((a) => (
                <div key={a.id} data-testid={`agent-row-${a.id}`} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cream shadow-paper">
                      <Server className="h-5 w-5 text-ink2" />
                    </span>
                    <div>
                      <div className="text-[14px] font-medium text-ink">{a.name}</div>
                      <div className="text-[12px] text-mutedtx">{a.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusPill status={a.online ? "online" : a.status === "disabled" ? "disabled" : "offline"} />
                    <button
                      data-testid={`power-toggle-${a.id}`}
                      onClick={() => toggleRuntime(a)}
                      disabled={busyAgent === a.id}
                      title={a.online ? "Disable inbox" : "Enable inbox"}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-ink2 transition-colors duration-200 hover:bg-postal-soft hover:text-postal disabled:opacity-50"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {agentsData?.destination && (
                <div data-testid="current-ens-destination" className="rounded-xl bg-cream px-4 py-3 text-[13px]">
                  <span className="text-mutedtx">Current ENS destination: </span>
                  {agentsData.destination.inbox ? (
                    <span className="font-mono text-[12px] text-ink">{agentsData.destination.inbox}</span>
                  ) : (
                    <span className="text-amberp">not set</span>
                  )}
                </div>
              )}
              <button
                data-testid="move-ens-address-button"
                onClick={() => navigate("/app/agents#migration")}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-postal/40 bg-postal-soft px-4 py-3 text-[14px] font-medium text-postal transition-colors duration-200 hover:bg-[#F0CFC2]"
              >
                <RefreshCw className="h-4 w-4" />
                Move ENS Address to Runtime B
              </button>
            </div>
          </section>

          <section data-testid="recent-deliveries-card" className="rounded-2xl border border-line bg-paper p-6 shadow-paper">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1ECE1] text-ink2">
                  <Clock className="h-5 w-5" />
                </span>
                <h2 className="font-display text-[21px] font-semibold text-ink">Recent Deliveries</h2>
              </div>
              <Link to="/app/history" data-testid="view-all-deliveries-link" className="text-[13px] font-medium text-postal hover:text-postal-deep">
                View All →
              </Link>
            </div>
            <div className="mt-4 divide-y divide-line">
              {jobs.slice(0, 4).map((j) => (
                <Link key={j.id} to={`/app/deliveries/${j.job_id}`} data-testid={`recent-delivery-${j.job_id}`} className="flex items-center gap-3 py-3 transition-colors duration-150 hover:bg-cream/60">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream">
                    <Github className="h-4 w-4 text-ink" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium text-ink">{j.task}</div>
                    <div className="font-mono text-[11.5px] text-mutedtx">{j.job_id}</div>
                  </div>
                  <StatusPill status={j.state} />
                </Link>
              ))}
              {jobs.length === 0 && !loading && (
                <div data-testid="recent-deliveries-empty" className="py-8 text-center text-sm text-ink2">
                  Nothing yet - your deliveries will appear here.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
