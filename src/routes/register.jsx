import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Stethoscope, Users } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { useSession } from "@/lib/session";
import { useT } from "@/lib/i18n";
import {
  ensureSeeded,
  getHospitals,
  registerDoctor,
  registerHospital,
  registerPatient,
} from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/register")({
  validateSearch: (search) => ({
    role: typeof search.role === "string" ? search.role : undefined,
  }),
  head: () => ({ meta: [{ title: "Create account — Meditrail" }] }),
  component: RegisterPage,
});

const EMPTY = {
  name: "",
  dob: "",
  sex: "female",
  phone: "",
  city: "",
  bloodGroup: "",
  abhaNumber: "",
  hospitalId: "",
  department: "",
  medicalRegNo: "",
  council: "",
  qualifications: "",
  experienceYears: "",
  regNo: "",
};

const inputCls =
  "mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-[15px] text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/20";

function Field({ label, children, className }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[14px] font-semibold text-ink-700">{label}</span>
      {children}
    </label>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const session = useSession();
  const t = useT();
  const search = Route.useSearch();
  const validRoles = ["patient", "doctor", "hospital"];
  const initialRole = validRoles.includes(search.role) ? search.role : "patient";

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState(EMPTY);
  const [hospitals, setHospitals] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    ensureSeeded()
      .then(() => getHospitals())
      .then((list) => active && setHospitals(list))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const tabs = [
    { id: "patient", label: t("reg_tab_patient"), icon: Users },
    { id: "doctor", label: t("reg_tab_doctor"), icon: Stethoscope },
    { id: "hospital", label: t("reg_tab_hospital"), icon: Building2 },
  ];

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError(t("reg_name_required"));
      return;
    }
    if (role === "patient" && (!form.dob || !form.phone.trim())) {
      setError(t("reg_patient_required"));
      return;
    }
    if (role === "doctor" && (!form.hospitalId || !form.department.trim() || !form.medicalRegNo.trim())) {
      setError(t("reg_doctor_required"));
      return;
    }
    if (role === "hospital" && (!form.city.trim() || !form.regNo.trim())) {
      setError(t("reg_hospital_required"));
      return;
    }

    setBusy(true);
    try {
      await ensureSeeded();
      if (role === "patient") {
        const patient = await registerPatient({
          name: form.name.trim(),
          dob: form.dob,
          sex: form.sex,
          phone: form.phone.trim(),
          city: form.city.trim(),
          bloodGroup: form.bloodGroup.trim(),
          abhaNumber: form.abhaNumber.trim(),
          abhaLinked: false,
          language: session.lang,
        });
        session.login({
          role: "patient",
          actorId: patient.id,
          profileId: patient.id,
          lang: session.lang,
        });
        toast.success(`${t("reg_success_patient")} · ${patient.tesseraId}`);
        navigate({ to: "/p/home" });
      } else if (role === "doctor") {
        const doctor = await registerDoctor({
          name: form.name.trim(),
          phone: form.phone.trim(),
          hospitalId: form.hospitalId,
          hospitalIds: [form.hospitalId],
          department: form.department.trim(),
          medicalRegNo: form.medicalRegNo.trim(),
          council: form.council.trim(),
          qualifications: form.qualifications
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          experienceYears: Number(form.experienceYears) || 0,
          languages: ["English"],
          bio: "",
          availability: "",
        });
        session.login({ role: "doctor", actorId: doctor.id, profileId: doctor.id });
        toast.success(t("reg_success_doctor"));
        navigate({ to: "/d/home" });
      } else {
        const hospital = await registerHospital({
          name: form.name.trim(),
          phone: form.phone.trim(),
          city: form.city.trim(),
          regNo: form.regNo.trim(),
        });
        session.login({ role: "admin", actorId: hospital.id, profileId: hospital.id });
        toast.success(t("reg_success_hospital"));
        navigate({ to: "/a/home" });
      }
    } catch {
      setError(t("common_error_generic"));
    } finally {
      setBusy(false);
    }
  };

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

      <div className="mx-auto w-full max-w-[640px] flex-1 px-5 py-8">
        <button
          onClick={() => navigate({ to: "/" })}
          className="mb-6 inline-flex min-h-[48px] items-center gap-2 text-[14px] font-medium text-ink-500 transition hover:text-teal"
        >
          <ArrowLeft className="h-4 w-4" /> {t("common_back")}
        </button>

        <h1 className="text-[28px] font-semibold tracking-[-0.01em] text-ink">
          {t("reg_title")}
        </h1>
        <p className="mt-1.5 text-[16px] leading-relaxed text-ink-500">{t("reg_subtitle")}</p>

        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setRole(tab.id);
                setError("");
              }}
              className={cn(
                "flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-2 text-[14px] font-semibold transition",
                role === tab.id ? "bg-teal text-white" : "text-ink-500 hover:bg-teal-50 hover:text-teal",
              )}
              aria-pressed={role === tab.id}
            >
              <tab.icon className="h-4 w-4" /> {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-4 rounded-2xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={role === "hospital" ? t("reg_hospital_name") : t("reg_full_name")} className="sm:col-span-2">
              <input value={form.name} onChange={set("name")} className={inputCls} autoComplete="name" required />
            </Field>

            <Field label={t("auth_mobile_label")} className="sm:col-span-2">
              <input
                type="tel"
                inputMode="tel"
                value={form.phone}
                onChange={set("phone")}
                placeholder={t("auth_mobile_placeholder")}
                className={inputCls}
                required={role === "patient"}
              />
            </Field>

            {role === "patient" && (
              <>
                <Field label={t("reg_dob")}>
                  <input type="date" value={form.dob} onChange={set("dob")} className={inputCls} required />
                </Field>
                <Field label={t("reg_sex")}>
                  <select value={form.sex} onChange={set("sex")} className={inputCls}>
                    <option value="female">{t("reg_female")}</option>
                    <option value="male">{t("reg_male")}</option>
                    <option value="other">{t("reg_other")}</option>
                  </select>
                </Field>
                <Field label={t("common_city")}>
                  <input value={form.city} onChange={set("city")} className={inputCls} />
                </Field>
                <Field label={t("reg_blood_group")}>
                  <input value={form.bloodGroup} onChange={set("bloodGroup")} className={inputCls} />
                </Field>
                <Field label={t("reg_abha")} className="sm:col-span-2">
                  <input value={form.abhaNumber} onChange={set("abhaNumber")} className={inputCls} />
                </Field>
              </>
            )}

            {role === "doctor" && (
              <>
                <Field label={t("reg_hospital")}>
                  <select value={form.hospitalId} onChange={set("hospitalId")} className={inputCls} required>
                    <option value="">{t("reg_choose_hospital")}</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("reg_department")}>
                  <input value={form.department} onChange={set("department")} className={inputCls} required />
                </Field>
                <Field label={t("reg_medical_reg")}>
                  <input value={form.medicalRegNo} onChange={set("medicalRegNo")} className={inputCls} required />
                </Field>
                <Field label={t("reg_council")}>
                  <input value={form.council} onChange={set("council")} className={inputCls} />
                </Field>
                <Field label={t("reg_qualifications")}>
                  <input value={form.qualifications} onChange={set("qualifications")} className={inputCls} />
                </Field>
                <Field label={t("reg_experience")}>
                  <input value={form.experienceYears} onChange={set("experienceYears")} inputMode="numeric" className={inputCls} />
                </Field>
              </>
            )}

            {role === "hospital" && (
              <>
                <Field label={t("common_city")}>
                  <input value={form.city} onChange={set("city")} className={inputCls} required />
                </Field>
                <Field label={t("reg_hospital_reg")}>
                  <input value={form.regNo} onChange={set("regNo")} className={inputCls} required />
                </Field>
              </>
            )}
          </div>

          {role === "doctor" && (
            <p className="mt-4 rounded-xl bg-orange-100 px-4 py-3 text-[14px] leading-relaxed text-ink-700">
              {t("reg_doctor_pending_note")}
            </p>
          )}

          {error && (
            <p className="mt-4 text-[14px] font-medium text-critical" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-3 text-[15px] font-semibold text-white transition hover:bg-teal-900 disabled:opacity-60"
          >
            {busy ? t("common_saving") : t("common_create_account")} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-[15px] text-ink-500">
          {t("auth_already_have")}{" "}
          <Link to="/login" className="font-semibold text-teal hover:underline">
            {t("common_signin")}
          </Link>
        </p>
      </div>
    </div>
  );
}
