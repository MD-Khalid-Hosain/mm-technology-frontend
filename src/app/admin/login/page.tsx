import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { DEV_ADMIN_EMAIL, DEV_ADMIN_PASSWORD, getAdminSession, usesDevAdminMock } from "@/lib/api/admin-auth";
import { safeAdminRedirect } from "@/lib/admin-session";
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";

export const metadata: Metadata = {
  title: "Admin Login",
};

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const devLogin = usesDevAdminMock();

  return (
    <main id="main" className="relative flex flex-1 items-center justify-center overflow-hidden bg-navy px-4 py-10">
      {/* Brand glow + faint grid behind the card. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(7,86,164,0.6),transparent_45%),radial-gradient(circle_at_88%_88%,rgba(243,107,22,0.16),transparent_40%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:44px_44px]"
      />

      <Suspense fallback={null}>
        <RedirectIfSignedIn searchParams={searchParams} />
      </Suspense>

      <div className="relative w-full max-w-[440px]">
        <div className="overflow-hidden rounded-xl bg-white shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
          <div className="h-1 bg-gradient-to-r from-primary via-primary to-brand-orange" aria-hidden />

          <div className="px-6 py-8 sm:px-9 sm:py-10">
            <Image
              src={BRAND_LOGO_SRC}
              alt="MM Technology"
              width={BRAND_LOGO_WIDTH}
              height={BRAND_LOGO_HEIGHT}
              loading="eager"
              sizes="200px"
              className="mx-auto h-11 w-auto object-contain"
            />

            <div className="mt-6 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
                Admin Panel
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy">Sign in to your account</h1>
              <p className="mt-1.5 text-sm text-muted">Use the email and password of your staff account.</p>
            </div>

            <div className="mt-7">
              <AdminLoginForm />
            </div>

            {devLogin && (
              <p className="mt-5 rounded-md border border-dashed border-brand-gold bg-brand-gold/10 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                <strong>Development login:</strong> {DEV_ADMIN_EMAIL} / {DEV_ADMIN_PASSWORD}
                <span className="block text-muted">Shown only while the admin login uses the development mock.</span>
              </p>
            )}
          </div>

          <p className="flex items-center gap-2 border-t border-border bg-background px-6 py-3.5 text-xs text-muted sm:px-9">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
            Authorised staff only. Sign-in activity may be recorded.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 text-xs text-white/70">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded transition-colors hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
            Back to store
          </Link>
          <span>MM Technology Admin</span>
        </div>
      </div>
    </main>
  );
}

/** Already signed in: skip the form and continue to the admin panel. */
async function RedirectIfSignedIn({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const [admin, query] = await Promise.all([getAdminSession(), searchParams]);
  if (admin) {
    redirect(safeAdminRedirect(query.next));
  }
  return null;
}
