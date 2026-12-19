import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Stethoscope, Users } from "lucide-react";
import { toast } from "sonner";
import Logo from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";
import { useSession } from "@/lib/session";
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
  head: () => ({ meta: [{ title: "Create your account — Meditrail" }] }),
  component: RegisterPage,
});

const TABS = [
  { id: "patient", label: "Patient", icon: Users },
  { id: "doctor", label: "Doctor", icon: Stethoscope },
  { id: "hospital", label: "Hospital", icon: Building2 },
];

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
  "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[13.5px] outline-none focus:border-teal";

function Field({ label, children, className }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const session = useSession();
  const search = Route.useSearch();
  const initialRole = TABS.some((t) => t.id === search.role) ? search.role : "patient";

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

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) {
      setError("Enter your name.");
      return;
    }
    if (role === "patient" && (!form.dob || !form.phone.trim())) {
      setError("Date of birth and phone number are required.");
      return;
    }
    if (role === "doctor" && (!form.hospitalId || !form.department.trim() || !form.medicalRegNo.trim())) {
      setError("Hospital, department and medical registration number are required.");
      return;
    }
    if (role === "hospital" && (!form.city.trim() || !form.regNo.trim())) {
      setError("City and hospital registration number are required.");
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
        });
        session.login({
          role: "patient",
          actorId: patient.id,
          profileId: patient.id,
          lang: session.lang,
        });
        toast.success(`Account created · ${patient.tesseraId}`);
        navigate({ to: "/p/home" });
      } else if (role === "doctor") {
        const doctor = await registerDoctor({
          name: form.name.trim(),
          hospitalId: form.hospitalId,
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
        toast.success("Doctor account created · pending hospital verification");
        navigate({ to: "/d/home" });
      } else {
        const hospital = await registerHospital({
          name: form.name.trim(),
          city: form.city.trim(),
          regNo: form.regNo.trim(),
        });
        session.login({ role: "admin", actorId: hospital.id, profileId: hospital.id });
        toast.success("Hospital workspace created");
        navigate({ to: "/a/home" });
      }
    } catch {
      setError("Could not create the account. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto w-full max-w-[600px] flex-1 px-5 py-8">
        <button
          onClick={() => navigate({ to: "/" })}
          className="mb-8 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 transition hover:text-teal"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>

        <Logo size={40} />
        <h1 className="mt-6 text-[26px] font-semibold tracking-[-0.01em] text-ink">
          Create your {BRAND.displayName} account
        </h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
          Choose the role that fits you. Everything you create here stays in this fictional
          demonstration environment.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-card p-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setRole(t.id);
                setError("");
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[12.5px] font-semibold transition",
                role === t.id ? "bg-teal text-white" : "text-ink-500 hover:bg-teal-50 hover:text-teal",
              )}
              aria-pressed={role === t.id}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-4 rounded-2xl border border-border bg-card p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2">
              <input
                value={form.name}
                onChange={set("name")}
                placeholder={role === "doctor" ? "Dr. Meera Iyer" : role === "hospital" ? "Hospital name" : "Your full name"}
                className={inputCls}
                autoComplete="name"
              />
            </Field>

            {role === "patient" && (
              <>
                <Field label="Date of birth">
                  <input type="date" value={form.dob} onChange={set("dob")} className={inputCls} />
                </Field>
                <Field label="Sex">
                  <select value={form.sex} onChange={set("sex")} className={inputCls}>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </Field>
                <Field label="Phone number">
                  <input
                    value={form.phone}
                    onChange={set("phone")}
                    placeholder="98490 11234"
                    inputMode="tel"
                    className={inputCls}
                  />
                </Field>
                <Field label="City">
                  <input value={form.city} onChange={set("city")} placeholder="Hyderabad" className={inputCls} />
                </Field>
                <Field label="Blood group (optional)">
                  <input value={form.bloodGroup} onChange={set("bloodGroup")} placeholder="B+" className={inputCls} />
                </Field>
                <Field label="ABHA number (optional)">
                  <input value={form.abhaNumber} onChange={set("abhaNumber")} placeholder="14-digit number" className={inputCls} />
                </Field>
              </>
            )}

            {role === "doctor" && (
              <>
                <Field label="Hospital">
                  <select value={form.hospitalId} onChange={set("hospitalId")} className={inputCls}>
                    <option value="">Choose a hospital</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Department">
                  <input value={form.department} onChange={set("department")} placeholder="Cardiology" className={inputCls} />
                </Field>
                <Field label="Medical registration number">
                  <input value={form.medicalRegNo} onChange={set("medicalRegNo")} placeholder="TSMC-2011-44821" className={inputCls} />
                </Field>
                <Field label="Medical council">
                  <input value={form.council} onChange={set("council")} placeholder="Telangana Medical Council" className={inputCls} />
                </Field>
                <Field label="Qualifications (comma separated)">
                  <input value={form.qualifications} onChange={set("qualifications")} placeholder="MBBS, MD" className={inputCls} />
                </Field>
                <Field label="Years of experience">
                  <input
                    value={form.experienceYears}
                    onChange={set("experienceYears")}
                    inputMode="numeric"
                    placeholder="8"
                    className={inputCls}
                  />
                </Field>
              </>
            )}

            {role === "hospital" && (
              <>
                <Field label="City">
                  <input value={form.city} onChange={set("city")} placeholder="Hyderabad" className={inputCls} />
                </Field>
                <Field label="Hospital registration number">
                  <input value={form.regNo} onChange={set("regNo")} placeholder="TG-HOSP-0421" className={inputCls} />
                </Field>
              </>
            )}
          </div>

          {role === "doctor" && (
            <p className="mt-4 rounded-xl bg-orange-100 px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-700">
              New doctor accounts start as <span className="font-semibold">pending verification</span>.
              A hospital administrator must approve the profile before it can open patient records.
            </p>
          )}

          {error && (
            <p className="mt-4 text-[12.5px] font-medium text-critical" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-3 text-[13.5px] font-semibold text-white transition hover:bg-teal-900 disabled:opacity-60"
          >
            {busy ? "Creating your account…" : "Create account"} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-500">
          <span>
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-teal hover:underline">
              Sign in
            </Link>
          </span>
          <span className="text-[11px] uppercase tracking-[0.14em]">{BRAND.disclaimer}</span>
        </div>
      </div>
    </div>
  );
}