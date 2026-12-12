import Link from "next/link";

import GitHubLink from "@/components/site/GitHubLink";
import Logo from "@/components/site/Logo";
import { NAV } from "@/lib/nav";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-10 gap-y-4 px-5 py-8 text-sm">
        <Link href="/" className="flex items-center gap-3">
          <Logo className="h-7 w-7" />
          <span className="font-serif text-lg">Jasmeet Singh</span>
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1 text-muted">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-fg">{n.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-5 text-faint">
          <GitHubLink href="https://github.com/jasmeet-singh-1801" label="GitHub" className="h-5 w-5" />
          <span className="text-xs">Berlin</span>
        </div>
        <p className="w-full text-xs text-faint">The N-body and water runs were computed in Python and are replayed here; the other simulations run in your browser.</p>
      </div>
    </footer>
  );
}
