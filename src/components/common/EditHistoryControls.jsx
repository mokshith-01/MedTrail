import { useEffect, useState } from "react";
import { History, RotateCcw, Trash2, X } from "lucide-react";
import { getRevisions } from "@/lib/recordHistory";
import { fmtDateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { toast } from "sonner";

export function EditedBadge({ entity, id, onRestore, className = "" }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [revisions, setRevisions] = useState([]);

  useEffect(() => {
    setRevisions(getRevisions(entity, id));
  }, [entity, id, open]);

  if (!revisions.length) return null;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={`inline-flex min-h-[32px] items-center gap-1 rounded-full border border-orange/40 bg-orange-100 px-2.5 py-0.5 text-[14px] font-semibold text-ink hover:bg-orange/20 ${className}`}
        title={t("common_view_history")}
      >
        <History className="h-3.5 w-3.5" />
        {t("common_edited")}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="max-h-[80vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[18px] font-semibold text-ink">{t("common_previous_versions")}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-500 hover:bg-muted"
                aria-label={t("common_close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {revisions.map((rev, idx) => (
                <div key={idx} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[14px] font-semibold text-ink-700">
                      {fmtDateTime(rev.at)} · {rev.editor || "User"}
                    </p>
                    {onRestore && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onRestore(rev.snapshot);
                          toast.success(t("common_restored"));
                          setOpen(false);
                        }}
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-teal px-3 text-[14px] font-semibold text-white"
                      >
                        <RotateCcw className="h-4 w-4" />
                        {t("common_restore_version")}
                      </button>
                    )}
                  </div>
                  <pre className="mt-2 max-h-[180px] overflow-auto rounded-lg border border-border bg-card p-2.5 text-[14px] text-ink-700">
                    {JSON.stringify(rev.snapshot, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ConfirmDeleteButton({ onConfirm, label, className = "", iconOnly = false }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={label || t("common_delete")}
        className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-critical/30 px-3 text-[14px] font-semibold text-critical transition hover:bg-[#FBE7E5] ${className}`}
      >
        <Trash2 className="h-4 w-4 shrink-0" />
        {!iconOnly && <span>{label || t("common_delete")}</span>}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="w-full max-w-[420px] rounded-2xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[18px] font-semibold text-ink">{t("common_delete_title")}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
              {t("common_confirm_delete")}
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onConfirm();
                    setOpen(false);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex-1 rounded-xl bg-critical px-4 py-3 text-[15px] font-semibold text-white disabled:opacity-50"
              >
                {t("common_delete")}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-border px-4 py-3 text-[15px] font-semibold text-ink-700"
              >
                {t("common_cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const HOSPITAL_TYPES = ["Multispeciality", "Clinic", "Diagnostic lab", "Specialty hospital", "Nursing home"];

export function HospitalFormModal({ open, initial = null, onClose, onSave }) {
  const t = useT();
  const [form, setForm] = useState({
    name: "",
    city: "",
    address: "",
    phone: "",
    type: "Multispeciality",
    regNo: "",
    departments: "General Medicine",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        name: initial.name || "",
        city: initial.city || "",
        address: initial.address || "",
        phone: initial.phone || "",
        type: initial.type || "Multispeciality",
        regNo: initial.regNo || "",
        departments: Array.isArray(initial.departments)
          ? initial.departments.join(", ")
          : initial.departments || "",
      });
    } else {
      setForm({
        name: "",
        city: "",
        address: "",
        phone: "",
        type: "Multispeciality",
        regNo: "",
        departments: "General Medicine",
      });
    }
    setError("");
  }, [open, initial]);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(t("reg_name_required"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        regNo: form.regNo.trim(),
        departments: form.departments
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean),
      });
      onClose();
    } catch {
      setError(t("common_error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[19px] font-semibold text-ink">
            {initial ? t("hospital_edit") : t("hospital_add")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-500 hover:bg-muted"
            aria-label={t("common_close")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-[14px] font-semibold text-ink-700">{t("reg_hospital_name")} *</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
              required
            />
          </label>
          <label className="block">
            <span className="text-[14px] font-semibold text-ink-700">{t("common_city")}</span>
            <input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            />
          </label>
          <label className="block">
            <span className="text-[14px] font-semibold text-ink-700">{t("hospital_type")}</span>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            >
              {HOSPITAL_TYPES.map((ht) => (
                <option key={ht} value={ht}>
                  {ht}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="text-[14px] font-semibold text-ink-700">{t("common_address")}</span>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            />
          </label>
          <label className="block">
            <span className="text-[14px] font-semibold text-ink-700">{t("common_phone")}</span>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            />
          </label>
          <label className="block">
            <span className="text-[14px] font-semibold text-ink-700">{t("hospital_reg_no")}</span>
            <input
              value={form.regNo}
              onChange={(e) => setForm({ ...form, regNo: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-[14px] font-semibold text-ink-700">{t("common_departments")}</span>
            <input
              value={form.departments}
              onChange={(e) => setForm({ ...form, departments: e.target.value })}
              placeholder={t("hospital_dept_placeholder")}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-teal"
            />
          </label>
        </div>

        {error && <p className="mt-3 text-[14px] font-medium text-critical">{error}</p>}

        <div className="mt-5 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-xl bg-teal px-4 py-3 text-[15px] font-semibold text-white disabled:opacity-60"
          >
            {busy ? t("common_saving") : t("common_save")}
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
