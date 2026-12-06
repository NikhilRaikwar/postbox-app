import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Bot, Clock, FileCheck, Fingerprint, HelpCircle, Inbox as InboxIcon, Menu, Send, Settings as SettingsIcon, X,
} from "lucide-react";
import { PostboxMark, Wordmark } from "@/components/PostboxLogo";
import { useWallet } from "@/lib/wallet";
import { getHealth, inboxSummary } from "@/lib/api";
import { usePolling } from "@/lib/hooks";
import { shortAddr } from "@/lib/format";
import { toast } from "sonner";

const NAV = [
  { to: "/app", label: "Delivery Studio", icon: Send, end: true },
  { to: "/app/agents", label: "My Agents", icon: Bot },
  { to: "/app/inbox", label: "Inbox", icon: InboxIcon, badge: true },
  { to: "/app/history", label: "Delivery History", icon: Clock },
  { to: "/app/receipts", label: "Receipts", icon: FileCheck },
  { to: "/app/ens", label: "ENS Records", icon: Fingerprint },
  { to: "/app/settings", label: "Settings", icon: SettingsIcon },
];

const TITLES = {
  "/app": "Delivery Studio",
  "/app/agents": "My Agents",
  "/app/inbox": "Inbox",
  "/app/history": "Delivery History",
  "/app/receipts": "Receipts",
  "/app/ens": "ENS Records",
  "/app/settings": "Settings",
};

function EnsDiamond({ className = "h-3.5 w-3.5" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2 L19 12 L12 15 L5 12 Z" fill="#78844A" />
      <path d="M12 16.5 L19 13.5 L12 22 L5 13.5 Z" fill="#678253" />
    </svg>
  );
}

function SidebarContent({ onNavigate }) {
  const { data: unread } = usePolling(() => inboxSummary(), 10000, []);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-6 pb-6 pt-7">
        <Link to="/app" data-testid="sidebar-logo" className="flex items-center gap-2.5" onClick={onNavigate}>
          <PostboxMark className="h-8 w-8" />
          <Wordmark className="text-[22px]" />
        </Link>
      </div>
      <nav className="flex-1 space-y-1 px-3" data-testid="sidebar-nav">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-2.5 text-[14.5px] font-medium transition-colors duration-200 ${
                isActive ? "bg-postal-soft text-postal" : "text-ink2 hover:bg-[#EDE6D8] hover:text-ink"
              }`
            }
          >
            <item.icon className="h-[18px] w-[18px]" strokeWidth={item.end ? undefined : 1.8} />
            <span className="flex-1">{item.label}</span>
            {item.badge && unread?.unread > 0 && (
              <span data-testid="inbox-unread-badge" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-postal px-1.5 text-[11px] font-semibold text-white">
                {unread.unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-line px-3 py-5 text-[13px]">
        <div className="flex items-center gap-2 px-4 text-mutedtx">
          <EnsDiamond />
          Powered by ENS
        </div>
        <a href="https://docs.ens.domains" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl px-4 py-2 text-ink2 transition-colors hover:bg-[#EDE6D8] hover:text-ink">
          <HelpCircle className="h-4 w-4" />
          Help &amp; docs
        </a>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const { address, connect, connecting, hasMetaMask } = useWallet();
  const { data: health } = usePolling(() => getHealth(), 30000, []);

  const title =
    location.pathname.startsWith("/app/deliveries/")
      ? "Delivery Details"
      : location.pathname.startsWith("/app/receipts/")
      ? "Receipt"
      : TITLES[location.pathname] || "Delivery Studio";

  const handleConnect = async () => {
    try {
      await connect();
    } catch (e) {
      toast.error(e.message || "Could not connect wallet");
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 border-r border-line bg-side lg:block" data-testid="app-sidebar">
          <SidebarContent />
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/30" onClick={() => setDrawerOpen(false)} />
            <aside className="absolute left-0 top-0 h-full w-[270px] border-r border-line bg-side shadow-lift" data-testid="mobile-sidebar">
              <button
                data-testid="mobile-sidebar-close"
                onClick={() => setDrawerOpen(false)}
                className="absolute right-3 top-4 rounded-lg p-2 text-ink2 hover:bg-[#EDE6D8]"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent onNavigate={() => setDrawerOpen(false)} />
            </aside>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex h-[68px] items-center justify-between gap-4 border-b border-line bg-canvas px-4 sm:px-8" data-testid="app-header">
            <div className="flex items-center gap-3">
              <button
                data-testid="mobile-nav-open"
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg border border-line bg-paper p-2 text-ink lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="hidden items-center gap-2.5 sm:flex">
                <PostboxMark className="h-7 w-7" />
                <Wordmark className="text-xl" />
              </span>
              <span className="hidden text-line sm:inline">/</span>
              <h1 data-testid="header-page-title" className="truncate text-[15px] font-medium text-ink2">{title}</h1>
            </div>
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span
                data-testid="network-indicator"
                className="hidden items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-[13px] font-medium text-ink sm:flex"
                title={health?.rpc_ok ? "Connected to Sepolia via public RPC" : "Sepolia RPC currently unreachable"}
              >
                <span className={`h-2 w-2 rounded-full ${health?.rpc_ok ? "bg-sage" : "bg-amberp"}`} />
                Sepolia Testnet
              </span>
              {address ? (
                <button
                  data-testid="wallet-address-pill"
                  className="flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 font-mono text-[13px] text-ink transition-colors hover:bg-side"
                  onClick={handleConnect}
                  title="Click to switch account"
                >
                  <EnsDiamond />
                  {shortAddr(address)}
                </button>
              ) : (
                <button
                  data-testid="connect-wallet-button"
                  onClick={handleConnect}
                  disabled={connecting || !hasMetaMask}
                  title={hasMetaMask ? "Connect MetaMask to authorize ENS updates" : "MetaMask not detected in this browser"}
                  className="rounded-full bg-postal px-4 py-2 text-[13px] font-medium text-[#FFF6EC] transition-colors duration-200 hover:bg-postal-deep disabled:cursor-not-allowed disabled:bg-disabledbg disabled:text-mutedtx"
                >
                  {connecting ? "Connecting…" : "Connect Wallet"}
                </button>
              )}
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-postal-soft font-display text-sm font-semibold text-postal" data-testid="user-avatar">
                P
              </span>
            </div>
          </header>
          <main className="min-w-0 px-4 py-8 sm:px-8" data-testid="app-main">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
