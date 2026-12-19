import { useEffect, useState } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  CalendarDays,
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
  UserRoundPen,
  Users,
} from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import EditProfileModal from "@/components/patient/EditProfileModal";
import { PatientProvider, usePatient } from "@/lib/patientContext";
import { useSession } from "@/lib/session";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/p")({
  component: PatientLayout,
});

export const PATIENT_NAV = [
  { label: "Home", short: "Home", to: "/p/home", icon: Home, key: "nav_home" },
  { label: "Timeline", short: "Timeline", to: "/p/timeline", icon: Activity, key: "nav_timeline" },
  { label: "Records", short: "Records", to: "/p/records", icon: FolderOpen, key: "nav_records" },
  { label: "Care", short: "Care", to: "/p/medications", icon: HeartPulse, key: "nav_care" },
  { label: "Menu", short: "Menu", to: "/p/menu", icon: Menu, key: "nav_menu" },
  { label: "Summary", to: "/p/summary", icon: FileText, key: "nav_summary" },
  { label: "Appointments", to: "/p/appointments", icon: CalendarDays, key: "nav_appointments" },
  { label: "Vaccinations", to: "/p/vaccinations", icon: Syringe, key: "nav_vaccinations" },
  { label: "Prescriptions", to: "/p/prescriptions", icon: Pill, key: "nav_prescriptions" },
  { label: "Vitals", to: "/p/vitals", icon: Stethoscope, key: "nav_vitals" },
  { label: "Family", to: "/p/family", icon: Users, key: "nav_family" },
  { label: "Share my records", to: "/p/share", icon: Share2, key: "nav_share" },
  { label: "Access log", to: "/p/access-log", icon: ShieldCheck, key: "nav_access_log" },
  { label: "Emergency card", to: "/p/emergency-card", icon: Siren, key: "nav_emergency_card" },
  { label: "Notifications", to: "/p/notifications", icon: Bell, key: "nav_notifications" },
  { label: "Settings", to: "/p/settings", icon: Settings, key: "nav_settings" },
];

function Shell() {
  const { patient, loading } = usePatient();
  const { role } = useSession();
  const t = useT();
  const navigate = useNavigate();
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  useEffect(() => {
    if (role && role !== "patient") navigate({ to: "/" });
  }, [role, navigate]);

  const nav = PATIENT_NAV.map((item) => ({
    ...item,
    label: t(item.key),
    short: item.short ? t(item.key) : undefined,
  }));

  const editProfileBtn = patient ? (
    <button
      type="button"
      onClick={() => setEditProfileOpen(true)}
      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-teal/30 bg-card px-3 text-[14px] font-semibold text-teal transition hover:bg-teal-50"
      aria-label={`${t("common_edit")} ${t("nav_profile")}`}
    >
      <UserRoundPen className="h-4 w-4 shrink-0" />
      <span className="hidden sm:inline">{t("common_edit")} {t("nav_profile")}</span>
    </button>
  ) : null;

  return (
    <AppShell
      nav={nav}
      actorLabel={loading ? t("common_loading") : patient?.name || t("reg_tab_patient")}
      actorSub={patient ? `${patient.tesseraId} · ${patient.relationLabel || t("reg_tab_patient")}` : ""}
      userId={patient?.id}
      headerActions={editProfileBtn}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-[15px] text-ink-500" role="status">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          {t("opening_records")}
        </div>
      ) : patient ? (
        <>
          <Outlet />
          <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
        </>
      ) : (
        <div className="surface mt-8 p-6 text-center">
          <p className="text-[17px] font-semibold text-ink">{t("not_found_patient")}</p>
          <p className="mt-1.5 text-[15px] text-ink-500">{t("not_found_restore_hint")}</p>
        </div>
      )}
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
