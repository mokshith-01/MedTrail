import { useEffect, useMemo, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { hospitalColor } from "@/lib/brand";
import { initials } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function HospitalAvatar({ hospital, hospitals = [], size = "sm", className }) {
  const color = hospitalColor(hospitals, hospital?.id);
  const bg =
    color.key === "orange"
      ? "bg-orange-100 text-ink border-orange/30"
      : color.key === "aqua"
        ? "bg-aqua-100 text-teal-900 border-aqua/40"
        : "bg-teal-100 text-teal-900 border-teal/20";
  const sz = size === "lg" ? "h-11 w-11 text-[15px]" : size === "md" ? "h-9 w-9 text-[14px]" : "h-7 w-7 text-[14px]";
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center rounded-lg border font-bold", bg, sz, className)}
    >
      {initials(hospital?.name || "H")}
    </span>
  );
}

export default function HospitalMultiSelect({
  hospitals = [],
  selectedIds = [],
  onChange,
  onAddHospital,
  single = false,
  placeholder,
  label,
  className,
  allowClear = true,
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const ids = useMemo(() => (Array.isArray(selectedIds) ? selectedIds.filter(Boolean) : selectedIds ? [selectedIds] : []), [selectedIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hospitals;
    return hospitals.filter((h) => `${h.name || ""} ${h.city || ""} ${h.type || ""}`.toLowerCase().includes(q));
  }, [hospitals, query]);

  const selectedHospitals = useMemo(
    () => ids.map((id) => hospitals.find((h) => h.id === id)).filter(Boolean),
    [ids, hospitals],
  );

  const toggle = (id) => {
    if (single) {
      onChange?.(ids.includes(id) && allowClear ? [] : [id]);
      setOpen(false);
      return;
    }
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    onChange?.(next);
  };

  const selectAll = () => {
    onChange?.(hospitals.map((h) => h.id));
  };

  const clearAll = () => {
    onChange?.([]);
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      {label && (
        <span className="mb-1.5 block text-[14px] font-semibold text-ink-700">{label}</span>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-left text-[15px] text-ink transition hover:border-teal/50 focus-visible:outline-teal"
      >
        <div className="flex flex-1 flex-wrap items-center gap-1.5">
          {selectedHospitals.length === 0 ? (
            <span className="inline-flex items-center gap-2 text-ink-500">
              <Building2 className="h-4 w-4 shrink-0" />
              {placeholder || t("hospital_select")}
            </span>
          ) : (
            selectedHospitals.map((h) => (
              <span
                key={h.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal/20 bg-teal-50 px-2.5 py-1 text-[14px] font-medium text-teal-900"
              >
                <HospitalAvatar hospital={h} hospitals={hospitals} size="sm" className="h-5 w-5 rounded-full border-0 text-[14px]" />
                <span className="max-w-[180px] truncate">{h.name}</span>
                {allowClear && (
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Remove ${h.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(h.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        toggle(h.id);
                      }
                    }}
                    className="rounded-full p-0.5 hover:bg-teal/15"
                  >
                    <X className="h-3.5 w-3.5" />
                  </span>
                )}
              </span>
            ))
          )}
        </div>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-ink-500 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
          <div className="border-b border-border p-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
              <Search className="h-4 w-4 shrink-0 text-ink-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("hospital_search")}
                className="h-12 w-full bg-transparent text-[15px] outline-none"
                autoFocus
              />
            </div>
            {!single && (
              <div className="mt-2 flex items-center justify-between gap-2 px-1">
                <span className="text-[14px] text-ink-500">
                  {t("hospital_selected_count", { count: ids.length })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAll}
                    className="min-h-[40px] rounded-lg px-2 text-[14px] font-semibold text-teal hover:bg-teal-50"
                  >
                    {t("common_select_all")}
                  </button>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="min-h-[40px] rounded-lg px-2 text-[14px] font-semibold text-ink-500 hover:bg-muted"
                  >
                    {t("common_clear")}
                  </button>
                </div>
              </div>
            )}
          </div>

          <ul className="max-h-[260px] overflow-y-auto p-1.5">
            {filtered.length === 0 && (
              <li className="px-3 py-5 text-center text-[14px] text-ink-500">{t("hospital_none_found")}</li>
            )}
            {filtered.map((h) => {
              const checked = ids.includes(h.id);
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => toggle(h.id)}
                    className={cn(
                      "flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition",
                      checked ? "bg-teal-50 text-teal-900" : "hover:bg-muted text-ink",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                        checked ? "border-teal bg-teal text-white" : "border-border bg-card",
                      )}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <HospitalAvatar hospital={h} hospitals={hospitals} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{h.name}</span>
                      <span className="block truncate text-[14px] text-ink-500">
                        {[h.city, h.type].filter(Boolean).join(" · ") || t("hospital_external")}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {onAddHospital && (
            <div className="border-t border-border p-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onAddHospital();
                }}
                className="flex min-h-[48px] w-full items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-teal transition hover:bg-teal-50"
              >
                <Plus className="h-4 w-4" /> {t("hospital_add")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
