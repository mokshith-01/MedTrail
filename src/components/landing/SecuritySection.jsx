import { FileCheck2, KeyRound, QrCode, Share2 } from "lucide-react";
import { BRAND } from "@/lib/brand";

const POINTS = [
  {
    icon: Share2,
    title: "Consent-scoped access",
    body: "A doctor sees only the categories and dates you approve. Access locks the moment consent expires or is revoked.",
  },
  {
    icon: FileCheck2,
    title: "Tamper-evident audit trail",
    body: "Every view, request and change is hash-chained, so an edited or missing entry is detected.",
  },
  {
    icon: QrCode,
    title: "Emergency access with limits",
    body: "QR or break-glass sessions need identity and a reason, last 30 minutes, and notify you immediately.",
  },
  {
    icon: KeyRound,
    title: "Your records stay yours",
    body: "Export a standard FHIR-style summary or a backup of your profile whenever you want.",
  },
];

export default function SecuritySection() {
  return (
    <section id="security" className="bg-teal text-white">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-16 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-20">
        <div>
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.16em]"
            style={{ color: BRAND.palette.aqua }}
          >
            Security and privacy
          </p>
          <h2 className="mt-3 font-heading text-[27px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[36px]">
            Trust is built into every record.
          </h2>
          <p className="mt-4 max-w-[48ch] text-[14.5px] leading-relaxed text-white/70">
            Meditrail is designed so that information moves only with permission, and every access
            leaves a trace the patient can read.
          </p>
          <p className="mt-6 max-w-[48ch] rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-[12px] leading-relaxed text-white/70">
            Meditrail is a demonstration prototype built with fictional data. It does not claim
            regulatory certification or use in clinical care.
          </p>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.title} className="rounded-2xl border border-white/12 bg-white/5 p-5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{ background: "rgba(67,197,194,0.18)", color: BRAND.palette.aqua }}
              >
                <p.icon className="h-4 w-4" />
              </span>
              <h3 className="mt-3 font-heading text-[14.5px] font-semibold text-white">
                {p.title}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/70">{p.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}