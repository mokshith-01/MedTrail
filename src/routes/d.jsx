import { useEffect } from "react";
import { Outlet, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CalendarDays,
  ClipboardList,
  Home,
  Pill,
  UserRound,
  Users,
} from "lucide-react";
import AppShell from "@/components/shell/AppShell";
import { DoctorProvider, useDoctor } from "@/lib/doctorContext";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/d")({
  component: DoctorLayout,
});

const NAV = [
  { label: "Today", short: "Today", to: "/d/home", icon: Home },
  { label: "My patients", short: "Patients", to: "/d/patients", icon: Users },
  { label: "Appointments", short: "Agenda", to: "/d/appointments", icon: CalendarDays },
  { label: "Prescriptions", short: "Rx", to: "/d/prescriptions", icon: Pill },
  { label: "Profile & verification", short: "Profile", to: "/d/profile", icon: UserRound },
];

function Shell() {
  const { doctor, hospital, loading } = useDoctor();
  const { role } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (role && role !== "doctor") navigate({ to: "/" });
  }, [role, navigate]);

  return (
    <AppShell
      nav={NAV}
      actorLabel={loading ? "Loading…" : doctor?.name || "Doctor"}
      actorSub={doctor ? `${doctor.department} · ${hospital?.name || ""}` : ""}
      userId={doctor?.id}
    >
      {loading ? (
        <div className="flex items-center gap-3 py-16 text-[13px] text-ink-500" role="status">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          Opening your clinic…
        </div>
      ) : doctor ? (
        <Outlet />
      ) : (
        <div className="surface mt-8 p-6 text-center">
          <p className="text-[15px] font-semibold text-ink">Doctor profile not found</p>
          <p className="mt-1 text-[13px] text-ink-500">Reset the demo data from the welcome screen.</p>
        </div>
      )}
      <span className="hidden">
        <ClipboardList className="h-3 w-3" />
      </span>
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