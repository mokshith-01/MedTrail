import { cn } from "@/lib/utils";
import { hospitalColor } from "@/lib/brand";
import { AlertCircle, ArrowDown, ArrowUp, Check, Minus } from "lucide-react";

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink sm:text-[26px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 max-w-[70ch] text-[13px] leading-relaxed text-ink-500">{subtitle}</p>}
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
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        TONES[tone] || TONES.neutral,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ status }) {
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
  return <Pill tone={map[status] || "neutral"}>{status}</Pill>;
}

export function HospitalChip({ hospitals, hospitalId, className }) {
  const hospital = (hospitals || []).find((h) => h.id === hospitalId);
  const color = hospitalColor(hospitals, hospitalId);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        color.chip,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", color.dot)} />
      {hospital?.name || "External / uploaded"}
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
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">{label}</p>
      <p className={cn("mt-2 text-[26px] font-semibold leading-none num", accent)}>{value}</p>
      {hint && <p className="mt-1.5 text-[12px] leading-snug text-ink-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-[42ch] text-[13px] leading-relaxed text-ink-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loader({ label = "Loading…" }) {
  return (
    <div className="flex items-center gap-3 py-10 text-[13px] text-ink-500" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
      {label}
    </div>
  );
}

export function SectionCard({ title, subtitle, action, children, className }) {
  return (
    <section className={cn("surface p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[14px] font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[12px] text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function FlagBadge({ flag }) {
  if (flag === "normal")
    return (
      <Pill tone="success">
        <Check className="h-3 w-3" /> normal
      </Pill>
    );
  if (flag === "low")
    return (
      <Pill tone="aqua">
        <ArrowDown className="h-3 w-3" /> low
      </Pill>
    );
  if (flag === "high")
    return (
      <Pill tone="orange">
        <ArrowUp className="h-3 w-3" /> high
      </Pill>
    );
  if (flag === "critical")
    return (
      <Pill tone="critical">
        <AlertCircle className="h-3 w-3" /> critical
      </Pill>
    );
  return (
    <Pill tone="neutral">
      <Minus className="h-3 w-3" /> —
    </Pill>
  );
}

export function Disclaimer() {
  return (
    <p className="mt-8 text-center text-[11px] tracking-wide text-ink-500">
      Prototype with fictional data. Not for clinical use.
    </p>
  );
}