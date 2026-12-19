import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  CalendarDays,
  CreditCard,
  FileText,
  FolderOpen,
  HeartPulse,
  Pill,
  Settings,
  Share2,
  ShieldCheck,
  Siren,
  Stethoscope,
  Syringe,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/Primitives";
import { usePatient } from "@/lib/patientContext";

export const Route = createFileRoute("/p/menu")({
  head: () => ({ meta: [{ title: "Menu — Meditrail" }] }),
  component: MenuPage,
});

const SECTIONS = [
  {
    title: "Your health",
    items: [
      { to: "/p/timeline", label: "Full timeline", icon: Activity },
      { to: "/p/records", label: "Reports & uploads", icon: FolderOpen },
      { to: "/p/vitals", label: "Home readings", icon: Stethoscope },
      { to: "/p/medications", label: "Medicines", icon: HeartPulse },
      { to: "/p/prescriptions", label: "Prescriptions", icon: Pill },
      { to: "/p/vaccinations", label: "Vaccinations", icon: Syringe },
    ],
  },
  {
    title: "Care & sharing",
    items: [
      { to: "/p/appointments", label: "Appointments", icon: CalendarDays },
      { to: "/p/summary", label: "One-page summary", icon: FileText },
      { to: "/p/share", label: "Share my records", icon: Share2 },
      { to: "/p/access-log", label: "Access log", icon: ShieldCheck },
      { to: "/p/family", label: "Family", icon: Users },
      { to: "/p/emergency-card", label: "Emergency card", icon: Siren },
    ],
  },
  {
    title: "Account",
    items: [
      { to: "/p/notifications", label: "Notifications", icon: Bell },
      { to: "/p/settings", label: "Settings & help", icon: Settings },
    ],
  },
];

function MenuPage() {
  const { patient } = usePatient();
  return (
    <div>
      <PageHeader
        title="Menu"
        subtitle={patient ? `${patient.name} · ${patient.tesseraId}` : ""}
      />
      {SECTIONS.map((section) => (
        <section key={section.title} className="mb-6">
          <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-500">
            {section.title}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {section.items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="surface flex items-center gap-2.5 p-3.5 transition hover:-translate-y-0.5 hover:border-teal/40"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal">
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="text-[12.5px] font-semibold leading-snug text-ink">{item.label}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-500">
        <CreditCard className="h-3 w-3" /> Prototype with fictional data. Not for clinical use.
      </p>
    </div>
  );
}