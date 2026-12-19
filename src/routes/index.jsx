import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import Splash from "@/components/brand/Splash";
import LandingHeader from "@/components/landing/LandingHeader";
import Hero from "@/components/landing/Hero";
import JourneySection from "@/components/landing/JourneySection";
import RolesSection from "@/components/landing/RolesSection";
import SecuritySection from "@/components/landing/SecuritySection";
import LandingFooter from "@/components/landing/LandingFooter";
import { BRAND } from "@/lib/brand";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meditrail — Your Health Journey, Connected." },
      {
        name: "description",
        content:
          "One connected healthcare ecosystem bringing patients, doctors and hospitals together through accessible medical records.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { hydrated } = useSession();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    const seen = sessionStorage.getItem("meditrail.splashSeen");
    const forced = window.location.search.includes("splash=1");
    if (seen && !forced) setShowSplash(false);
  }, [hydrated]);

  const finishSplash = () => {
    try {
      sessionStorage.setItem("meditrail.splashSeen", "1");
    } catch {
      /* storage blocked */
    }
    setShowSplash(false);
  };

  if (showSplash) return <Splash onDone={finishSplash} />;

  return (
    <div className="min-h-screen bg-background">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <LandingHeader />
      <main id="main">
        <Hero />
        <JourneySection />
        <RolesSection />
        <SecuritySection />

        <section className="bg-card">
          <div className="mx-auto max-w-[1180px] px-5 py-14 text-center lg:py-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal">
              {BRAND.tagline}
            </p>
            <h2 className="mx-auto mt-3 max-w-[22ch] font-heading text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[34px]">
              Bring your health journey together.
            </h2>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center rounded-xl bg-teal px-5 py-3 text-[13.5px] font-semibold text-white transition hover:bg-teal-900"
              >
                Create your account
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-teal/25 bg-card px-5 py-3 text-[13.5px] font-semibold text-teal transition hover:border-teal/50 hover:bg-teal-50"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}