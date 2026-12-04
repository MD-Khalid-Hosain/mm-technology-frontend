"use client";

import { ArrowUp, MessageCircle, Phone } from "lucide-react";

export function FloatingWidgets() {
  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="fixed bottom-[4.5rem] right-4 z-50 flex flex-col gap-2 lg:bottom-6">
      <a
        href="tel:09609663284"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-md hover:bg-primary/90"
        aria-label="Call us"
      >
        <Phone className="h-5 w-5" />
      </a>
      <a
        href="#"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md hover:opacity-95"
        aria-label="WhatsApp"
      >
        <MessageCircle className="h-5 w-5" />
      </a>
      <button
        type="button"
        onClick={scrollTop}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white shadow-md hover:bg-navy/90"
        aria-label="Back to top"
      >
        <ArrowUp className="h-5 w-5" />
      </button>
    </div>
  );
}