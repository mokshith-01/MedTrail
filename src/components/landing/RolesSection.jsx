import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Siren, Stethoscope, Users } from "lucide-react";

const ROLES = [
  {
    id: "patient",
    icon: Users,
    title: "Patients",
    body: "Your complete medical history in one timeline — reports, prescriptions and consultations from every hospital, with control over who sees what.",
    signIn: "/login/patient",
    register: "patient",
  },
  {
    id: "doctor",
    icon: Stethoscope,
    title: "Doctors",
    body: "Request access, then read the full history in order: consultations, labs, imaging, allergies and current medicines. Add notes and prescriptions.",
    signIn: "/login/doctor",
    register: "doctor",
  },
  {
    id: "admin",
    icon: Building2,
    title: "Hospitals",
    body: "Register patients, verify doctors, manage records and review the audit trail for your hospital's activity.",
    signIn: "/login/admin",
    register: "hospital",
  },
];

export default function RolesSection() {
  return (
    <section id="roles" className="bg-background py-16 lg:py-20">
      <div className="mx-auto max-w-[1180px] px-5">
        <div className="max-w-[60ch]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal">
            Choose your entry
          </p>
          <h2 className="mt-3 font-heading text-[27px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
            Three roles. One connected record.
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {ROLES.map((role) => (
            <article
              key={role.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal text-white">
                <role.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-heading text-[18px] font-semibold text-ink">{role.title}</h3>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-ink-500">{role.body}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link
                  to={role.signIn}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal px-3.5 py-2 text-[12.5px] font-semibold text-white transition hover:bg-teal-900"
                >
                  Sign in <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/register"
                  search={{ role: role.register }}
                  className="inline-flex items-center rounded-lg border border-border px-3.5 py-2 text-[12.5px] font-semibold text-teal transition hover:border-teal/40 hover:bg-teal-50"
                >
                  Create account
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-critical/25 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-700">
            <Siren className="mt-0.5 h-4 w-4 shrink-0 text-critical" />
            <span>
              <span className="font-semibold text-ink">Emergency responder?</span> No login needed.
              Access is time-limited to 30 minutes, requires a reason, and notifies the patient.
            </span>
          </p>
          <Link
            to="/emergency"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-critical/40 px-3.5 py-2 text-[12.5px] font-semibold text-critical transition hover:bg-[#FBE7E5]"
          >
            Emergency access
          </Link>
        </div>
      </div>
    </section>
  );
}