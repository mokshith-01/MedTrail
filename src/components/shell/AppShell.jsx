import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, LogOut, Menu as MenuIcon, X } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { useSession } from "@/lib/session";
import { LANGUAGES } from "@/lib/i18n";
import { getNotifications, markAllNotificationsRead } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function NotificationBell({ userId }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getNotifications(userId)
      .then((list) => active && setItems(list))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-ink-700 transition hover:border-teal/40 hover:text-teal"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-[320px] overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                Notifications
              </span>
              <button
                onClick={async () => {
                  await markAllNotificationsRead(userId);
                  setItems((list) => list.map((n) => ({ ...n, readAt: new Date().toISOString() })));
                }}
                className="text-[11px] font-semibold text-teal hover:underline"
              >
                Mark all read
              </button>
            </div>
            <div className="max-h-[320px] overflow-y-auto">
              {items.length === 0 && (
                <p className="px-4 py-8 text-center text-[12px] text-ink-500">Nothing yet.</p>
              )}
              {items.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "border-b border-border/60 px-4 py-3 last:border-0",
                    !n.readAt && "bg-teal-50/60",
                  )}
                >
                  <p className="text-[12.5px] font-semibold text-ink">{n.title}</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-ink-500">{n.body}</p>
                  <p className="mt-1 text-[10.5px] uppercase tracking-wide text-ink-500">
                    {relativeTime(n.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function AppShell({ nav, actorLabel, actorSub, userId, children }) {
  const { lang, set, logout, warning, stay, role } = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileNav, setMobileNav] = useState(false);

  const primary = nav.slice(0, 4);
  const menu = nav[4];

  const signOut = () => {
    logout();
    navigate({ to: "/" });
  };

  const NavList = ({ items, onNavigate }) => (
    <nav className="space-y-1">
      {items.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition",
              active
                ? "bg-teal text-white shadow-[0_8px_20px_-14px_rgba(8,8,8,0.8)]"
                : "text-ink-700 hover:bg-teal-50 hover:text-teal",
            )}
          >
            <item.icon className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-ink-500")} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[260px] flex-col border-r border-border bg-card lg:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <Logo size={34} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <NavList items={nav} />
        </div>
        <div className="border-t border-border px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-[12px] font-semibold text-teal-900">
              {actorLabel?.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-ink">{actorLabel}</p>
              <p className="truncate text-[11px] text-ink-500">{actorSub}</p>
            </div>
            <button
              onClick={signOut}
              className="rounded-lg p-1.5 text-ink-500 transition hover:bg-muted hover:text-critical"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-3 text-[10.5px] leading-snug text-ink-500">
            Prototype with fictional data. Not for clinical use.
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setMobileNav(true)}
          className="rounded-lg p-1.5 text-ink-700"
          aria-label="Open menu"
        >
          <MenuIcon className="h-5 w-5" />
        </button>
        <Logo size={28} />
        <div className="flex items-center gap-2">
          <NotificationBell userId={userId} />
        </div>
      </header>

      {/* Desktop top bar */}
      <div className="sticky top-0 z-10 hidden items-center justify-end gap-2 border-b border-border bg-background/85 px-8 py-3 backdrop-blur lg:ml-[260px] lg:flex">
        <div className="mr-auto flex items-center gap-1 rounded-full border border-border bg-card p-1">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => set({ lang: l.code })}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-medium transition",
                lang === l.code ? "bg-teal text-white" : "text-ink-500 hover:text-teal",
              )}
            >
              {l.native}
            </button>
          ))}
        </div>
        <NotificationBell userId={userId} />
      </div>

      <main id="main" className="px-4 pb-28 pt-5 lg:ml-[260px] lg:px-8 lg:pb-16 lg:pt-6">
        <div className="mx-auto w-full max-w-[1120px]">{children}</div>
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-card/98 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {[...primary, menu].filter(Boolean).map((item) => {
          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium",
                active ? "text-teal" : "text-ink-500",
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="truncate">{item.short || item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile drawer */}
      {mobileNav && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileNav(false)} />
          <div className="absolute inset-y-0 left-0 w-[80%] max-w-[300px] overflow-y-auto bg-card p-4">
            <div className="mb-4 flex items-center justify-between">
              <Logo size={30} />
              <button onClick={() => setMobileNav(false)} aria-label="Close menu">
                <X className="h-5 w-5 text-ink-500" />
              </button>
            </div>
            <NavList items={nav} onNavigate={() => setMobileNav(false)} />
            <div className="mt-6 flex items-center gap-1 rounded-full border border-border p-1">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => set({ lang: l.code })}
                  className={cn(
                    "flex-1 rounded-full px-2 py-1 text-[11px] font-medium",
                    lang === l.code ? "bg-teal text-white" : "text-ink-500",
                  )}
                >
                  {l.native}
                </button>
              ))}
            </div>
            <button
              onClick={signOut}
              className="mt-6 flex w-full items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-[13px] font-semibold text-critical"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
            <p className="mt-4 text-[10.5px] text-ink-500">
              Prototype with fictional data. Not for clinical use.
            </p>
          </div>
        </div>
      )}

      {warning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-[380px] rounded-2xl bg-card p-6">
            <h2 className="text-[16px] font-semibold text-ink">Still there?</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
              You will be signed out in 60 seconds because of inactivity, to keep these records
              private.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={stay}
                className="flex-1 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white"
              >
                Stay signed in
              </button>
              <button
                onClick={signOut}
                className="rounded-xl border border-border px-4 py-2.5 text-[13px] font-semibold text-ink-700"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}