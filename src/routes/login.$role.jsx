import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Stethoscope, Users } from "lucide-react";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { useSession } from "@/lib/session";
import { useT } from "@/lib/i18n";
import { ensureSeeded, getDoctors, getHospitals, getPatients } from "@/lib/api";
import { ageFromDob } from "@/lib/format";

export const Route = createFileRoute("/login/$role")({
  head: () => ({ meta: [{ title: "Sign in — Meditrail" }] }),
  component: LoginPage,
});

const ROLE_META = {
  patient: { titleKey: "auth_role_patient_title", icon: Users, home: "/p/home", registerRole: "patient" },
  doctor: { titleKey: "auth_role_doctor_title", icon: Stethoscope, home: "/d/home", registerRole: "doctor" },
  admin: { titleKey: "auth_role_admin_title", icon: Building2, home: "/a/home", registerRole: "hospital" },
};

function LoginPage() {
  const { role } = Route.useParams();
  const navigate = useNavigate();
  const session = useSession();
  const t = useT();
  const meta = ROLE_META[role];

  const [ready, setReady] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!meta) {
      navigate({ to: "/" });
      return;
    }
    let active = true;
    ensureSeeded()
      .then(async () => {
        if (role === "patient") {
          const list = await getPatients();
          if (!active) return;
          setAccounts(
            list.map((p) => ({
              id: p.id,
              name: p.name,
              sub: `${ageFromDob(p.dob)} yrs · ${p.relationLabel || "Patient"} · ${p.tesseraId}`,
              raw: p,
            })),
          );
        } else if (role === "doctor") {
          const [list, hospitals] = await Promise.all([getDoctors(), getHospitals()]);
          if (!active) return;
          setAccounts(
            list.map((d) => ({
              id: d.id,
              name: d.name,
              sub: `${d.department} · ${hospitals.find((h) => h.id === d.hospitalId)?.name || ""} · ${d.status}`,
              raw: d,
            })),
          );
        } else {
          const list = await getHospitals();
          if (!active) return;
          setAccounts(
            list.map((h) => ({
              id: h.id,
              name: h.name,
              sub: `${h.type || "Hospital"} · ${h.city || ""}`,
              raw: h,
            })),
          );
        }
      })
      .catch(() => {
        if (active) setError(t("auth_load_error"));
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, meta, navigate]);

  const enter = (account) => {
    const patch = {
      role,
      actorId: account.id,
      profileId: account.id,
    };
    if (role === "patient") {
      patch.lang = account.raw.language || session.lang;
      patch.simpleMode = !!account.raw.simpleMode;
    }
    session.login(patch);
    navigate({ to: meta.home });
  };

  if (!meta) return null;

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

      <div className="mx-auto w-full max-w-[540px] flex-1 px-5 py-8">
        <button
          onClick={() => navigate({ to: "/login" })}
          className="mb-6 inline-flex min-h-[48px] items-center gap-2 text-[14px] font-medium text-ink-500 transition hover:text-teal"
        >
          <ArrowLeft className="h-4 w-4" /> {t("common_back")}
        </button>

        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal">
            <meta.icon className="h-6 w-6" />
          </span>
          <div>
            <p className="text-[14px] font-medium text-ink-500">{t("auth_signin_as")}</p>
            <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-ink">
              {t(meta.titleKey)}
            </h1>
          </div>
        </div>

        {!ready && (
          <div className="mt-8 flex items-center gap-3 text-[15px] text-ink-500" role="status">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
            {t("auth_loading_workspace")}
          </div>
        )}

        {ready && error && (
          <div className="mt-6 rounded-xl border border-critical/30 bg-[#FBE7E5] p-4 text-[14px] font-medium text-critical" role="alert">
            {error}
          </div>
        )}

        {ready && !error && (
          <>
            <div className="mt-6 space-y-2.5">
              {accounts.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => enter(account)}
                  className="group flex min-h-[72px] w-full items-center gap-3.5 rounded-2xl border border-border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-teal/50 hover:shadow-[0_14px_34px_-26px_rgba(8,8,8,0.5)]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[14px] font-bold text-teal transition group-hover:bg-teal group-hover:text-white">
                    {account.name.replace(/^Dr\.?\s+/i, "").slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-ink">{account.name}</span>
                    <span className="block truncate text-[14px] text-ink-500">{account.sub}</span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-teal" />
                </button>
              ))}

              {accounts.length === 0 && (
                <div className="surface p-6 text-center text-[15px] text-ink-500">
                  {t("common_none")}
                </div>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-center">
              <p className="text-[15px] text-ink-500">
                {t("auth_new_to")}{" "}
                <Link
                  to="/register"
                  search={{ role: meta.registerRole }}
                  className="font-semibold text-teal hover:underline"
                >
                  {t("common_create_an_account")}
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
