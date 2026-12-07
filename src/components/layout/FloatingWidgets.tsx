"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Headset, MessageCircle, Phone, X } from "lucide-react";
import { siteContact } from "@/lib/site";

const fab =
  "flex h-11 w-11 items-center justify-center rounded-full text-white shadow-md transition-[transform,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * One contact button that expands to Call / WhatsApp, plus Back-to-top
 * once the page is scrolled – keeps the stack from covering content.
 */
export function FloatingWidgets() {
  const [contactOpen, setContactOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!contactOpen) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setContactOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setContactOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [contactOpen]);

  const scrollTop = () => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div
      ref={rootRef}
      className="fixed bottom-[4.5rem] right-3 z-40 flex flex-col items-center gap-2 xl:bottom-6 xl:right-5"
    >
      <div className="relative">
        {/* Absolutely positioned above the toggle so the closed menu takes no space. */}
        <div
          id="floating-contact"
          className={`absolute bottom-full left-0 mb-2 flex origin-bottom flex-col gap-2 transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
            contactOpen
              ? "visible translate-y-0 scale-100 opacity-100"
              : "invisible translate-y-3 scale-90 opacity-0"
          }`}
        >
          <a
            href={siteContact.hotlineHref}
            className={`${fab} bg-primary hover:bg-primary/90`}
            aria-label="Call us"
          >
            <Phone className="h-5 w-5" aria-hidden />
          </a>
          <a
            href={siteContact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`${fab} bg-[#25D366] hover:opacity-95`}
            aria-label="Chat on WhatsApp"
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setContactOpen((v) => !v)}
          aria-expanded={contactOpen}
          aria-controls="floating-contact"
          aria-label={contactOpen ? "Close contact options" : "Contact us"}
          className={`${fab} bg-brand-orange-strong hover:bg-brand-orange-strong/90`}
        >
          {contactOpen ? (
            <X className="h-5 w-5" aria-hidden />
          ) : (
            <Headset className="h-5 w-5" aria-hidden />
          )}
        </button>
      </div>

      {showTop && (
        <button
          type="button"
          onClick={scrollTop}
          className={`${fab} animate-rise-in bg-navy hover:bg-navy/90 motion-reduce:animate-none`}
          aria-label="Back to top"
        >
          <ArrowUp className="h-5 w-5" aria-hidden />
        </button>
      )}
    </div>
  );
}
