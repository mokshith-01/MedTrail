import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Siren, Stethoscope, Users } from "lucide-react";
import { useT } from "@/lib/i18n";

export default function RolesSection() {
  const t = useT();
  const roles = [
    {
      id: "patient",
      icon: Users,
      title: t("landing_role_patient"),
      body: t("landing_role_patient_body"),
      signIn: "/login/patient",
      register: "patient",
    },
    {
      id: "doctor",
      icon: Stethoscope,
      title: t("landing_role_doctor"),
      body: t("landing_role_doctor_body"),
      signIn: "/login/doctor",
      register: "doctor",
    },
    {
      id: "admin",
      icon: Building2,
      title: t("landing_role_hospital"),
      body: t("landing_role_hospital_body"),
      signIn: "/login/admin",
      register: "hospital",
    },
  ];

  return (
    <section id="roles" className="bg-background py-16 lg:py-20">
      <div className="mx-auto max-w-[1180px] px-5">
        <div className="max-w-[60ch]">
          <p className="text-[14px] font-semibold uppercase tracking-[0.1em] text-teal">
            {t("landing_roles_eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
            {t("landing_roles_title")}
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {roles.map((role) => (
            <article
              key={role.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal text-white">
                <role.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-heading text-[19px] font-semibold text-ink">{role.title}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-500">{role.body}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link
                  to={role.signIn}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-teal px-4 py-2 text-[14px] font-semibold text-white transition hover:bg-teal-900"
                >
                  {t("common_signin")} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register"
                  search={{ role: role.register }}
                  className="inline-flex min-h-[48px] items-center rounded-xl border border-border px-4 py-2 text-[14px] font-semibold text-teal transition hover:border-teal/40 hover:bg-teal-50"
                >
                  {t("common_create_account")}
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-critical/25 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink-700">
            <Siren className="mt-0.5 h-5 w-5 shrink-0 text-critical" />
            <span>
              <span className="font-semibold text-ink">{t("landing_er_prompt")}</span>{" "}
              {t("landing_er_body")}
            </span>
          </p>
          <Link
            to="/emergency"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl border border-critical/40 px-4 py-2 text-[14px] font-semibold text-critical transition hover:bg-[#FBE7E5]"
          >
            {t("landing_er_cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
