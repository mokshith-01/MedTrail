import { useEffect } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  CalendarDays,
  CreditCard,
  FileText,
  FolderOpen,
  HeartPulse,
  Home,
  Menu,
  Pill,
  Settings,
  Share2,
  ShieldCheck,
  Siren,
  Stethoscope,
  Syringe,
  Users,
} from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import { PatientProvider, usePatient } from "@/lib/patientContext";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/p")({
  component: PatientLayout,
});

export const PATIENT_NAV = [
  { label: "Home", short: "Home", to: "/p/home", icon: Home },
  { label: "Timeline", short: "Timeline", to: "/p/timeline", icon: Activity },
  { label: "Records", short: "Records", to: "/p/records", icon: FolderOpen },
  { label: "Care", short: "Care", to: "/p/medications", icon: HeartPulse },
  { label: "Menu", short: "Menu", to: "/p/menu", icon: Menu },
  { label: "Summary", to: "/p/summary", icon: FileText },
  { label: "Appointments", to: "/p/appointments", icon: CalendarDays },
  { label: "Vaccinations", to: "/p/vaccinations", icon: Syringe },
  { label: "Prescriptions", to: "/p/prescriptions", icon: Pill },
  { label: "Vitals", to: "/p/vitals", icon: Stethoscope },
  { label: "Family", to: "/p/family", icon: Users },
  { label: "Share my records", to: "/p/share", icon: Share2 },
  { label: "Access log", to: "/p/access-log", icon: ShieldCheck },
  { label: "Emergency card", to: "/p/emergency-card", icon: Siren },
  { label: "Notifications", to: "/p/notifications", icon: Bell },
  { label: "Settings", to: "/p/settings", icon: Settings },
];

function Shell() {
  const { patient, actor, loading, refresh } = usePatient();
  const { role } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (role && role !== "patient") navigate({ to: "/" });
  }, [role, navigate]);

  return (
    <AppShell
      nav={PATIENT_NAV}
      actorLabel={loading ? "Loading…" : patient?.name || "Patient"}
      actorSub={patient ? `${patient.tesseraId} · ${patient.relationLabel || "Patient"}` : ""}
      userId={patient?.id}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-[13px] text-ink-500" role="status">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          Opening your records…
        </div>
      ) : patient ? (
        <Outlet />
      ) : (
        <div className="surface mt-8 p-6 text-center">
          <p className="text-[15px] font-semibold text-ink">No patient profile found</p>
          <p className="mt-1 text-[13px] text-ink-500">
            Reset the demo data from the welcome screen to restore the sample family.
          </p>
        </div>
      )}
      <span className="hidden">{refresh ? "" : ""}</span>
    </AppShell>
  );
}

function PatientLayout() {
  return (
    <PatientProvider>
      <Shell />
    </PatientProvider>
  );
}