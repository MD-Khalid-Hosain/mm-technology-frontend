import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Page Not Found",
};

/* This page only answers 404, so there is no navigation UI to validate as instant. */
export const instant = false;

/** Unknown /admin/... URLs show the admin 404 instead of falling through to the store's catch-all. */
export default function AdminMissingPage() {
  notFound();
}
