import { useEffect } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  Database,
  LayoutDashboard,
  LifeBuoy,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import { AdminProvider, useAdmin } from "@/lib/adminContext";
import { useSession } from "@/lib/session";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/a")({
  component: AdminLayout,
});

function Shell() {
  const { hospital, loading } = useAdmin();
  const { role } = useSession();
  const t = useT();
  const navigate = useNavigate();

  useEffect(() => {
    if (role && role !== "admin") navigate({ to: "/" });
  }, [role, navigate]);

  const nav = [
    { label: t("nav_overview"), short: t("nav_home"), to: "/a/home", icon: LayoutDashboard },
    { label: t("nav_patients"), short: t("nav_patients"), to: "/a/patients", icon: Users },
    { label: t("nav_doctors"), short: t("nav_doctors"), to: "/a/doctors", icon: Stethoscope },
    { label: t("nav_hospitals"), short: t("nav_hospitals"), to: "/a/hospitals", icon: Building2 },
    { label: t("nav_analytics"), short: t("nav_stats"), to: "/a/analytics", icon: BarChart3 },
    { label: t("nav_audit"), short: t("nav_audit"), to: "/a/audit", icon: ShieldCheck },
    { label: t("nav_support_tickets"), short: t("nav_tickets"), to: "/a/tickets", icon: LifeBuoy },
    { label: t("nav_data_studio"), short: "Data", to: "/a/data-studio", icon: Database },
  ];

  return (
    <AppShell
      nav={nav}
      actorLabel={loading ? t("common_loading") : hospital?.name || t("reg_tab_hospital")}
      actorSub={hospital ? `Admin · ${hospital.city}` : ""}
      userId={hospital?.id}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-[15px] text-ink-500" role="status">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          {t("opening_hospital")}
        </div>
      ) : hospital ? (
        <Outlet />
      ) : (
        <div className="surface mt-8 p-6 text-center">
          <Building2 className="mx-auto h-7 w-7 text-ink-500" />
          <p className="mt-2 text-[17px] font-semibold text-ink">{t("not_found_hospital")}</p>
          <p className="mt-1.5 text-[15px] text-ink-500">{t("not_found_restore_hint")}</p>
        </div>
      )}
    </AppShell>
  );
}

function AdminLayout() {
  return (
    <AdminProvider>
      <Shell />
    </AdminProvider>
  );
}
