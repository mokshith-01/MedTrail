import { useEffect } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import { CalendarDays, Home, Pill, UserRound, Users } from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import { DoctorProvider, useDoctor } from "@/lib/doctorContext";
import { useSession } from "@/lib/session";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/d")({
  component: DoctorLayout,
});

function Shell() {
  const { doctor, hospital, loading } = useDoctor();
  const { role } = useSession();
  const t = useT();
  const navigate = useNavigate();

  useEffect(() => {
    if (role && role !== "doctor") navigate({ to: "/" });
  }, [role, navigate]);

  const nav = [
    { label: t("common_today"), short: t("common_today"), to: "/d/home", icon: Home },
    { label: t("nav_my_patients"), short: t("nav_patients"), to: "/d/patients", icon: Users },
    { label: t("nav_appointments"), short: t("nav_agenda"), to: "/d/appointments", icon: CalendarDays },
    { label: t("nav_prescriptions"), short: t("nav_rx"), to: "/d/prescriptions", icon: Pill },
    { label: t("nav_profile_verification"), short: t("nav_profile"), to: "/d/profile", icon: UserRound },
  ];

  return (
    <AppShell
      nav={nav}
      actorLabel={loading ? t("common_loading") : doctor?.name || t("reg_tab_doctor")}
      actorSub={doctor ? `${doctor.department} · ${hospital?.name || ""}` : ""}
      userId={doctor?.id}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-[15px] text-ink-500" role="status">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          {t("opening_clinic")}
        </div>
      ) : doctor ? (
        <Outlet />
      ) : (
        <div className="surface mt-8 p-6 text-center">
          <p className="text-[17px] font-semibold text-ink">{t("not_found_doctor")}</p>
          <p className="mt-1.5 text-[15px] text-ink-500">{t("not_found_restore_hint")}</p>
        </div>
      )}
    </AppShell>
  );
}

function DoctorLayout() {
  return (
    <DoctorProvider>
      <Shell />
    </DoctorProvider>
  );
}
