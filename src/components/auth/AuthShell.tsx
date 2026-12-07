import type { ReactNode } from "react";
import { Heart, PackageSearch, ShieldCheck, Tag, type LucideIcon } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { siteContact } from "@/lib/site";
import { pageTitleClass } from "@/lib/typography";

const benefits: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: PackageSearch, title: "Track your orders", text: "Follow every order from confirmation to your doorstep." },
  { icon: Heart, title: "Save your wishlist", text: "Keep the products you love and find them on any device." },
  { icon: Tag, title: "Members-only offers", text: "Get early access to deals and flash sales." },
  { icon: ShieldCheck, title: "Faster, secure checkout", text: "Your addresses and details ready when you are." },
];

const cardClass =
  "mx-auto mt-2 grid max-w-[1000px] overflow-hidden rounded-lg border border-border bg-white shadow-[0_8px_24px_rgba(9,43,80,0.08)] lg:grid-cols-2";

const formColumnClass = "px-5 py-7 sm:px-10 sm:py-10";

/** Shared frame for the login and register pages: brand panel + form column. */
export function AuthShell({
  crumb,
  panelTitle,
  panelText,
  title,
  subtitle,
  children,
}: {
  crumb: string;
  panelTitle: string;
  panelText: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <Container className="py-4 md:py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: crumb }]} />

      <div className={cardClass}>
        <BrandPanel title={panelTitle} text={panelText} />

        <section className={formColumnClass} aria-labelledby="auth-title">
          <h1 id="auth-title" className={pageTitleClass}>
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          {children}
        </section>
      </div>
    </Container>
  );
}

function BrandPanel({ title, text }: { title: string; text: string }) {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-navy via-navy to-primary p-10 text-white lg:flex">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full border-[36px] border-white/5"
      />
      <div className="relative">
        <span className="mb-5 block h-1 w-10 rounded-full bg-brand-gold" aria-hidden />
        <h2 className="text-2xl font-bold leading-tight tracking-tight">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/80">{text}</p>
        <ul className="mt-8 space-y-5">
          {benefits.map(({ icon: Icon, title: benefit, text: detail }) => (
            <li key={benefit} className="flex gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white/10 text-brand-gold">
                <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold">{benefit}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-white/75">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="relative mt-10 text-sm text-white/80">
        Need help? Call{" "}
        <a href={siteContact.hotlineHref} className="font-semibold text-brand-gold hover:underline">
          {siteContact.hotlineLabel}
        </a>
      </p>
    </aside>
  );
}

/** Secondary full-width action, e.g. "Create an Account" under the login form. */
export const authOutlineButtonClass =
  "flex h-11 w-full items-center justify-center gap-2 rounded-md border border-primary text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Divider with a caption, e.g. "New to MM Technology?". */
export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <div className="my-6 flex items-center gap-3 text-xs font-medium text-muted">
      <span className="h-px flex-1 bg-border" aria-hidden />
      {children}
      <span className="h-px flex-1 bg-border" aria-hidden />
    </div>
  );
}

export function AuthTerms({ action }: { action: string }) {
  return (
    <p className="mt-6 text-center text-xs leading-relaxed text-muted">
      By {action}, you agree to MM Technology&apos;s Terms &amp; Conditions and Privacy Policy.
    </p>
  );
}
