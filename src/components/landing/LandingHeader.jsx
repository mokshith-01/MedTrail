import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import Logo from "@/components/brand/Logo";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { useT } from "@/lib/i18n";

export default function LandingHeader() {
  const t = useT();
  const links = [
    { href: "#journey", label: t("landing_journey") },
    { href: "#roles", label: t("landing_roles") },
    { href: "#security", label: t("landing_security") },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-card/90 backdrop-blur">
      <div className="mx-auto flex min-h-[68px] max-w-[1180px] items-center justify-between gap-3 px-5 py-2">
        <Link to="/" aria-label="Meditrail home" className="shrink-0">
          <Logo size={34} />
        </Link>

        <nav
          className="hidden items-center gap-7 text-[15px] font-medium text-ink-700 md:flex"
          aria-label="Page sections"
        >
          {links.map((l) => (
            <a key={l.href} href={l.href} className="transition hover:text-teal">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <Link
            to="/login"
            className="inline-flex min-h-[48px] items-center rounded-xl px-3 text-[14px] font-semibold text-teal transition hover:bg-teal-50"
          >
            {t("common_signin")}
          </Link>
          <Link
            to="/register"
            className="hidden min-h-[48px] items-center gap-1.5 rounded-xl bg-teal px-4 text-[14px] font-semibold text-white transition hover:bg-teal-900 sm:inline-flex"
          >
            {t("common_create_account")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
