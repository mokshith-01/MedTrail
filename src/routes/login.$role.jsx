import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, ShieldCheck, Stethoscope, Users } from "lucide-react";
import Logo from "@/components/brand/Logo";
import { useSession } from "@/lib/session";
import { LANGUAGES } from "@/lib/i18n";
import { ensureSeeded, getDoctors, getHospitals, getPatients } from "@/lib/api";
import { ageFromDob } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login/$role")({
  head: () => ({ meta: [{ title: "Sign in — Meditrail" }] }),
  component: LoginPage,
});

const ROLE_META = {
  patient: { title: "Patient or family", icon: Users, home: "/p/home" },
  doctor: { title: "Doctor", icon: Stethoscope, home: "/d/home" },
  admin: { title: "Hospital admin", icon: Building2, home: "/a/home" },
};

function LoginPage() {
  const { role } = Route.useParams();
  const navigate = useNavigate();
  const session = useSession();
  const meta = ROLE_META[role];

  const [ready, setReady] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState("identify");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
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
          setAccounts(list.map((p) => ({ id: p.id, name: p.name, sub: `${ageFromDob(p.dob)} yrs · ${p.relationLabel || "Patient"} · ${p.tesseraId}`, raw: p })));
        } else if (role === "doctor") {
          const list = await getDoctors();
          const hospitals = await getHospitals();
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
          setAccounts(list.map((h) => ({ id: h.id, name: h.name, sub: `Hospital admin · ${h.city}`, raw: h })));
        }
      })
      .catch(() => setError("Could not prepare the demo workspace."))
      .finally(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, [role, meta, navigate]);

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selected) || null,
    [accounts, selected],
  );

  const enter = (account) => {
    const patch = { role };
    if (role === "patient") {
      patch.actorId = account.id;
      patch.profileId = account.id;
      patch.lang = account.raw.language || session.lang;
      patch.simpleMode = !!account.raw.simpleMode;
    } else if (role === "doctor") {
      patch.actorId = account.id;
      patch.profileId = account.id;
    } else {
      patch.actorId = account.id;
      patch.profileId = account.id;
    }
    session.login(patch);
    navigate({ to: meta.home });
  };

  const verify = () => {
    if (otp.trim() !== "123456") {
      setError("That code is not right. The demo OTP is 123456.");
      return;
    }
    if (!selectedAccount) {
      setError("Choose an account first.");
      return;
    }
    enter(selectedAccount);
  };

  if (!meta) return null;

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
          Sign in as {meta.title.toLowerCase()}
        </h1>
        <p className="mt-1.5 text-[13px] text-ink-500">
          Demo accounts are listed below. The OTP is always 123456.
        </p>

        {!ready && (
          <div className="mt-8 flex items-center gap-3 text-[13px] text-ink-500" role="status">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
            Preparing the demo workspace…
          </div>
        )}

        {ready && step === "identify" && (
          <>
            <div className="mt-6 space-y-2.5">
              {accounts.map((account) => (
                <button
                  key={account.id}
                  onClick={() => setSelected(account.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border bg-card p-3.5 text-left transition",
                    selected === account.id
                      ? "border-teal ring-2 ring-teal/15"
                      : "border-border hover:border-teal/40",
                  )}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-[11px] font-semibold text-teal">
                    {account.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-ink">{account.name}</span>
                    <span className="block truncate text-[11.5px] text-ink-500">{account.sub}</span>
                  </span>
                  {selected === account.id && <ShieldCheck className="h-4 w-4 text-teal" />}
                </button>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-border bg-card p-4">
              <label className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {role === "patient" ? "Phone or email" : "Registered contact"}
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={role === "patient" ? "98490 11234" : "name@hospital.in"}
                className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13.5px] outline-none focus:border-teal"
              />
              <button
                onClick={() => {
                  if (!selectedAccount) {
                    setError("Choose an account first.");
                    return;
                  }
                  setError("");
                  setStep("otp");
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-teal-900"
              >
                Send demo OTP <ArrowRight className="h-4 w-4" />
              </button>
              {error && <p className="mt-2 text-[12px] font-medium text-critical">{error}</p>}
            </div>

            <button
              onClick={() => selectedAccount && enter(selectedAccount)}
              disabled={!selectedAccount}
              className="mt-3 w-full rounded-xl border border-teal/30 px-4 py-2.5 text-[13px] font-semibold text-teal transition hover:bg-teal-50 disabled:opacity-40"
            >
              Use demo account (skip OTP)
            </button>

            <p className="mt-4 text-center text-[12.5px] text-ink-500">
              New to Meditrail?{" "}
              <button
                onClick={() =>
                  navigate({
                    to: "/register",
                    search: { role: role === "admin" ? "hospital" : role },
                  })
                }
                className="font-semibold text-teal hover:underline"
              >
                Create an account
              </button>
            </p>
          </>
        )}

        {ready && step === "otp" && (
          <div className="mt-6 rounded-2xl border border-border bg-card p-5">
            <p className="text-[13px] text-ink-500">
              A 6-digit code was sent for <span className="font-semibold text-ink">{selectedAccount?.name}</span>.
            </p>
            <span className="mt-3 inline-flex rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-semibold text-ink">
              Demo OTP: 123456
            </span>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="••••••"
              className="mt-4 w-full rounded-xl border border-border bg-background px-3 py-3 text-center text-[20px] tracking-[0.5em] num outline-none focus:border-teal"
            />
            {error && <p className="mt-2 text-[12px] font-medium text-critical">{error}</p>}
            <button
              onClick={verify}
              className="mt-3 w-full rounded-xl bg-teal px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-teal-900"
            >
              Verify and continue
            </button>
            <button
              onClick={() => {
                setStep("identify");
                setOtp("");
                setError("");
              }}
              className="mt-2 w-full rounded-xl px-4 py-2 text-[12px] font-medium text-ink-500"
            >
              Use a different account
            </button>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
          <div className="flex items-center gap-1">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => session.set({ lang: l.code })}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium",
                  session.lang === l.code ? "bg-teal text-white" : "text-ink-500",
                )}
              >
                {l.native}
              </button>
            ))}
          </div>
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-ink-500">Fictional data</span>
        </div>
      </div>
    </div>
  );
}