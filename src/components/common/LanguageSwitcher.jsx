import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useSession } from "@/lib/session";
import { LANGUAGES } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function LanguageSwitcher({ compact = false, dark = false, className }) {
  const { lang, set } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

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

  return (
    <div ref={ref} className={cn("relative shrink-0", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${current.native}`}
        data-testid="language-switcher"
        className={cn(
          "inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3 text-[14px] font-semibold transition",
          dark
            ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
            : "border-border bg-card text-ink-700 hover:border-teal/40 hover:text-teal",
          compact && "px-2.5",
        )}
      >
        <Globe className="h-4 w-4 shrink-0" />
        <span className="whitespace-nowrap">{current.native}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select language"
          className="absolute right-0 z-50 mt-2 min-w-[180px] overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-xl"
        >
          {LANGUAGES.map((l) => {
            const active = l.code === lang;
            return (
              <li key={l.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    set({ lang: l.code });
                    setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-[48px] w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-[15px] font-medium transition",
                    active ? "bg-teal text-white" : "text-ink-700 hover:bg-teal-50 hover:text-teal",
                  )}
                >
                  <span>{l.native}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
