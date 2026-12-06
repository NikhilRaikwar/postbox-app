import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Menu, Play, X } from "lucide-react";
import Logo from "@/components/PostboxLogo";
import {
  BrokenPin, CloudShape, EnvelopeFace, HappyHouse, PlantLeaf, SadEnvelope, Squiggle,
} from "@/components/Doodles";
import LandingLower from "@/landing/LandingLower";

const HERO_IMG =
  "https://static.prod-images.emergentagent.com/jobs/e7e393ee-7634-4fb0-a499-371e29a01e5b/images/e12626c2f347f6a672b5544b38749a0e2cad473a6a4b935d4f9d7d1688ed8a03.jpeg";

export const Reveal = ({ children, delay = 0, className = "" }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 26 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 0.55, delay, ease: [0.22, 0.61, 0.36, 1] }}
  >
    {children}
  </motion.div>
);

function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { label: "How it works", href: "#how-it-works" },
    { label: "Why Postbox", href: "#why-postbox" },
    { label: "Docs", href: "https://docs.ens.domains", external: true },
  ];

  return (
    <header
      className={`sticky top-0 z-50 bg-cream transition-shadow duration-200 ${scrolled ? "shadow-[0_1px_0_0_#E4DBCE]" : ""}`}
      data-testid="landing-nav"
    >
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-4 sm:px-8">
        <Link to="/" data-testid="nav-logo-link" className="shrink-0">
          <Logo textClass="text-[26px]" />
        </Link>
        <nav className="hidden items-center gap-9 md:flex">
          {links.map((l) =>
            l.external ? (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="text-[15px] text-ink2 transition-colors duration-200 hover:text-ink">
                {l.label}
              </a>
            ) : (
              <a key={l.label} href={l.href} className="text-[15px] text-ink2 transition-colors duration-200 hover:text-ink">
                {l.label}
              </a>
            )
          )}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            to="/app"
            data-testid="nav-try-postbox"
            className="hidden rounded-xl bg-postal px-5 py-2.5 text-[15px] font-medium text-[#FFF6EC] transition-colors duration-200 hover:bg-postal-deep sm:inline-block"
          >
            Try Postbox
          </Link>
          <button
            data-testid="nav-mobile-toggle"
            onClick={() => setOpen(!open)}
            className="rounded-lg border border-line bg-paper p-2 text-ink md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-cream px-5 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {links.map((l) =>
              l.external ? (
                <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="py-1 text-ink2">
                  {l.label}
                </a>
              ) : (
                <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="py-1 text-ink2">
                  {l.label}
                </a>
              )
            )}
            <Link to="/app" data-testid="nav-mobile-try-postbox" className="mt-1 rounded-xl bg-postal px-5 py-2.5 text-center font-medium text-[#FFF6EC]">
              Try Postbox
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function EnsDiamond({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2 L19 12 L12 15 L5 12 Z" fill="#78844A" />
      <path d="M12 16.5 L19 13.5 L12 22 L5 13.5 Z" fill="#678253" />
    </svg>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden grain">
      <CloudShape className="absolute right-[8%] top-10 hidden w-28 opacity-80 lg:block" />
      <CloudShape className="absolute left-[42%] top-56 hidden w-20 opacity-60 lg:block" />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-2 lg:gap-6 lg:pb-28 lg:pt-16">
        <div className="animate-fadeup">
          <span className="inline-block rounded-full border border-line bg-[#EFE8D8] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink2">
            Special delivery for the agent era
          </span>
          <h1 className="mt-6 font-display text-[44px] font-semibold leading-[1.04] tracking-[-0.02em] text-ink sm:text-[56px] lg:text-[68px]">
            Wherever your agents go, <span className="italic text-postal">their mail follows.</span>
          </h1>
          <p className="mt-6 max-w-[480px] text-[17px] leading-relaxed text-ink2">
            Give your AI agents a permanent return address. Move anywhere, switch infrastructure, and receive completed work at the right destination.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              to="/app"
              data-testid="hero-get-postbox"
              className="group inline-flex items-center gap-2 rounded-xl bg-postal px-6 py-3.5 text-[15px] font-medium text-[#FFF6EC] shadow-paper transition-all duration-200 hover:bg-postal-deep hover:shadow-lift"
            >
              Get your Postbox
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <a
              href="#demo"
              data-testid="hero-see-it-in-action"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-6 py-3.5 text-[15px] font-medium text-ink transition-colors duration-200 hover:bg-side"
            >
              <Play className="h-4 w-4 text-postal" />
              See it in action
            </a>
          </div>
          <div className="mt-7 flex items-center gap-2 text-sm text-ink2">
            <EnsDiamond />
            Made for agents. Powered by ENS.
          </div>
        </div>
        <div className="relative">
          <PlantLeaf className="absolute -left-2 bottom-6 h-16 w-16 opacity-70 lg:-left-6" />
          <img
            src={HERO_IMG}
            alt="A vintage postal-red mailbox stuffed with envelopes, with a flying letter and dotted delivery path"
            data-testid="hero-mailbox-illustration"
            className="animate-floaty mx-auto h-auto w-[88%] max-w-[420px] drop-shadow-[0_18px_30px_rgba(41,36,31,0.10)] sm:w-[64%] sm:max-w-[520px] lg:max-w-[560px]"
          />
        </div>
      </div>
    </section>
  );
}

function Problem() {
  return (
    <section id="why-postbox" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
      <Reveal className="text-center">
        <div className="flex items-center justify-center gap-4">
          <Squiggle className="hidden h-3 w-20 sm:block" />
          <h2 className="font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
            Agents move. Old addresses don&rsquo;t.
          </h2>
          <Squiggle className="hidden h-3 w-20 -scale-x-100 sm:block" />
        </div>
        <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-relaxed text-ink2">
          When an agent changes servers or moves to a different environment, its unfinished work shouldn&rsquo;t disappear.
        </p>
      </Reveal>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <Reveal delay={0.05}>
          <div data-testid="panel-old-way" className="h-full rounded-3xl border border-line bg-[#F8E7D9] p-8 transition-transform duration-200 hover:-translate-y-1">
            <span className="inline-block rounded-full bg-postal-soft px-4 py-1.5 text-sm font-medium text-postal-deep">The old way</span>
            <div className="relative mt-8 flex h-36 items-center justify-center gap-2 sm:gap-8">
              <div className="animate-floaty-slow"><SadEnvelope className="h-24 w-28" /></div>
              <svg viewBox="0 0 120 30" className="h-8 w-20 sm:w-28" aria-hidden="true">
                <path d="M4 22 Q 40 4 76 18" fill="none" stroke="#B78B41" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="5 7" className="route-dash" opacity="0.75" />
              </svg>
              <div className="animate-floaty-slow" style={{ animationDelay: "1.2s" }}><BrokenPin className="h-20 w-20" /></div>
            </div>
            <p className="mt-6 text-center font-medium text-ink">Server moved. Address expired. Delivery failed.</p>
            <p className="mt-2 text-center text-sm leading-relaxed text-ink2">
              The address is tied to one place. Move your agent, and deliveries can fail.
            </p>
          </div>
        </Reveal>
        <Reveal delay={0.12}>
          <div data-testid="panel-postbox-way" className="h-full rounded-3xl border border-line bg-sage-soft p-8 transition-transform duration-200 hover:-translate-y-1">
            <span className="inline-block rounded-full bg-white/80 px-4 py-1.5 text-sm font-medium text-sage">The Postbox way</span>
            <div className="relative mt-8 flex h-36 items-center justify-center gap-2 sm:gap-8">
              <div className="animate-floaty" style={{ animationDuration: "4.5s" }}><EnvelopeFace className="h-20 w-24" /></div>
              <svg viewBox="0 0 120 30" className="h-8 w-20 sm:w-28" aria-hidden="true">
                <path d="M4 20 Q 40 2 76 14" fill="none" stroke="#C84E35" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="5 7" className="route-dash" />
              </svg>
              <div className="animate-floaty-slow" style={{ animationDelay: "0.8s" }}><HappyHouse className="h-24 w-28" /></div>
            </div>
            <p className="mt-6 text-center font-medium text-ink">New server. Same identity. Result delivered.</p>
            <p className="mt-2 text-center text-sm leading-relaxed text-ink2">
              Keep the same address, and Postbox will find your agent&rsquo;s new home.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function MoveDemo() {
  const [moving, setMoving] = useState(false);
  const [moved, setMoved] = useState(false);
  const move = () => {
    if (moving || moved) return;
    setMoving(true);
    setTimeout(() => {
      setMoved(true);
      setMoving(false);
    }, 1300);
  };
  return (
    <section id="demo" className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8">
      <Reveal>
        <div className="overflow-hidden rounded-[28px] border border-line bg-paper shadow-paper">
          <div className="airmail h-2.5 w-full" />
          <div className="grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <h3 className="font-display text-4xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[44px]">
                Go ahead.
                <br />
                Move your agent.
              </h3>
              <p className="mt-4 max-w-[360px] text-[15px] leading-relaxed text-ink2">
                The same return address can still find a new home.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  data-testid="demo-move-agent-button"
                  onClick={move}
                  disabled={moving || moved}
                  className="inline-flex items-center gap-2 rounded-full bg-postal px-6 py-3 text-[15px] font-medium text-[#FFF6EC] transition-all duration-200 hover:bg-postal-deep disabled:cursor-not-allowed disabled:bg-disabledbg disabled:text-mutedtx"
                >
                  {moved ? "Agent moved" : moving ? "Moving…" : "Move agent"}
                </button>
                {moved && (
                  <button
                    data-testid="demo-reset-button"
                    onClick={() => setMoved(false)}
                    className="rounded-full border border-line bg-paper px-5 py-3 text-sm font-medium text-ink2 transition-colors duration-200 hover:bg-side"
                  >
                    Reset
                  </button>
                )}
              </div>
              <p className="mt-6 text-xs leading-relaxed text-mutedtx">
                Interactive product illustration. The live workspace performs real ENS resolution on Sepolia.
              </p>
            </div>
            <div>
              <div className="mx-auto flex w-fit flex-col items-center gap-1.5 rounded-2xl border border-line bg-cream px-5 py-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mutedtx">Return address (stays the same)</span>
                <span className="flex items-center gap-2 rounded-full bg-paper px-4 py-1.5 font-mono text-[13px] text-ink shadow-paper">
                  <EnvelopeFace className="h-4 w-5" /> agent@postbox.eth
                </span>
              </div>
              <div className="relative mt-8 flex items-center justify-between gap-2 sm:gap-4">
                <div data-testid="demo-runtime-a" className="w-32 shrink-0 rounded-2xl border border-line bg-[#F1ECE1] p-4 text-center sm:w-40">
                  <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-paper shadow-paper ${moving ? "animate-pulsedot" : ""}`}>
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#29241F" strokeWidth="1.8"><rect x="4" y="5" width="16" height="10" rx="1.5" /><path d="M2 19h20" strokeLinecap="round" /></svg>
                  </div>
                  <div className="mt-2 text-sm font-medium text-ink">Runtime A</div>
                  <div className="text-[11px] text-mutedtx">{moved ? "Old home" : "Current home"}</div>
                </div>
                <div className="relative h-14 flex-1">
                  <svg viewBox="0 0 200 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
                    <path d="M8 28 Q 100 -6 192 16" fill="none" stroke="#C84E35" strokeWidth="2.6" strokeLinecap="round" className="route-dash" opacity="0.7" />
                  </svg>
                  <div
                    className="absolute top-1/2 transition-all duration-[1200ms] ease-in-out"
                    style={{ left: moved ? "72%" : "18%", transform: "translate(-50%,-50%) rotate(-8deg)", transitionTimingFunction: "cubic-bezier(0.45,0.05,0.35,1)" }}
                    data-testid="demo-flying-envelope"
                  >
                    <div className={moving ? "animate-floaty" : ""} style={moving ? { animationDuration: "0.7s" } : undefined}>
                      <EnvelopeFace className="h-10 w-12 drop-shadow" />
                    </div>
                  </div>
                </div>
                <div
                  data-testid="demo-runtime-b"
                  className={`w-32 shrink-0 rounded-2xl border p-4 text-center transition-colors duration-300 sm:w-40 ${moved ? "border-sage/40 bg-sage-soft" : "border-line bg-[#F1ECE1] opacity-80"}`}
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-paper shadow-paper">
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#29241F" strokeWidth="1.8"><rect x="4" y="5" width="16" height="10" rx="1.5" /><path d="M2 19h20" strokeLinecap="round" /></svg>
                    {moved && <span className="absolute ml-5 -mt-6 flex h-5 w-5 items-center justify-center rounded-full bg-sage text-white"><svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="white" strokeWidth="2.5"><path d="M2 6l3 3 5-6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
                  </div>
                  <div className="mt-2 text-sm font-medium text-ink">Runtime B</div>
                  <div className="text-[11px] text-mutedtx">{moved ? "New home" : "Standing by"}</div>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-[13px]">
                <span className="flex items-center gap-2 rounded-full bg-cream px-4 py-1.5 text-ink2">
                  Agent identity: <span className="font-mono text-ink">agent@postbox.eth</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 text-[11px] font-medium text-sage">
                    <span className="h-1.5 w-1.5 rounded-full bg-sage" /> Online
                  </span>
                </span>
                <span data-testid="demo-current-destination" className="flex items-center gap-2 rounded-full bg-cream px-4 py-1.5 text-ink2">
                  Current destination:
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${moved ? "bg-sage-soft text-sage" : "bg-postal-soft text-postal-deep"}`}>
                    Runtime {moved ? "B" : "A"}
                  </span>
                </span>
              </div>
            </div>
          </div>
          <div className="airmail h-2.5 w-full" />
        </div>
      </Reveal>
      <Reveal className="mt-10 text-center">
        <Link
          to="/app"
          data-testid="demo-try-workspace"
          className="group inline-flex items-center gap-2 font-display text-xl font-semibold text-postal transition-colors duration-200 hover:text-postal-deep"
        >
          Try the live workspace
          <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </Reveal>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <Nav />
      <main>
        <Hero />
        <Problem />
        <MoveDemo />
        <LandingLower />
      </main>
    </div>
  );
}
