import { cn } from "@/lib/utils";
import { hospitalColor } from "@/lib/brand";
import { useT } from "@/lib/i18n";
import { AlertCircle, ArrowDown, ArrowUp, Check, Minus } from "lucide-react";

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.01em] text-ink sm:text-[28px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-[72ch] text-[15px] leading-relaxed text-ink-500">
            {subtitle}
          </p>
        )}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  neutral: "bg-muted text-ink-700 border-border",
  teal: "bg-teal-100 text-teal-900 border-teal-100",
  orange: "bg-orange-100 text-ink border-orange-100",
  aqua: "bg-aqua-100 text-teal-900 border-aqua-100",
  critical: "bg-[#FBE7E5] text-critical border-[#F3CFCB]",
  success: "bg-[#E6F4EC] text-[#1F6B45] border-[#CFE8DA]",
};

export function Pill({ tone = "neutral", children, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[14px] font-semibold",
        TONES[tone] || TONES.neutral,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ status }) {
  const t = useT();
  const map = {
    active: "success",
    verified: "success",
    completed: "success",
    resolved: "success",
    booked: "aqua",
    final: "success",
    pending: "orange",
    requested: "orange",
    open: "orange",
    "in-progress": "aqua",
    draft: "neutral",
    expired: "neutral",
    revoked: "critical",
    denied: "critical",
    suspended: "critical",
    cancelled: "critical",
    stopped: "critical",
    missed: "critical",
  };
  const key = `status_${String(status || "").replace(/-/g, "_")}`;
  const translated = t(key);
  return <Pill tone={map[status] || "neutral"}>{translated === key ? status : translated}</Pill>;
}

export function HospitalChip({ hospitals, hospitalId, className }) {
  const t = useT();
  const hospital = (hospitals || []).find((h) => h.id === hospitalId);
  const color = hospitalColor(hospitals, hospitalId);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[14px] font-semibold",
        color.chip,
        className,
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", color.dot)} />
      {hospital?.name || t("hospital_external")}
    </span>
  );
}

export function Stat({ label, value, hint, tone = "teal" }) {
  const accent = {
    teal: "text-teal",
    orange: "text-ink",
    critical: "text-critical",
    aqua: "text-teal",
  }[tone];
  return (
    <div className="surface p-4">
      <p className="text-[14px] font-semibold uppercase tracking-[0.06em] text-ink-500">{label}</p>
      <p className={cn("mt-2 text-[28px] font-semibold leading-none num", accent)}>{value}</p>
      {hint && <p className="mt-1.5 text-[14px] leading-snug text-ink-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal">
          <Icon className="h-6 w-6" />
        </span>
      )}
      <p className="text-[16px] font-semibold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-[46ch] text-[15px] leading-relaxed text-ink-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loader({ label }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3 py-10 text-[15px] text-ink-500" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
      {label || t("common_loading")}
    </div>
  );
}

export function SectionCard({ title, subtitle, action, children, className }) {
  return (
    <section className={cn("surface p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[17px] font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[14px] text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function FlagBadge({ flag }) {
  const t = useT();
  if (flag === "normal")
    return (
      <Pill tone="success">
        <Check className="h-4 w-4" /> {t("flag_normal")}
      </Pill>
    );
  if (flag === "low")
    return (
      <Pill tone="aqua">
        <ArrowDown className="h-4 w-4" /> {t("flag_low")}
      </Pill>
    );
  if (flag === "high")
    return (
      <Pill tone="orange">
        <ArrowUp className="h-4 w-4" /> {t("flag_high")}
      </Pill>
    );
  if (flag === "critical")
    return (
      <Pill tone="critical">
        <AlertCircle className="h-4 w-4" /> {t("flag_critical")}
      </Pill>
    );
  return (
    <Pill tone="neutral">
      <Minus className="h-4 w-4" /> —
    </Pill>
  );
}

export function Disclaimer() {
  return null;
}
