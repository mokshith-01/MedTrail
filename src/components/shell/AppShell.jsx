import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, LogOut, Menu as MenuIcon, X } from "lucide-react";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { useSession } from "@/lib/session";
import { useT } from "@/lib/i18n";
import { getNotifications, markAllNotificationsRead } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function NotificationBell({ userId }) {
  const t = useT();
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
        className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-ink-700 transition hover:border-teal/40 hover:text-teal"
        aria-label={`${t("notifications_title")}${unread ? `, ${unread}` : ""}`}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-critical px-1 text-[14px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-[340px] max-w-[90vw] overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                {t("notifications_title")}
              </span>
              <button
                onClick={async () => {
                  await markAllNotificationsRead(userId);
                  setItems((list) => list.map((n) => ({ ...n, readAt: new Date().toISOString() })));
                }}
                className="min-h-[40px] text-[14px] font-semibold text-teal hover:underline"
              >
                {t("notifications_mark_all_read")}
              </button>
            </div>
            <div className="max-h-[340px] overflow-y-auto">
              {items.length === 0 && (
                <p className="px-4 py-8 text-center text-[14px] text-ink-500">
                  {t("notifications_empty")}
                </p>
              )}
              {items.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "border-b border-border/60 px-4 py-3 last:border-0",
                    !n.readAt && "bg-teal-50/60",
                  )}
                >
                  <p className="text-[15px] font-semibold text-ink">{n.title}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-ink-500">{n.body}</p>
                  <p className="mt-1 text-[14px] text-ink-500">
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

export default function AppShell({ nav, actorLabel, actorSub, userId, headerActions, children }) {
  const { logout, warning, stay } = useSession();
  const t = useT();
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
              "flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition",
              active
                ? "bg-teal text-white shadow-[0_8px_20px_-14px_rgba(8,8,8,0.8)]"
                : "text-ink-700 hover:bg-teal-50 hover:text-teal",
            )}
          >
            <item.icon className={cn("h-5 w-5 shrink-0", active ? "text-white" : "text-ink-500")} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <a href="#main" className="skip-link">
        {t("common_skip_to_content")}
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[272px] flex-col border-r border-border bg-card lg:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <Logo size={34} />
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <NavList items={nav} />
        </div>
        <div className="border-t border-border px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[14px] font-semibold text-teal-900">
              {actorLabel?.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-ink">{actorLabel}</p>
              <p className="truncate text-[14px] text-ink-500">{actorSub}</p>
            </div>
            <button
              onClick={signOut}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-ink-500 transition hover:bg-muted hover:text-critical"
              aria-label={t("common_signout")}
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-2 border-b border-border bg-card/95 px-3 py-2 backdrop-blur lg:hidden">
        <button
          onClick={() => setMobileNav(true)}
          className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-700"
          aria-label={t("menu_open")}
        >
          <MenuIcon className="h-5 w-5" />
        </button>
        <Logo size={28} />
        <div className="flex items-center gap-1.5">
          {headerActions}
          <LanguageSwitcher compact />
          <NotificationBell userId={userId} />
        </div>
      </header>

      {/* Desktop top bar */}
      <div className="sticky top-0 z-10 hidden min-h-[68px] items-center justify-end gap-3 border-b border-border bg-background/90 px-8 py-2 backdrop-blur lg:ml-[272px] lg:flex">
        {headerActions}
        <LanguageSwitcher />
        <NotificationBell userId={userId} />
      </div>

      <main id="main" className="px-4 pb-28 pt-5 lg:ml-[272px] lg:px-8 lg:pb-16 lg:pt-6">
        <div className="mx-auto w-full max-w-[1160px]">{children}</div>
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
                "flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-2 text-[14px] font-medium",
                active ? "text-teal" : "text-ink-500",
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="max-w-full truncate">{item.short || item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile drawer */}
      {mobileNav && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileNav(false)} />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-[320px] overflow-y-auto bg-card p-4">
            <div className="mb-4 flex items-center justify-between">
              <Logo size={30} />
              <button
                onClick={() => setMobileNav(false)}
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                aria-label={t("menu_close")}
              >
                <X className="h-5 w-5 text-ink-500" />
              </button>
            </div>
            <NavList items={nav} onNavigate={() => setMobileNav(false)} />
            <div className="mt-5">
              <LanguageSwitcher className="w-full" />
            </div>
            <button
              onClick={signOut}
              className="mt-4 flex min-h-[48px] w-full items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-[15px] font-semibold text-critical"
            >
              <LogOut className="h-5 w-5" /> {t("common_signout")}
            </button>
          </div>
        </div>
      )}

      {warning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-[420px] rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <h2 className="text-[19px] font-semibold text-ink">{t("session_still_there")}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
              {t("session_timeout_body")}
            </p>
            <div className="mt-5 flex gap-2">
              <button
                onClick={stay}
                className="flex-1 rounded-xl bg-teal px-4 py-3 text-[15px] font-semibold text-white"
              >
                {t("session_stay_signed_in")}
              </button>
              <button
                onClick={signOut}
                className="rounded-xl border border-border px-4 py-3 text-[15px] font-semibold text-ink-700"
              >
                {t("common_signout")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
