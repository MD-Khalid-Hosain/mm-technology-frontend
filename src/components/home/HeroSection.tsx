import Link from "next/link";
import { Container } from "@/components/ui/Container";

/* Placeholder campaign banners in brand colours; replace with campaign artwork and target URLs from the API. */
export function HeroSection() {
  return (
    <section aria-label="Promotions" className="pt-2 md:pt-4">
      <Container>
        <div className="grid gap-2 md:gap-3 lg:grid-cols-[1fr_320px]">
          <Link
            href="/laptop"
            className="relative block min-h-[148px] overflow-hidden rounded-md sm:min-h-[180px] md:min-h-[280px] lg:min-h-[320px]"
          >
            <PromoBanner
              className="bg-gradient-to-r from-navy via-navy/90 to-primary"
              title="December Laptop Fest"
              subtitle="Exclusive deals on laptops & accessories"
              badge="MM Technology"
            />
          </Link>

          <div className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-1">
            <Link
              href="/gaming"
              className="relative block min-h-[100px] overflow-hidden rounded-md sm:min-h-[130px] lg:min-h-[154px]"
            >
              <PromoBanner
                className="bg-gradient-to-tr from-brand-orange-strong to-brand-orange"
                title="Gaming Gear"
                subtitle="Level up your setup"
                small
              />
            </Link>
            <Link
              href="/components/ssd"
              className="relative block min-h-[100px] overflow-hidden rounded-md sm:min-h-[130px] lg:min-h-[154px]"
            >
              <PromoBanner
                className="bg-gradient-to-tr from-primary to-navy"
                title="SSD & Storage"
                subtitle="Faster performance"
                small
              />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

function PromoBanner({
  className,
  title,
  subtitle,
  badge,
  small,
}: {
  className: string;
  title: string;
  subtitle: string;
  badge?: string;
  small?: boolean;
}) {
  return (
    <div className={`flex h-full flex-col justify-end p-4 text-white md:p-6 ${className}`}>
      {badge && (
        <span className="mb-auto inline-block w-fit rounded bg-brand-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-navy">
          {badge}
        </span>
      )}
      {!badge && <span className="mb-2 block h-1 w-8 rounded bg-brand-gold" aria-hidden />}
      <p
        className={`font-bold leading-tight ${
          small ? "text-base md:text-lg" : "text-xl md:text-3xl"
        }`}
      >
        {title}
      </p>
      <p className={`mt-1 text-white/90 ${small ? "text-xs md:text-sm" : "text-sm"}`}>
        {subtitle}
      </p>
    </div>
  );
}
