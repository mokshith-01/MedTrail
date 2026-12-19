import { Link } from "@tanstack/react-router";
import { ArrowRight, FileCheck2, ShieldCheck, Siren } from "lucide-react";
import { Image } from "@/components/ui/image";
import { BRAND } from "@/lib/brand";
import { useT } from "@/lib/i18n";

const HERO_PHOTO =
  "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=1400&q=80";

export default function Hero() {
  const t = useT();
  const trust = [
    { icon: ShieldCheck, text: t("landing_trust_consent") },
    { icon: FileCheck2, text: t("landing_trust_audit") },
    { icon: Siren, text: t("landing_trust_emergency") },
  ];

  return (
    <section className="relative overflow-hidden bg-background">
      <div className="mx-auto max-w-[1180px] px-5 pb-12 pt-10 lg:pb-16 lg:pt-16">
        <div className="grid items-center gap-9 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-aqua/50 bg-aqua-100/70 px-3.5 py-1.5 text-[14px] font-semibold text-teal">
              <span className="h-2 w-2 rounded-full" style={{ background: BRAND.palette.orange }} />
              {t("brand_tagline")}
            </p>
            <h1 className="mt-5 font-heading text-[34px] font-extrabold leading-[1.08] tracking-[-0.025em] text-ink sm:text-[46px] lg:text-[54px]">
              {t("landing_hero_title_1")}{" "}
              <span className="text-teal">{t("landing_hero_title_2")}</span>
            </h1>
            <p className="mt-5 max-w-[54ch] text-[16px] leading-relaxed text-ink-700 sm:text-[18px]">
              {t("landing_hero_body")}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-teal-900"
              >
                {t("common_create_account")} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-[48px] items-center rounded-xl border border-teal/25 bg-card px-5 py-3 text-[15px] font-semibold text-teal transition hover:border-teal/50 hover:bg-teal-50"
              >
                {t("common_signin")}
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[26px] border border-border bg-muted">
              <Image
                src={HERO_PHOTO}
                alt="A physician reviewing a patient's health records"
                className="h-[250px] w-full object-cover sm:h-[340px] lg:h-[470px]"
              />
            </div>
            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-border bg-card/95 p-4 shadow-[0_24px_60px_-30px_rgba(8,8,8,0.5)] backdrop-blur sm:left-auto sm:right-5 sm:w-[300px]">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-aqua-100 text-teal">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <p className="text-[14px] font-semibold uppercase tracking-[0.06em] text-ink-500">
                  {t("landing_consent_active")}
                </p>
              </div>
              <p className="mt-2 text-[14px] leading-snug text-ink-700">
                {t("landing_consent_card")}
              </p>
            </div>
          </div>
        </div>

        <ul className="mt-10 grid gap-3 sm:grid-cols-3 lg:mt-14">
          {trust.map((item) => (
            <li
              key={item.text}
              className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3.5 text-[15px] font-medium text-ink-700"
            >
              <item.icon className="h-5 w-5 shrink-0 text-teal" />
              {item.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
