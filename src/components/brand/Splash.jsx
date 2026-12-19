import { useEffect, useRef, useState } from "react";
import Logo from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";

export default function Splash({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const finished = useRef(false);

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reduced ? 1500 : 2400;

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    setProgress(100);
    setExiting(true);
    window.setTimeout(onDone, 360);
  };

  useEffect(() => {
    const start = Date.now();
    const skipTimer = window.setTimeout(() => setCanSkip(true), 800);
    const tick = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(tick);
        finish();
      }
    }, 50);
    const hardStop = window.setTimeout(finish, 3600);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(skipTimer);
      window.clearTimeout(hardStop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const motionClass = reduced ? "reduce-motion" : "";

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => canSkip && finish()}
      className={`on-dark fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden ${motionClass} ${
        exiting ? "ts-exit" : ""
      }`}
      style={{ background: BRAND.palette.teal }}
    >
      <span className="sr-only">{BRAND.displayName} is loading</span>

      <div className="flex flex-col items-center px-6">
        <div className="ts-wordmark">
          <Logo size={60} dark />
        </div>

        {!BRAND.logoUrl && (
          <p className="ts-tagline mt-5 text-center" style={{ color: BRAND.palette.aqua, fontSize: 14 }}>
            {BRAND.tagline}
          </p>
        )}

        <div className="ts-progress mt-10 flex flex-col items-center gap-3">
          <div className="h-[2px] w-[120px] overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full w-full origin-left rounded-full"
              style={{
                background: BRAND.palette.aqua,
                transform: `scaleX(${progress / 100})`,
                transition: "transform 120ms linear",
              }}
            />
          </div>
          <span className="text-[11px] tracking-wide text-white/60">
            Connecting your health journey…
          </span>
        </div>
      </div>

      <p className="ts-foot absolute bottom-6 text-[11px] tracking-[0.16em] text-white/40">
        PROTOTYPE · FICTIONAL DATA
      </p>

      {canSkip && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finish();
          }}
          className="absolute bottom-5 right-5 rounded-full border border-white/25 px-4 py-2 text-xs font-medium text-white/80 transition hover:border-white/50 hover:text-white"
        >
          Skip
        </button>
      )}
    </div>
  );
}