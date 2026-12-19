import { Link } from "@tanstack/react-router";
import Logo from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";
import { useT } from "@/lib/i18n";

export default function LandingFooter() {
  const t = useT();
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-[1180px] px-5 py-10">
        <div className="flex flex-col gap-7 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo size={30} />
            <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-500">
              {t("brand_description")}
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-8 gap-y-2 text-[15px] font-medium text-ink-700" aria-label="Footer">
            <Link to="/login" className="transition hover:text-teal">
              {t("common_signin")}
            </Link>
            <Link to="/register" className="transition hover:text-teal">
              {t("common_create_account")}
            </Link>
            <Link to="/emergency" className="transition hover:text-teal">
              {t("landing_er_cta")}
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-5 text-[14px] text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="wordmark">{BRAND.name}</span> · {t("brand_tagline")}
          </p>
        </div>
      </div>
    </footer>
  );
}
