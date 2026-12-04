import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  GitCompare,
  Heart,
  LogIn,
  Monitor,
  Search,
  ShoppingCart,
  Tag,
  Wrench,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { BRAND_LOGO_SRC } from "@/lib/brand";

const pillPrimary =
  "flex shrink-0 items-center bg-primary text-white transition-colors hover:bg-primary/90";

const pillHeight = "h-[38px] md:h-10";

const pillTextAction =
  "gap-2 px-3.5 text-[11px] font-bold uppercase tracking-[0.06em] md:px-4 md:text-xs";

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
    <div className="hidden flex-col gap-2.5 lg:flex lg:flex-row lg:items-center lg:gap-2.5 xl:gap-[10px]">
      <BrandLogo />
      <SearchBar />
      <ScrollActionsAndAccount />
    </div>
  );
}

function BrandLogo() {
  return (
    <Link
      href="/"
      className="flex shrink-0 items-center py-0.5 lg:mr-1"
      aria-label="MM Technology home"
    >
      <Image
        src={BRAND_LOGO_SRC}
        alt="MM Technology"
        width={220}
        height={64}
        priority
        className="h-9 w-auto max-w-[min(42vw,200px)] object-contain object-left md:h-10 md:max-w-[220px] lg:h-11 lg:max-w-[240px]"
      />
    </Link>
  );
}

function SearchBar() {
  return (
    <div className="flex min-w-0 flex-1 items-center lg:px-1">
      <div
        className={`flex w-full overflow-hidden rounded-[6px] border border-border bg-white ${pillHeight}`}
      >
        <input
          type="search"
          placeholder="Type a product, brand or model..."
          className="min-h-0 min-w-0 flex-1 border-0 bg-white px-3 text-sm text-foreground outline-none placeholder:text-muted"
          aria-label="Search products"
        />
        <button
          type="button"
          className={`${pillPrimary} ${pillHeight} gap-2 rounded-none px-4 text-xs font-bold`}
          aria-label="Search"
        >
          <Search className="h-4 w-4" strokeWidth={2.25} />
          Search
        </button>
      </div>
    </div>
  );
}

function ScrollActionsAndAccount() {
  return (
    <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap xl:gap-[10px]">
      <HeaderActions />
      <UtilityIconRail />
      <LoginButton />
    </div>
  );
}

function HeaderActions() {
  const actions = [
    { label: "Offers", href: "#", icon: Tag },
    { label: "Tools", href: "#", icon: Wrench },
    { label: "PC Builder", href: "#", icon: Monitor },
  ] as const;

  return (
    <div className="hidden items-center gap-2 lg:flex xl:gap-[10px]">
      {actions.map(({ label, href, icon: Icon }) => (
        <Link
          key={label}
          href={href}
          className={`${pillPrimary} ${pillHeight} ${pillTextAction} rounded-[6px] whitespace-nowrap`}
        >
          <Icon className="h-4 w-4 shrink-0" strokeWidth={2.1} />
          {label}
        </Link>
      ))}
    </div>
  );
}

function UtilityIconRail() {
  const items = [
    { label: "Compare", href: "#", icon: GitCompare },
    { label: "Wishlist", href: "#", icon: Heart },
    { label: "Cart", href: "#", icon: ShoppingCart },
  ] as const;

  return (
    <div
      className={`flex ${pillHeight} overflow-hidden rounded-[6px] border border-border bg-white text-navy`}
      role="group"
      aria-label="Quick links"
    >
      {items.map(({ label, href, icon: Icon }, index) => (
        <Link
          key={label}
          href={href}
          className={`flex h-full w-11 items-center justify-center transition-colors hover:bg-background hover:text-primary md:w-12 ${
            index > 0 ? "border-l border-border" : ""
          }`}
          aria-label={label}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
        </Link>
      ))}
    </div>
  );
}

function LoginButton() {
  return (
    <Link
      href="#"
      className={`${pillPrimary} ${pillHeight} gap-2 rounded-[6px] px-3.5 text-sm font-semibold normal-case md:pl-4 md:pr-3`}
    >
      <LogIn className="h-4 w-4 shrink-0" strokeWidth={2.1} />
      <span>Login</span>
      <ChevronDown className="h-4 w-4 shrink-0 opacity-90" strokeWidth={2.25} />
    </Link>
  );
}