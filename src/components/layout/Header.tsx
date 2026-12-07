import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  GitCompare,
  Heart,
  Monitor,
  Tag,
  Wrench,
} from "lucide-react";
import { AccountMenu, LoginLink } from "@/components/account/AccountMenu";
import { MiniCart } from "@/components/cart/MiniCart";
import { Container } from "@/components/ui/Container";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { SearchForm } from "@/components/layout/SearchForm";
import { ShopCountBadge } from "@/components/product/ShopButtons";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";

/* Desktop header from xl (1280px); below that MobileHeader + drawers are used. */

const pill =
  "flex h-10 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white transition-colors hover:bg-primary/90";

const headerActions = [
  { label: "Offers", href: "#", icon: Tag },
  { label: "Tools", href: "#", icon: Wrench },
  { label: "PC Builder", href: "/pc-builder", icon: Monitor },
] as const;

export function Header() {
  return (
    <header className="border-b border-border bg-white text-foreground">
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

      <div className="min-w-0 flex-1 px-1">
        <SearchForm />
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {headerActions.map(({ label, href, icon: Icon }) => (
          <Link key={label} href={href} className={pill}>
            <Icon className="h-4 w-4 shrink-0" strokeWidth={2.1} aria-hidden />
            {label}
          </Link>
        ))}
        <UtilityIconRail />
        {/* The session cookie is request data: guests see "Login" straight away. */}
        <Suspense fallback={<LoginLink pillClass={pill} />}>
          <AccountMenu pillClass={pill} />
        </Suspense>
      </div>
    </div>
  );
}

const railLink =
  "relative flex h-full w-12 items-center justify-center transition-colors hover:bg-background hover:text-primary";

function UtilityIconRail() {
  const items = [
    { label: "Compare", href: "#", icon: GitCompare, badge: "compare" },
    { label: "Wishlist", href: "#", icon: Heart, badge: "wishlist" },
  ] as const;

  // No overflow-hidden here: the mini cart drops out of the last item.
  return (
    <ul className="flex h-10 rounded-md border border-border bg-white text-navy" aria-label="Quick links">
      {items.map(({ label, href, icon: Icon, badge }, index) => (
        <li key={label} className={index > 0 ? "border-l border-border" : ""}>
          <Link href={href} className={`${railLink} ${index === 0 ? "rounded-l-md" : ""}`} aria-label={label}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
            <ShopCountBadge kind={badge} className="right-1.5 top-1" />
          </Link>
        </li>
      ))}
      <MiniCart linkClassName={`${railLink} rounded-r-md`} />
    </ul>
  );
}
