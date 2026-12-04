import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  type LucideIcon,
} from "lucide-react";
import {
  affiliationLogos,
  informationLinks,
  policyLinks,
} from "@/data/footer";
import { Container } from "@/components/ui/Container";
import { footerMenuLinkClass, sectionTitleClass } from "@/lib/typography";

const socialGlyphClass =
  "text-lg font-bold leading-none lg:text-[11px] lg:font-bold";

const socialLinks = [
  { label: "Facebook", href: "#", className: "bg-[#1877F2]", glyph: "f" },
  { label: "X", href: "#", className: "bg-[#111827]", glyph: "X" },
  { label: "YouTube", href: "#", className: "bg-[#FF0000]", glyph: "▶" },
  {
    label: "Instagram",
    href: "#",
    className: "bg-gradient-to-br from-[#f58529] to-[#dd2a7b]",
    glyph: "◎",
  },
  { label: "LinkedIn", href: "#", className: "bg-[#0A66C2]", glyph: "in" },
  {
    label: "WhatsApp",
    href: "https://wa.me/+8801701663680",
    className: "bg-[#25D366]",
    glyph: "W",
  },
] as const;

export function Footer() {
  return (
    <footer className="bg-navy pb-14 text-white lg:pb-0">
      <Container className="py-8 md:py-10">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          <ContactColumn className="col-span-2 lg:col-span-1" />
          <FooterLinkColumn
            title="Information"
            links={informationLinks}
            className="lg:border-l lg:border-white/15 lg:pl-8"
          />
          <FooterLinkColumn
            title="Policies"
            links={policyLinks}
            className="lg:border-l lg:border-white/15 lg:pl-8"
          />
          <AffiliationColumn className="hidden lg:block lg:border-l lg:border-white/15 lg:pl-8" />
        </div>
      </Container>

      <div className="border-t border-white/10 bg-navy">
        <Container className="py-3 md:py-3.5">
          <div className="flex flex-col items-center gap-3 text-center md:flex-row md:items-center md:justify-between md:gap-4 md:text-left">
            <p className="text-xs leading-snug text-white/85 sm:text-sm md:max-w-[45%] md:text-base lg:max-w-none">
              Copyright © 2026, MM Technology. All Rights Reserved.
            </p>
            <div className="w-full max-w-[520px] shrink-0 md:w-auto md:max-w-[52%] lg:max-w-none">
              <Image
                src="/images/payment-methods.webp"
                alt="Visa, Mastercard, Amex, UnionPay, bKash, Nagad, and other payment methods"
                width={520}
                height={52}
                className="mx-auto h-8 w-auto max-w-full object-contain md:mx-0 md:ml-auto md:h-9"
              />
            </div>
          </div>
        </Container>
      </div>
    </footer>
  );
}

function ContactColumn({ className = "" }: { className?: string }) {
  return (
    <div className={`${className} lg:pr-6`}>
      <FooterHeading className="text-center lg:text-left">
        Contact Us
      </FooterHeading>
      <ul className="space-y-3 text-sm leading-relaxed text-white/75 md:text-base">
        <li className="flex gap-2">
          <Phone
            className="mt-0.5 h-4 w-4 shrink-0 text-white"
            strokeWidth={2}
          />
          <span>
            <span className="font-semibold text-white">Hotline:</span> (+88)
            09609663284
          </span>
        </li>
        <li className="flex gap-2">
          <Mail
            className="mt-0.5 h-4 w-4 shrink-0 text-white"
            strokeWidth={2}
          />
          <span>
            <span className="font-semibold text-white">Email:</span>{" "}
            info@mmtechnology.com.bd
          </span>
        </li>
        <li className="flex gap-2">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-white"
            strokeWidth={2}
          />
          <span>
            <span className="font-semibold text-white">Head Office:</span>{" "}
            Dhaka, Bangladesh
          </span>
        </li>
      </ul>

      <div className="mt-5 flex flex-wrap gap-2.5 lg:gap-2">
        {socialLinks.map(({ label, href, className, glyph }) => (
          <Link
            key={label}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
            aria-label={label}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition-all duration-300 hover:scale-110 hover:shadow-lg lg:h-8 lg:w-8 lg:hover:scale-100 lg:hover:shadow-sm ${className}`}
          >
            <span className={socialGlyphClass} aria-hidden>
              {glyph}
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-5 flex w-full flex-row gap-2">
        <FooterOutlineButton href="#" icon={MapPin} label="Our Location" />
        <FooterOutlineButton
          href="#"
          icon={MessageSquare}
          label="Complain Box"
        />
      </div>
    </div>
  );
}

function FooterOutlineButton({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-primary/60 bg-transparent px-3 py-2 text-xs font-semibold text-white transition-colors duration-200 hover:border-brand-gold hover:text-brand-gold"
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-current" strokeWidth={2} />
      {label}
    </Link>
  );
}

function FooterLinkColumn({
  title,
  links,
  className = "",
}: {
  title: string;
  links: readonly string[];
  className?: string;
}) {
  return (
    <div className={className}>
      <FooterHeading>{title}</FooterHeading>
      <ul className="space-y-2 md:space-y-3">
        {links.map((label) => (
          <li key={label}>
            <Link href="#" className={footerMenuLinkClass}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AffiliationColumn({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <FooterHeading>Affiliation</FooterHeading>
      <div className="rounded-lg bg-white px-4 py-5 text-center">
        <span className="text-lg font-bold tracking-wide text-navy">
          {affiliationLogos.primary}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {affiliationLogos.secondary.map((name) => (
          <div
            key={name}
            className="rounded-lg bg-white px-2 py-4 text-center text-[11px] font-bold text-navy"
          >
            {name}
          </div>
        ))}
      </div>
    </div>
  );
}

function FooterHeading({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <h3 className={`${sectionTitleClass} ${className}`}>{children}</h3>;
}