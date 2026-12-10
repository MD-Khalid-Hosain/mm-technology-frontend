import Image from "next/image";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";

export function AdminLogo({ className }: { className: string }) {
  return (
    <Image
      src={BRAND_LOGO_SRC}
      alt="MM Technology"
      width={BRAND_LOGO_WIDTH}
      height={BRAND_LOGO_HEIGHT}
      loading="eager"
      sizes="180px"
      className={className}
    />
  );
}

/** Square "MM" mark for the collapsed sidebar, in the logo's gold-to-orange. */
export function AdminLogoMark() {
  return (
    <span
      aria-hidden
      className="bg-linear-to-b from-brand-gold to-brand-orange bg-clip-text text-lg font-black italic leading-none tracking-tighter text-transparent"
    >
      MM
    </span>
  );
}
