import { useEffect, useState } from "react";
import { Plus, Trash2, UserRoundCog, X } from "lucide-react";
import { toast } from "sonner";
import { updateEntityRecord } from "@/lib/api";
import { usePatient } from "@/lib/patientContext";
import { useSession } from "@/lib/session";
import { LANGUAGES, useT } from "@/lib/i18n";
import { EditedBadge } from "@/components/common/EditHistoryControls";

const inputCls =
  "mt-1 h-12 w-full rounded-xl border border-border bg-background px-3 text-[15px] text-ink outline-none focus:border-teal focus:ring-2 focus:ring-teal/20";

export default function EditProfileModal({ open, onClose }) {
  const { patient, refresh } = usePatient();
  const session = useSession();
  const t = useT();
  const [tab, setTab] = useState("basic");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !patient) return;
    setTab("basic");
    setForm({
      name: patient.name || "",
      dob: patient.dob || "",
      sex: patient.sex || "other",
      bloodGroup: patient.bloodGroup || "",
      phone: patient.phone || "",
      city: patient.city || "",
      abhaNumber: patient.abhaNumber || "",
      implants: patient.implants || "",
      relationLabel: patient.relationLabel || "Self",
      language: patient.language || session.lang || "en",
      simpleMode: !!patient.simpleMode,
      allergies: Array.isArray(patient.allergies)
        ? patient.allergies.map((a) => ({ ...a }))
        : [],
      conditions: Array.isArray(patient.conditions)
        ? patient.conditions.map((c) => ({ ...c }))
        : [],
      emergencyContacts: Array.isArray(patient.emergencyContacts)
        ? patient.emergencyContacts.map((e) => ({ ...e }))
        : [],
    });
  }, [open, patient, session.lang]);

  if (!open || !patient || !form) return null;

  const updateField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const updateListItem = (listKey, index, patch) => {
    setForm((f) => ({
      ...f,
      [listKey]: f[listKey].map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  };

  const removeListItem = (listKey, index) => {
    setForm((f) => ({
      ...f,
      [listKey]: f[listKey].filter((_, i) => i !== index),
    }));
  };

  const addListItem = (listKey, emptyItem) => {
    setForm((f) => ({
      ...f,
      [listKey]: [...f[listKey], emptyItem],
    }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error(t("reg_name_required"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        dob: form.dob,
        sex: form.sex,
        bloodGroup: form.bloodGroup.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        abhaNumber: form.abhaNumber.trim(),
        implants: form.implants.trim(),
        relationLabel: form.relationLabel.trim() || "Self",
        language: form.language,
        simpleMode: !!form.simpleMode,
        allergies: form.allergies.filter((a) => (a.substance || "").trim()),
        conditions: form.conditions.filter((c) => (c.name || "").trim()),
        emergencyContacts: form.emergencyContacts.filter((c) => (c.name || "").trim()),
      };
      await updateEntityRecord("Patient", patient.id, payload, patient, patient.name || "Patient");
      session.set({ lang: form.language, simpleMode: !!form.simpleMode });
      refresh();
      toast.success(t("common_saved"));
      onClose();
    } catch {
      toast.error(t("common_error_generic"));
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (snapshot) => {
    const { id, created_date, updated_date, created_by, ...rest } = snapshot;
    await updateEntityRecord("Patient", patient.id, rest, patient, patient.name || "Patient");
    refresh();
    onClose();
  };

  const tabs = [
    { id: "basic", label: "Details" },
    { id: "allergies", label: `Allergies (${form.allergies.length})` },
    { id: "conditions", label: `Conditions (${form.conditions.length})` },
    { id: "contacts", label: `Contacts (${form.emergencyContacts.length})` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-3 sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal">
              <UserRoundCog className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[19px] font-semibold text-ink">{t("common_edit")} {t("nav_profile")}</h2>
                <EditedBadge entity="Patient" id={patient.id} onRestore={handleRestore} />
              </div>
              <p className="text-[14px] text-ink-500">
                {patient.name} · {patient.tesseraId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common_close")}
            className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-500 hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-border bg-muted/40 px-5 py-2.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[48px] shrink-0 rounded-xl px-4 text-[14px] font-semibold transition ${
                tab === item.id
                  ? "bg-teal text-white"
                  : "border border-transparent bg-card text-ink-700 hover:border-teal/30"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {tab === "basic" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-[14px] font-semibold text-ink-700">{t("reg_full_name")} *</span>
                <input
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className={inputCls}
                  required
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("reg_dob")}</span>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => updateField("dob", e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("reg_sex")}</span>
                <select
                  value={form.sex}
                  onChange={(e) => updateField("sex", e.target.value)}
                  className={inputCls}
                >
                  <option value="female">{t("reg_female")}</option>
                  <option value="male">{t("reg_male")}</option>
                  <option value="other">{t("reg_other")}</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("reg_blood_group")}</span>
                <input
                  value={form.bloodGroup}
                  onChange={(e) => updateField("bloodGroup", e.target.value)}
                  placeholder="O+, B+, A-..."
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("common_phone")}</span>
                <input
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("common_city")}</span>
                <input
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">Relation label</span>
                <input
                  value={form.relationLabel}
                  onChange={(e) => updateField("relationLabel", e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("reg_abha")}</span>
                <input
                  value={form.abhaNumber}
                  onChange={(e) => updateField("abhaNumber", e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="text-[14px] font-semibold text-ink-700">{t("common_language")}</span>
                <select
                  value={form.language}
                  onChange={(e) => updateField("language", e.target.value)}
                  className={inputCls}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="text-[14px] font-semibold text-ink-700">Implants / medical devices</span>
                <input
                  value={form.implants}
                  onChange={(e) => updateField("implants", e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-border px-4 py-2.5 sm:col-span-2">
                <span className="text-[15px] font-medium text-ink">{t("common_simple_mode")}</span>
                <input
                  type="checkbox"
                  checked={!!form.simpleMode}
                  onChange={(e) => updateField("simpleMode", e.target.checked)}
                  className="h-5 w-5 accent-[#10534F]"
                />
              </label>
            </div>
          )}

          {tab === "allergies" && (
            <div className="space-y-3">
              {form.allergies.map((a, idx) => (
                <div key={idx} className="grid gap-2.5 rounded-xl border border-border bg-background p-3 sm:grid-cols-[1.2fr_1.2fr_0.9fr_auto]">
                  <input
                    value={a.substance || ""}
                    onChange={(e) => updateListItem("allergies", idx, { substance: e.target.value })}
                    placeholder="Substance"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <input
                    value={a.reaction || ""}
                    onChange={(e) => updateListItem("allergies", idx, { reaction: e.target.value })}
                    placeholder="Reaction"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <select
                    value={a.severity || "mild"}
                    onChange={(e) => updateListItem("allergies", idx, { severity: e.target.value })}
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeListItem("allergies", idx)}
                    aria-label={t("common_delete")}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-critical/30 text-critical hover:bg-[#FBE7E5]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addListItem("allergies", { substance: "", reaction: "", severity: "mild" })}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-dashed border-teal/50 px-4 text-[14px] font-semibold text-teal hover:bg-teal-50"
              >
                <Plus className="h-4 w-4" /> Add allergy
              </button>
            </div>
          )}

          {tab === "conditions" && (
            <div className="space-y-3">
              {form.conditions.map((c, idx) => (
                <div key={idx} className="grid gap-2.5 rounded-xl border border-border bg-background p-3 sm:grid-cols-[1.6fr_0.7fr_0.9fr_auto]">
                  <input
                    value={c.name || ""}
                    onChange={(e) => updateListItem("conditions", idx, { name: e.target.value })}
                    placeholder="Condition name"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <input
                    value={c.since || ""}
                    onChange={(e) => updateListItem("conditions", idx, { since: e.target.value })}
                    placeholder="Year"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <select
                    value={c.status || "active"}
                    onChange={(e) => updateListItem("conditions", idx, { status: e.target.value })}
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  >
                    <option value="active">Active</option>
                    <option value="monitoring">Monitoring</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeListItem("conditions", idx)}
                    aria-label={t("common_delete")}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-critical/30 text-critical hover:bg-[#FBE7E5]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addListItem("conditions", { name: "", since: "", status: "active" })}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-dashed border-teal/50 px-4 text-[14px] font-semibold text-teal hover:bg-teal-50"
              >
                <Plus className="h-4 w-4" /> Add condition
              </button>
            </div>
          )}

          {tab === "contacts" && (
            <div className="space-y-3">
              {form.emergencyContacts.map((ec, idx) => (
                <div key={idx} className="grid gap-2.5 rounded-xl border border-border bg-background p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                  <input
                    value={ec.name || ""}
                    onChange={(e) => updateListItem("emergencyContacts", idx, { name: e.target.value })}
                    placeholder="Contact name"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <input
                    value={ec.relation || ""}
                    onChange={(e) => updateListItem("emergencyContacts", idx, { relation: e.target.value })}
                    placeholder="Relation"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <input
                    value={ec.phone || ""}
                    onChange={(e) => updateListItem("emergencyContacts", idx, { phone: e.target.value })}
                    placeholder="Phone"
                    className="h-12 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-teal"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem("emergencyContacts", idx)}
                    aria-label={t("common_delete")}
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-critical/30 text-critical hover:bg-[#FBE7E5]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addListItem("emergencyContacts", { name: "", relation: "", phone: "" })}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-dashed border-teal/50 px-4 text-[14px] font-semibold text-teal hover:bg-teal-50"
              >
                <Plus className="h-4 w-4" /> Add emergency contact
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap gap-2 border-t border-border bg-card px-5 py-4">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-teal px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-teal-900 disabled:opacity-60"
          >
            {saving ? t("common_saving") : t("common_save")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-5 py-3 text-[15px] font-semibold text-ink-700"
          >
            {t("common_cancel")}
          </button>
        </div>
      </form>
    </div>
  );
}
