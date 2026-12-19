import { Activity, FileCheck2, QrCode, ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";

const JOURNEY_PHOTO =
  "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80";

const FEATURES = [
  {
    icon: Activity,
    title: "One longitudinal timeline",
    body: "Consultations, diagnoses, prescriptions, labs, imaging, admissions, discharge summaries and vaccinations from every participating hospital, in order.",
  },
  {
    icon: ShieldCheck,
    title: "Patient-controlled consent",
    body: "Approve or decline each request. Choose the categories and how long access lasts. Revoke it at any moment.",
  },
  {
    icon: QrCode,
    title: "Emergency QR access",
    body: "A secure, revocable link to your emergency profile: only what a responder needs, only for the session, always logged.",
  },
  {
    icon: FileCheck2,
    title: "Transparent access history",
    body: "See who opened your records, when, for what purpose, and whether permission or emergency access applied.",
  },
];

export default function JourneySection() {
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal">
            One record, every hospital
          </p>
          <h2 className="mt-3 font-heading text-[27px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[36px]">
            A medical history that moves with you.
          </h2>
          <p className="mt-4 max-w-[56ch] text-[14.5px] leading-relaxed text-ink-500">
            Meditrail brings records from different healthcare providers into one chronological
            patient history, so a doctor can understand your story without hunting through
            disconnected documents.
          </p>

          <ul className="mt-7 grid gap-5 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aqua-100 text-teal">
                  <f.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-2.5 font-heading text-[14.5px] font-semibold text-ink">
                  {f.title}
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}