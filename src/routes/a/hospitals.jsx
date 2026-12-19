import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Pencil, Phone, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { createHospital, deleteHospital, getHospitals, updateHospital } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { HospitalAvatar } from "@/components/common/HospitalMultiSelect";
import {
  ConfirmDeleteButton,
  EditedBadge,
  HospitalFormModal,
} from "@/components/common/EditHistoryControls";
import { EmptyState, Loader, PageHeader } from "@/components/common/Primitives";

export const Route = createFileRoute("/a/hospitals")({
  head: () => ({ meta: [{ title: "Hospitals — Meditrail" }] }),
  component: HospitalsPage,
});

function HospitalsPage() {
  const t = useT();
  const [hospitals, setHospitals] = useState(null);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    const list = await getHospitals();
    setHospitals(list);
  };

  useEffect(() => {
    load().catch(() => setHospitals([]));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (hospitals || []).filter((h) => {
      if (!q) return true;
      return `${h.name} ${h.city || ""} ${h.type || ""} ${h.regNo || ""} ${(h.departments || []).join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [hospitals, query]);

  if (!hospitals) return <Loader />;

  const handleSave = async (payload) => {
    if (editing) {
      const updated = await updateHospital(editing.id, payload, editing, "Hospital admin");
      setHospitals((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
      toast.success(t("hospital_updated"));
    } else {
      const created = await createHospital(payload);
      setHospitals((prev) => [...prev, created]);
      toast.success(t("hospital_added"));
    }
    setEditing(null);
  };

  const handleDelete = async (id) => {
    await deleteHospital(id);
    setHospitals((prev) => prev.filter((h) => h.id !== id));
    toast.success(t("hospital_deleted"));
  };

  const handleRestore = async (hospital, snapshot) => {
    const { id, created_date, updated_date, created_by, ...rest } = snapshot;
    const updated = await updateHospital(hospital.id, rest, hospital, "Hospital admin");
    setHospitals((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
  };

  return (
    <div>
      <PageHeader
        title={t("hospital_manage_title")}
        subtitle={t("hospital_manage_subtitle")}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-4 text-[15px] font-semibold text-white"
          >
            <Plus className="h-5 w-5" /> {t("hospital_add")}
          </button>
        }
      />

      <div className="mb-5 flex items-center gap-2 rounded-xl border border-border bg-card px-3">
        <Search className="h-5 w-5 text-ink-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("hospital_search")}
          className="h-12 w-full bg-transparent text-[15px] outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Building2} title={t("hospital_none_found")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((h) => (
            <article key={h.id} className="surface flex flex-col gap-3 p-5">
              <div className="flex items-start gap-3">
                <HospitalAvatar hospital={h} hospitals={hospitals} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[17px] font-semibold text-ink">{h.name}</h2>
                    <EditedBadge
                      entity="Hospital"
                      id={h.id}
                      onRestore={(snap) => handleRestore(h, snap)}
                    />
                  </div>
                  <p className="text-[14px] text-ink-500">
                    {[h.type || "Hospital", h.city].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>

              {(h.address || h.phone || h.regNo) && (
                <div className="space-y-1 text-[14px] text-ink-700">
                  {h.address && <p>{h.address}</p>}
                  {h.phone && (
                    <p className="inline-flex items-center gap-1.5 num">
                      <Phone className="h-4 w-4 text-ink-500" /> {h.phone}
                    </p>
                  )}
                  {h.regNo && <p className="text-ink-500">{t("hospital_reg_no")}: {h.regNo}</p>}
                </div>
              )}

              {(h.departments || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(h.departments || []).map((dept) => (
                    <span
                      key={dept}
                      className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[14px] font-medium text-ink-700"
                    >
                      {dept}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(h);
                    setModalOpen(true);
                  }}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-border px-4 text-[14px] font-semibold text-ink-700 hover:border-teal/40"
                >
                  <Pencil className="h-4 w-4" /> {t("common_edit")}
                </button>
                <ConfirmDeleteButton onConfirm={() => handleDelete(h.id)} />
              </div>
            </article>
          ))}
        </div>
      )}

      <HospitalFormModal
        open={modalOpen}
        initial={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}
