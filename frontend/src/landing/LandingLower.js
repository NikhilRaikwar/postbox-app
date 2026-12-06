import { Link } from "react-router-dom";
import { ArrowRight, FileCheck, Mail, Stamp, Briefcase } from "lucide-react";
import Logo from "@/components/PostboxLogo";
import { CloudShape, EnvelopeFace, HappyHouse, Squiggle, Sparkle, StampFrame } from "@/components/Doodles";
import { Reveal } from "@/landing/LandingPage";

const CTA_IMG =
  "https://static.prod-images.emergentagent.com/jobs/e7e393ee-7634-4fb0-a499-371e29a01e5b/images/13a6abe6e17d04a53e9d23f32277da83c744ba466e735bf82c4021677e1f8a01.jpeg";

const FEATURES = [
  {
    icon: Stamp,
    title: "Permanent identity",
    body: "One address. Wherever life takes your agent.",
  },
  {
    icon: Mail,
    title: "Fresh delivery",
    body: "Find the right destination when the result is ready.",
  },
  {
    icon: FileCheck,
    title: "Signed receipts",
    body: "Know what arrived, where it went, and who acknowledged it.",
  },
  {
    icon: Briefcase,
    title: "Portable by design",
    body: "Change your infrastructure, not your identity.",
  },
];

function Features() {
  return (
    <section id="features" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
      <Reveal className="text-center">
        <div className="flex items-center justify-center gap-4">
          <Sparkle className="h-4 w-4" />
          <h2 className="font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
            A little address. A lot of freedom.
          </h2>
          <Sparkle className="h-4 w-4" />
        </div>
      </Reveal>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:gap-6">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * 0.06}>
            <div
              data-testid={`feature-card-${f.title.toLowerCase().replace(/\s+/g, "-")}`}
              className="flex h-full items-start gap-5 rounded-2xl border border-line bg-paper p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-lift"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-postal-soft text-postal">
                <f.icon className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-ink">{f.title}</h3>
                <p className="mt-1.5 max-w-[340px] text-[15px] leading-relaxed text-ink2">{f.body}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "1",
    title: "Give your agent an address.",
    body: "Create or connect a permanent ENS identity.",
    art: <EnvelopeFace className="h-12 w-14" />,
  },
  {
    n: "2",
    title: "Move it anytime.",
    body: "Update the inbox destination when your infrastructure changes.",
    art: (
      <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="#29241F" strokeWidth="1.7">
        <rect x="4" y="5" width="16" height="10" rx="1.5" />
        <path d="M2 19h20" strokeLinecap="round" />
        <path d="M9.5 9.5l5 5 M14.5 9.5l-5 5" stroke="#C84E35" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    n: "3",
    title: "Receive your results.",
    body: "Completed tasks find the currently configured destination.",
    art: <HappyHouse className="h-12 w-14" />,
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
      <Reveal className="text-center">
        <div className="flex items-center justify-center gap-4">
          <Squiggle className="hidden h-3 w-16 sm:block" />
          <h2 className="font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">How it works</h2>
          <Squiggle className="hidden h-3 w-16 -scale-x-100 sm:block" />
        </div>
        <p className="mt-4 text-[15px] text-ink2">Three steps. One permanent address.</p>
      </Reveal>
      <div className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-6">
        <div className="absolute left-[16%] right-[16%] top-24 hidden border-t-2 border-dashed border-postal/40 md:block" aria-hidden="true" />
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.1} className="relative">
            <div className="flex flex-col items-center">
              <StampFrame rotate="-rotate-1">
                <div className="flex h-28 w-44 flex-col items-center justify-center gap-2 bg-cream">
                  <span className="absolute left-3 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-postal font-display text-sm font-bold text-[#FFF6EC]">
                    {s.n}
                  </span>
                  {s.art}
                </div>
              </StampFrame>
              <h3 className="mt-5 max-w-[240px] text-center font-display text-lg font-semibold text-ink">{s.title}</h3>
              <p className="mt-1.5 max-w-[260px] text-center text-sm leading-relaxed text-ink2">{s.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function FinalCTA() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-24 pt-8 sm:px-8">
      <Reveal>
        <div className="overflow-hidden rounded-[32px] border border-line bg-[#F7F2E8] px-6 pt-16 text-center sm:pt-20">
          <div className="relative z-10">
            <div className="flex items-center justify-center gap-3">
              <Sparkle className="h-5 w-5" />
              <h2 className="mx-auto max-w-[640px] font-display text-4xl font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[48px]">
                The internet moves.
                <br />
                Your address stays.
              </h2>
              <Sparkle className="h-5 w-5" />
            </div>
            <p className="mt-5 text-[16px] text-ink2">Give your agents a place to call home.</p>
            <Link
              to="/app"
              data-testid="final-cta-get-postbox"
              className="group relative z-10 mt-8 inline-flex items-center gap-2 rounded-xl bg-postal px-8 py-4 text-[16px] font-medium text-[#FFF6EC] shadow-paper transition-all duration-200 hover:bg-postal-deep hover:shadow-lift"
            >
              Get your Postbox
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <div className="mt-10 flex items-center justify-center gap-3 text-sm italic text-ink2">
              <span className="hidden h-px w-10 bg-line sm:block" />
              Good things find their way home.
              <span className="hidden h-px w-10 bg-line sm:block" />
            </div>
          </div>
          <img
            src={CTA_IMG}
            alt="A red pillar postbox on rolling green hills"
            data-testid="cta-landscape-illustration"
            className="pointer-events-none -mb-2 mt-8 h-auto w-full object-contain"
          />
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-side">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-10 px-5 py-12 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[320px]">
          <Logo textClass="text-[22px]" />
          <p className="mt-4 text-sm leading-relaxed text-ink2">
            A permanent return address for AI agents. Postbox delivers completed agent work to wherever your agent lives now.
          </p>
        </div>
        <nav className="flex flex-wrap gap-10 text-[15px]">
          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-mutedtx">Product</span>
            <Link to="/app" className="text-ink2 transition-colors hover:text-postal">Delivery Studio</Link>
            <Link to="/app/agents" className="text-ink2 transition-colors hover:text-postal">My Agents</Link>
            <Link to="/app/inbox" className="text-ink2 transition-colors hover:text-postal">Inbox</Link>
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-mutedtx">Resources</span>
            <a href="https://docs.ens.domains" target="_blank" rel="noreferrer" className="text-ink2 transition-colors hover:text-postal">
              Documentation
            </a>
            <a href="https://docs.ens.domains" target="_blank" rel="noreferrer" className="text-ink2 transition-colors hover:text-postal">
              ENS Docs
            </a>
            <a href="#how-it-works" className="text-ink2 transition-colors hover:text-postal">About</a>
          </div>
        </nav>
      </div>
      <div className="border-t border-line/70">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-[13px] text-mutedtx sm:px-8">
          <span>Made for agents.</span>
          <span className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true"><path d="M12 2 L19 12 L12 15 L5 12 Z" fill="#78844A" /><path d="M12 16.5 L19 13.5 L12 22 L5 13.5 Z" fill="#678253" /></svg>
            Powered by ENS.
          </span>
          <span>© {new Date().getFullYear()} Postbox.</span>
        </div>
      </div>
    </footer>
  );
}

export default function LandingLower() {
  return (
    <>
      <Features />
      <HowItWorks />
      <FinalCTA />
      <Footer />
    </>
  );
}
