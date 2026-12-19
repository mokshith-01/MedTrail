import { Link } from "@tanstack/react-router";
import Logo from "@/components/brand/Logo";
import { BRAND } from "@/lib/brand";

export default function LandingFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-[1180px] px-5 py-10">
        <div className="flex flex-col gap-7 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo size={30} />
            <p className="mt-3 max-w-[42ch] text-[12.5px] leading-relaxed text-ink-500">
              {BRAND.description}
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-8 gap-y-2 text-[12.5px] font-medium text-ink-700" aria-label="Footer">
            <Link to="/login" className="transition hover:text-teal">
              Sign in
            </Link>
            <Link to="/register" className="transition hover:text-teal">
              Create account
            </Link>
            <Link to="/emergency" className="transition hover:text-teal">
              Emergency access
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-5 text-[11.5px] text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="wordmark">{BRAND.name}</span> · {BRAND.tagline}
          </p>
          <p>{BRAND.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}