import { useEffect } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  LayoutDashboard,
  LifeBuoy,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import { AdminProvider, useAdmin } from "@/lib/adminContext";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/a")({
  component: AdminLayout,
});

const NAV = [
  { label: "Overview", short: "Home", to: "/a/home", icon: LayoutDashboard },
  { label: "Patients", short: "Patients", to: "/a/patients", icon: Users },
  { label: "Doctors", short: "Doctors", to: "/a/doctors", icon: Stethoscope },
  { label: "Analytics", short: "Stats", to: "/a/analytics", icon: BarChart3 },
  { label: "Audit log", short: "Audit", to: "/a/audit", icon: ShieldCheck },
  { label: "Support tickets", short: "Tickets", to: "/a/tickets", icon: LifeBuoy },
];

function Shell() {
  const { hospital, loading } = useAdmin();
  const { role } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (role && role !== "admin") navigate({ to: "/" });
  }, [role, navigate]);

  return (
    <AppShell
      nav={NAV}
      actorLabel={loading ? "Loading…" : hospital?.name || "Hospital"}
      actorSub={hospital ? `Admin · ${hospital.city}` : ""}
      userId={hospital?.id}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-[13px] text-ink-500" role="status">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          Opening the hospital workspace…
        </div>
      ) : hospital ? (
        <Outlet />
      ) : (
        <div className="surface mt-8 p-6 text-center">
          <Building2 className="mx-auto h-6 w-6 text-ink-500" />
          <p className="mt-2 text-[15px] font-semibold text-ink">Hospital not found</p>
          <p className="mt-1 text-[13px] text-ink-500">Reset the demo data from the welcome screen.</p>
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