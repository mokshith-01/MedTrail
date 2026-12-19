import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Siren, Stethoscope, Users } from "lucide-react";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/login/")({
  head: () => ({ meta: [{ title: "Sign in — Meditrail" }] }),
  component: LoginChooser,
});

function LoginChooser() {
  const navigate = useNavigate();
  const t = useT();

  const roles = [
    {
      id: "patient",
      title: t("auth_role_patient_title"),
      body: t("auth_role_patient_body"),
      icon: Users,
    },
    {
      id: "doctor",
      title: t("auth_role_doctor_title"),
      body: t("auth_role_doctor_body"),
      icon: Stethoscope,
    },
    {
      id: "admin",
      title: t("auth_role_admin_title"),
      body: t("auth_role_admin_body"),
      icon: Building2,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/70 bg-card/90 backdrop-blur">
        <div className="mx-auto flex min-h-[68px] max-w-[1180px] items-center justify-between gap-3 px-5">
          <Link to="/" aria-label="Meditrail home" className="shrink-0">
            <Logo size={34} />
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[560px] flex-1 px-5 py-8">
        <button
          onClick={() => navigate({ to: "/" })}
          className="mb-6 inline-flex min-h-[48px] items-center gap-2 text-[14px] font-medium text-ink-500 transition hover:text-teal"
        >
          <ArrowLeft className="h-4 w-4" /> {t("common_back")}
        </button>

        <h1 className="text-[28px] font-semibold tracking-[-0.01em] text-ink">
          {t("auth_signin_title")}
        </h1>
        <p className="mt-2 text-[16px] text-ink-500">{t("auth_signin_subtitle")}</p>

        <div className="mt-6 space-y-3">
          {roles.map((role) => (
            <Link
              key={role.id}
              to={`/login/${role.id}`}
              className="group flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-[0_16px_40px_-28px_rgba(8,8,8,0.5)]"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal transition group-hover:bg-teal group-hover:text-white">
                <role.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold text-ink">{role.title}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-ink-500">
                  {role.body}
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-teal" />
            </Link>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="text-[15px] text-ink-700">
            {t("auth_new_to")}{" "}
            <Link to="/register" className="font-semibold text-teal hover:underline">
              {t("common_create_an_account")}
            </Link>
          </p>
        </div>

        <Link
          to="/emergency"
          className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-critical/30 bg-card px-4 py-3 text-[15px] font-semibold text-critical transition hover:bg-[#FBE7E5]"
        >
          <Siren className="h-5 w-5" /> {t("auth_emergency_responder")}
        </Link>
      </div>
    </div>
  );
}
