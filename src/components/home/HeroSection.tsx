import Link from "next/link";
import { Container } from "@/components/ui/Container";

export function HeroSection() {
  return (
    <section className="pt-2 md:pt-4">
      <Container>
        <div className="grid gap-2 md:gap-3 lg:grid-cols-[1fr_320px]">
          <Link
            href="#"
            className="relative block min-h-[148px] overflow-hidden rounded-md sm:min-h-[180px] md:min-h-[280px] lg:min-h-[320px]"
          >
            <PromoBanner
              className="bg-gradient-to-r from-[#1e3a5f] via-[#2563eb] to-[#7c3aed]"
              title="December Laptop Fest"
              subtitle="Exclusive deals on laptops & accessories"
              badge="MM Technology"
            />
          </Link>

          <div className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-1">
            <Link
              href="#"
              className="relative block min-h-[100px] overflow-hidden rounded-md sm:min-h-[130px] lg:min-h-[154px]"
            >
              <PromoBanner
                className="bg-gradient-to-br from-[#f37021] to-[#e11d48]"
                title="Gaming Gear"
                subtitle="Level up your setup"
                small
              />
            </Link>
            <Link
              href="#"
              className="relative block min-h-[100px] overflow-hidden rounded-md sm:min-h-[130px] lg:min-h-[154px]"
            >
              <PromoBanner
                className="bg-gradient-to-br from-[#0d9488] to-[#0891b2]"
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
    <div
      className={`flex h-full flex-col justify-end p-4 text-white md:p-6 ${className}`}
    >
      {badge && (
        <span className="mb-auto inline-block w-fit rounded bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
          {badge}
        </span>
      )}
      <h2
        className={`font-bold leading-tight ${
          small ? "text-base md:text-lg" : "text-xl md:text-3xl"
        }`}
      >
        {title}
      </h2>
      <p className={`mt-1 text-white/90 ${small ? "text-xs" : "text-sm"}`}>
        {subtitle}
      </p>
      <span className="sr-only">Banner placeholder — replace with campaign artwork</span>
    </div>
  );
}