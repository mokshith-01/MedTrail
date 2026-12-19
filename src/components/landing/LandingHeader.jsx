import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import Logo from "@/components/brand/Logo";

const LINKS = [
  { href: "#journey", label: "The journey" },
  { href: "#roles", label: "For everyone" },
  { href: "#security", label: "Security" },
];

export default function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-5">
        <Link to="/" aria-label="Meditrail home" className="shrink-0">
          <Logo size={34} />
        </Link>

        <nav
          className="hidden items-center gap-7 text-[13px] font-medium text-ink-700 md:flex"
          aria-label="Page sections"
        >
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition hover:text-teal">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            to="/login"
            className="rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-teal transition hover:bg-teal-50"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-teal-900 sm:px-3.5 sm:text-[12.5px]"
          >
            Create account
            <ArrowRight className="hidden h-3.5 w-3.5 sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}