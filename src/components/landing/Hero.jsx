import { Link } from "@tanstack/react-router";
import { ArrowRight, FileCheck2, ShieldCheck, Siren } from "lucide-react";
import { Image } from "@/components/ui/image";
import { BRAND } from "@/lib/brand";

const HERO_PHOTO =
  "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=1400&q=80";

const TRUST = [
  { icon: ShieldCheck, text: "Consent-scoped access" },
  { icon: FileCheck2, text: "Tamper-evident audit trail" },
  { icon: Siren, text: "Emergency access in seconds" },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-background">
      <div className="mx-auto max-w-[1180px] px-5 pb-12 pt-10 lg:pb-16 lg:pt-16">
        <div className="grid items-center gap-9 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-aqua/50 bg-aqua-100/70 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-teal">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: BRAND.palette.orange }} />
              {BRAND.tagline}
            </p>
            <h1 className="mt-5 font-heading text-[33px] font-extrabold leading-[1.06] tracking-[-0.025em] text-ink sm:text-[46px] lg:text-[55px]">
              Your health deserves a <span className="text-teal">connected journey.</span>
            </h1>
            <p className="mt-5 max-w-[54ch] text-[15px] leading-relaxed text-ink-700 sm:text-[16.5px]">
              One connected healthcare ecosystem bringing patients, doctors and hospitals together
              through accessible medical records.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-teal px-5 py-3 text-[13.5px] font-semibold text-white transition hover:bg-teal-900"
              >
                Create your account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-teal/25 bg-card px-5 py-3 text-[13.5px] font-semibold text-teal transition hover:border-teal/50 hover:bg-teal-50"
              >
                Sign in
              </Link>
            </div>
            <p className="mt-4 text-[12px] text-ink-500">
              Fictional demo environment · Demo OTP{" "}
              <span className="font-semibold text-ink-700">123456</span>
            </p>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[26px] border border-border bg-muted">
              <Image
                src={HERO_PHOTO}
                alt="A doctor going through a patient's health records with them"
                className="h-[250px] w-full object-cover sm:h-[340px] lg:h-[470px]"
              />
            </div>
            <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-border bg-card/95 p-3.5 shadow-[0_24px_60px_-30px_rgba(8,8,8,0.5)] backdrop-blur sm:left-auto sm:right-5 sm:w-[272px]">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-aqua-100 text-teal">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                  Consent active
                </p>
              </div>
              <p className="mt-2 text-[12.5px] leading-snug text-ink-700">
                Dr. Anil Verma can view{" "}
                <span className="font-semibold text-ink">Labs &amp; encounters</span> until 6:00 PM.
              </p>
            </div>
          </div>
        </div>

        <ul className="mt-10 grid gap-2.5 sm:grid-cols-3 lg:mt-14">
          {TRUST.map((t) => (
            <li
              key={t.text}
              className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3 text-[12.5px] font-medium text-ink-700"
            >
              <t.icon className="h-4 w-4 shrink-0 text-teal" />
              {t.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}