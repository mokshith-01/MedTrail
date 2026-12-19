import { Activity, FileCheck2, QrCode, ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useT } from "@/lib/i18n";

const JOURNEY_PHOTO =
  "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80";

export default function JourneySection() {
  const t = useT();
  const features = [
    { icon: Activity, title: t("landing_feat_1_title"), body: t("landing_feat_1_body") },
    { icon: ShieldCheck, title: t("landing_feat_2_title"), body: t("landing_feat_2_body") },
    { icon: QrCode, title: t("landing_feat_3_title"), body: t("landing_feat_3_body") },
    { icon: FileCheck2, title: t("landing_feat_4_title"), body: t("landing_feat_4_body") },
  ];

  return (
    <section id="journey" className="border-y border-border bg-card py-16 lg:py-20">
      <div className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
        <div className="relative overflow-hidden rounded-[26px] border border-border bg-muted">
          <Image
            src={JOURNEY_PHOTO}
            alt="A doctor reviewing a patient's medical records"
            className="h-[280px] w-full object-cover sm:h-[380px] lg:h-[480px]"
          />
        </div>

        <div>
          <p className="text-[14px] font-semibold uppercase tracking-[0.1em] text-teal">
            {t("landing_journey_eyebrow")}
          </p>
          <h2 className="mt-3 font-heading text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
            {t("landing_journey_title")}
          </h2>
          <p className="mt-4 max-w-[56ch] text-[16px] leading-relaxed text-ink-500">
            {t("landing_journey_body")}
          </p>

          <ul className="mt-7 grid gap-5 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f.title}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-aqua-100 text-teal">
                  <f.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-2.5 font-heading text-[16px] font-semibold text-ink">
                  {f.title}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-500">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
