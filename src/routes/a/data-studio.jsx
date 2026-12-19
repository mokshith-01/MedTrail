import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import {
  ALL_ENTITIES,
  clearAllData,
  createEntityRecord,
  deleteEntityRecord,
  listEntityRecords,
  resetDemoData,
  updateEntityRecord,
} from "@/lib/api";
import { downloadFile, toCsv } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { ConfirmDeleteButton, EditedBadge } from "@/components/common/EditHistoryControls";
import { Loader, PageHeader, SectionCard } from "@/components/common/Primitives";

export const Route = createFileRoute("/a/data-studio")({
  head: () => ({ meta: [{ title: "Data Studio — Meditrail" }] }),
  component: DataStudioPage,
});

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function DataStudioPage() {
  const t = useT();
  const fileInput = useRef(null);
  const [entity, setEntity] = useState("Hospital");
  const [records, setRecords] = useState(null);
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(null);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState("");
  const [clearModal, setClearModal] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async (target = entity) => {
    setRecords(null);
    try {
      const list = await listEntityRecords(target, 500);
      setRecords(list);
    } catch {
      setRecords([]);
    }
  };

  useEffect(() => {
    load(entity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (records || []).filter((r) => {
      if (!q) return true;
      return JSON.stringify(r).toLowerCase().includes(q);
    });
  }, [records, query]);

  const columns = useMemo(() => {
    const first = filtered[0] || (records || [])[0];
    if (!first) return ["id"];
    return Object.keys(first)
      .filter((k) => !["created_by", "is_sample"].includes(k))
      .slice(0, 6);
  }, [filtered, records]);

  const exportCsv = () => {
    if (!filtered.length) return;
    const flat = filtered.map((r) => {
      const obj = {};
      Object.entries(r).forEach(([k, v]) => {
        obj[k] = typeof v === "object" && v !== null ? JSON.stringify(v) : v;
      });
      return obj;
    });
    downloadFile(`meditrail-${entity.toLowerCase()}.csv`, toCsv(flat), "text/csv;charset=utf-8");
  };

  const importCsv = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) throw new Error("empty");
      const headers = parseCsvLine(lines[0]);
      let imported = 0;
      for (let i = 1; i < lines.length; i += 1) {
        const vals = parseCsvLine(lines[i]);
        const obj = {};
        headers.forEach((h, idx) => {
          const key = h.trim();
          if (!key || ["id", "created_date", "updated_date", "created_by"].includes(key)) return;
          const raw = vals[idx] ?? "";
          if (raw.startsWith("{") || raw.startsWith("[")) {
            try {
              obj[key] = JSON.parse(raw);
              return;
            } catch {
              /* treat as string */
            }
          }
          obj[key] = raw;
        });
        await createEntityRecord(entity, obj);
        imported += 1;
      }
      toast.success(t("studio_csv_imported", { count: imported }));
      await load(entity);
    } catch {
      toast.error(t("studio_csv_error"));
    }
  };

  const openEdit = (row) => {
    const { id, created_date, updated_date, created_by, ...editable } = row;
    setEditor({ mode: "edit", id, original: row });
    setJsonText(JSON.stringify(editable, null, 2));
    setJsonError("");
  };

  const openCreate = () => {
    setEditor({ mode: "create" });
    setJsonText("{\n  \n}");
    setJsonError("");
  };

  const saveEditor = async (e) => {
    e.preventDefault();
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      setJsonError(t("studio_invalid_json"));
      return;
    }
    setBusy(true);
    try {
      if (editor.mode === "edit") {
        await updateEntityRecord(entity, editor.id, parsed, editor.original, "Data Studio");
      } else {
        await createEntityRecord(entity, parsed);
      }
      toast.success(t("common_saved"));
      setEditor(null);
      await load(entity);
    } catch {
      toast.error(t("common_error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (row) => {
    await deleteEntityRecord(entity, row.id);
    setRecords((prev) => (prev || []).filter((r) => r.id !== row.id));
    toast.success(t("common_deleted"));
  };

  const handleRestore = async (row, snapshot) => {
    const { id, created_date, updated_date, created_by, ...rest } = snapshot;
    await updateEntityRecord(entity, row.id, rest, row, "Data Studio");
    await load(entity);
  };

  return (
    <div>
      <PageHeader
        title={t("studio_title")}
        subtitle={t("studio_subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-4 text-[14px] font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> {t("studio_add_record")}
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-[14px] font-semibold text-ink-700"
            >
              <Upload className="h-4 w-4" /> {t("studio_import_csv")}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                importCsv(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-card px-4 text-[14px] font-semibold text-ink-700"
            >
              <Download className="h-4 w-4" /> {t("studio_export_csv")}
            </button>
          </div>
        }
      />

      <SectionCard className="mb-5">
        <div className="grid gap-3 sm:grid-cols-[240px_1fr]">
          <select
            value={entity}
            onChange={(e) => setEntity(e.target.value)}
            aria-label={t("studio_collection")}
            className="rounded-xl border border-border bg-background px-3.5 text-[15px] font-semibold outline-none focus:border-teal"
          >
            {ALL_ENTITIES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
            <Search className="h-5 w-5 text-ink-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("studio_search")}
              className="h-12 w-full bg-transparent text-[15px] outline-none"
            />
          </div>
        </div>
        <p className="mt-3 text-[14px] text-ink-500">
          {t("studio_records_count", { count: filtered.length })}
        </p>
      </SectionCard>

      {!records ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <div className="surface p-10 text-center text-[15px] text-ink-500">{t("studio_no_rows")}</div>
      ) : (
        <div className="surface overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[14px]">
            <thead className="border-b border-border bg-muted/60">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="px-4 py-3 font-semibold text-ink-700">
                    {c}
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-semibold text-ink-700">{t("common_actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                  {columns.map((c) => {
                    const val = row[c];
                    const display =
                      val === null || val === undefined
                        ? "—"
                        : typeof val === "object"
                          ? JSON.stringify(val).slice(0, 60)
                          : String(val).slice(0, 60);
                    return (
                      <td key={c} className="max-w-[200px] truncate px-4 py-3 text-ink-700">
                        {display}
                      </td>
                    );
                  })}
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <EditedBadge
                        entity={entity}
                        id={row.id}
                        onRestore={(snap) => handleRestore(row, snap)}
                      />
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        aria-label={t("common_edit")}
                        className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-border px-3 text-[14px] font-semibold text-ink-700 hover:border-teal/40"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <ConfirmDeleteButton iconOnly onConfirm={() => handleDelete(row)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <SectionCard className="mt-6" title={t("settings_data_management")}>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm(t("settings_restore_confirm"))) return;
              setBusy(true);
              await resetDemoData();
              toast.success(t("common_restored"));
              await load(entity);
              setBusy(false);
            }}
            disabled={busy}
            className="min-h-[48px] rounded-xl border border-teal/40 px-4 text-[15px] font-semibold text-teal"
          >
            {t("settings_restore_original")}
          </button>
          <button
            type="button"
            onClick={() => {
              setClearConfirmText("");
              setClearModal(true);
            }}
            disabled={busy}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-critical/40 px-4 text-[15px] font-semibold text-critical"
          >
            <Trash2 className="h-4 w-4" /> {t("settings_clear_all")}
          </button>
        </div>
      </SectionCard>

      {editor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={() => setEditor(null)}>
          <form
            onSubmit={saveEditor}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[640px] rounded-2xl border border-border bg-card p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-semibold text-ink">
                {editor.mode === "edit" ? t("studio_edit_record") : t("studio_new_record")} ({entity})
              </h3>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="flex h-12 w-12 items-center justify-center rounded-xl text-ink-500 hover:bg-muted"
                aria-label={t("common_close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mt-4 block">
              <span className="text-[14px] font-semibold text-ink-700">{t("studio_json_label")}</span>
              <textarea
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value);
                  setJsonError("");
                }}
                rows={12}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono text-[14px] outline-none focus:border-teal"
              />
            </label>
            {jsonError && <p className="mt-2 text-[14px] font-medium text-critical">{jsonError}</p>}
            <div className="mt-4 flex gap-2">
              <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-teal px-4 py-3 text-[15px] font-semibold text-white">
                {t("common_save")}
              </button>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded-xl border border-border px-4 py-3 text-[15px] font-semibold text-ink-700"
              >
                {t("common_cancel")}
              </button>
            </div>
          </form>
        </div>
      )}

      {clearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" onClick={() => setClearModal(false)}>
          <div className="w-full max-w-[440px] rounded-2xl border border-border bg-card p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[19px] font-semibold text-ink">{t("settings_clear_all")}</h3>
            <p className="mt-2 text-[15px] text-ink-500">{t("settings_clear_all_hint")}</p>
            <label className="mt-4 block">
              <span className="text-[14px] font-semibold text-ink-700">{t("settings_clear_type_label")}</span>
              <input
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 text-[15px] uppercase tracking-wider outline-none focus:border-critical"
                autoFocus
              />
            </label>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={clearConfirmText.trim().toUpperCase() !== "CLEAR" || busy}
                onClick={async () => {
                  setBusy(true);
                  await clearAllData();
                  toast.success(t("settings_clear_done"));
                  setClearModal(false);
                  await load(entity);
                  setBusy(false);
                }}
                className="flex-1 rounded-xl bg-critical px-4 py-3 text-[15px] font-semibold text-white disabled:opacity-40"
              >
                {t("settings_clear_confirm_btn")}
              </button>
              <button
                type="button"
                onClick={() => setClearModal(false)}
                className="rounded-xl border border-border px-4 py-3 text-[15px] font-semibold text-ink-700"
              >
                {t("common_cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
