import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Siren, Stethoscope, Users } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/login/")({
  head: () => ({ meta: [{ title: "Sign in — Meditrail" }] }),
  component: LoginChooser,
});

const ROLES = [
  {
    id: "patient",
    title: "Patient or family",
    body: "Your timeline, records and consent controls.",
    icon: Users,
  },
  {
    id: "doctor",
    title: "Doctor",
    body: "Consent-gated access to patient histories.",
    icon: Stethoscope,
  },
  {
    id: "admin",
    title: "Hospital administrator",
    body: "Patients, doctors, analytics and the audit trail.",
    icon: Building2,
  },
];

function LoginChooser() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto w-full max-w-[520px] flex-1 px-5 py-8">
        <button
          onClick={() => navigate({ to: "/" })}
          className="mb-8 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 transition hover:text-teal"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>

        <Logo size={40} />
        <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.01em] text-ink">
          Sign in to {BRAND.displayName}
        </h1>
        <p className="mt-1.5 text-[13px] text-ink-500">
          Choose the workspace you want to open.
        </p>

        <div className="mt-6 space-y-3">
          {ROLES.map((role) => (
            <Link
              key={role.id}
              to={`/login/${role.id}`}
              className="group flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-[0_16px_40px_-28px_rgba(8,8,8,0.5)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal transition group-hover:bg-teal group-hover:text-white">
                <role.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink">{role.title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-500">
                  {role.body}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-teal" />
            </Link>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="text-[13px] text-ink-700">
            New to {BRAND.displayName}?{" "}
            <Link to="/register" className="font-semibold text-teal hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <Link
          to="/emergency"
          className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-critical/30 bg-card px-4 py-2.5 text-[12.5px] font-semibold text-critical transition hover:bg-[#FBE7E5]"
        >
          <Siren className="h-4 w-4" /> Emergency responder access
        </Link>

        <p className="mt-8 border-t border-border pt-4 text-[11px] uppercase tracking-[0.14em] text-ink-500">
          {BRAND.disclaimer}
        </p>
      </div>
    </div>
  );
}