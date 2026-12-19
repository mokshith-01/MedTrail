import { FileCheck2, KeyRound, QrCode, Share2 } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { useT } from "@/lib/i18n";

export default function SecuritySection() {
  const t = useT();
  const points = [
    { icon: Share2, title: t("landing_sec_1_title"), body: t("landing_sec_1_body") },
    { icon: FileCheck2, title: t("landing_sec_2_title"), body: t("landing_sec_2_body") },
    { icon: QrCode, title: t("landing_sec_3_title"), body: t("landing_sec_3_body") },
    { icon: KeyRound, title: t("landing_sec_4_title"), body: t("landing_sec_4_body") },
  ];

  return (
    <section id="security" className="bg-teal text-white">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-16 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:py-20">
        <div>
          <p
            className="text-[14px] font-semibold uppercase tracking-[0.1em]"
            style={{ color: BRAND.palette.aqua }}
          >
            {t("landing_sec_eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-[28px] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[36px]">
            {t("landing_sec_title")}
          </h2>
          <p className="mt-4 max-w-[48ch] text-[16px] leading-relaxed text-white/80">
            {t("landing_sec_body")}
          </p>
          <p className="mt-6 max-w-[48ch] rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-[14px] leading-relaxed text-white/80">
            {t("landing_sec_note")}
          </p>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {points.map((p) => (
            <li key={p.title} className="rounded-2xl border border-white/12 bg-white/5 p-5">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ background: "rgba(67,197,194,0.18)", color: BRAND.palette.aqua }}
              >
                <p.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-heading text-[16px] font-semibold text-white">
                {p.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/80">{p.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
