import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="flex min-h-[60vh] flex-col items-start justify-center gap-6">
      <p className="text-sm text-faint">404</p>
      <h1 className="text-4xl md:text-5xl">This page does not exist.</h1>
      <Link href="/" className="inline-flex items-center rounded-full border border-line-strong px-6 py-3 text-sm transition hover:border-fg/60">
        Back to the home page
      </Link>
    </section>
  );
}
