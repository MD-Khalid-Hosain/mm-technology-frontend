import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { GitCompare, Gift, Heart, Monitor, Zap } from "lucide-react";
import { AccountMenu, LoginLink } from "@/components/account/AccountMenu";
import { MiniCart } from "@/components/cart/MiniCart";
import { Container } from "@/components/ui/Container";
import { HeaderLinkText, headerIconClass, headerLinkClass } from "@/components/layout/header-link";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { SearchForm } from "@/components/layout/SearchForm";
import { ShopCountBadge } from "@/components/product/ShopButtons";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";

/* Desktop header from xl (1280px); below that MobileHeader + drawers are used. */

/* Two-line links: orange icon, white title, grey subtitle. */
const headerLinks = [
  { title: "Offers", subtitle: "Latest Offers", href: "#", icon: Gift, blink: false },
  { title: "Special Offer", subtitle: "Special Deals", href: "#", icon: Zap, blink: true },
] as const;

/* PC Builder stands out as a blue gradient button (both ends keep AA contrast with white text). */
const pcBuilderButton =
  "flex h-11 shrink-0 items-center gap-2 rounded-md bg-linear-to-r from-primary to-[#3740c0] px-5 text-sm font-bold whitespace-nowrap text-white shadow-sm transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/* White icon buttons (compare, wishlist, cart) with orange count badges. */
const iconLink =
  "relative flex h-10 w-10 items-center justify-center rounded-md text-white transition-colors hover:bg-white/10 hover:text-brand-orange focus-visible:outline-2 focus-visible:outline-white";

export function Header() {
  return (
    <header className="border-b border-white/10 bg-header text-white">
      <Container className="py-2.5">
        <MobileHeader />
        <DesktopHeaderBar />
      </Container>
    </header>
  );
}

function DesktopHeaderBar() {
  return (
    <div className="hidden items-center gap-2.5 xl:flex">
      <Link href="/" className="mr-1 flex shrink-0 items-center py-0.5" aria-label="MM Technology home">
        <Image
          src={BRAND_LOGO_SRC}
          alt="MM Technology"
          width={BRAND_LOGO_WIDTH}
          height={BRAND_LOGO_HEIGHT}
          loading="eager"
          sizes="240px"
          className="h-11 w-auto max-w-[240px] object-contain object-left"
        />
      </Link>

      <div className="min-w-0 flex-1 px-2">
        <SearchForm variant="icon" />
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {headerLinks.map(({ title, subtitle, href, icon: Icon, blink }) => (
          <Link key={title} href={href} className={headerLinkClass}>
            <Icon
              className={`${headerIconClass} ${blink ? "fill-current animate-offer-blink motion-reduce:animate-none" : ""}`}
              strokeWidth={2}
              aria-hidden
            />
            <HeaderLinkText title={title} subtitle={subtitle} />
          </Link>
        ))}
        <Link href="/pc-builder" className={`${pcBuilderButton} mx-1.5`}>
          <Monitor className="h-4 w-4 shrink-0" strokeWidth={2.1} aria-hidden />
          PC Builder
        </Link>
        <UtilityIcons />
        {/* The session cookie is request data: guests see "Account · Register or Login" straight away. */}
        <Suspense fallback={<LoginLink />}>
          <AccountMenu />
        </Suspense>
      </div>
    </div>
  );
}

function UtilityIcons() {
  const items = [
    { label: "Compare", href: "#", icon: GitCompare, badge: "compare" },
    { label: "Wishlist", href: "#", icon: Heart, badge: "wishlist" },
  ] as const;

  // No overflow-hidden here: the mini cart drops out of the last item.
  return (
    <ul className="flex items-center" aria-label="Quick links">
      {items.map(({ label, href, icon: Icon, badge }) => (
        <li key={label}>
          <Link href={href} className={iconLink} aria-label={label}>
            <Icon className="h-[22px] w-[22px]" strokeWidth={1.9} aria-hidden />
            <ShopCountBadge kind={badge} className="right-0.5 top-0.5" />
          </Link>
        </li>
      ))}
      <MiniCart linkClassName={iconLink} />
    </ul>
  );
}
