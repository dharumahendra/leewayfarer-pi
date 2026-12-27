import type { ReactNode } from "react";

/** A link that leaves the app, so it opens in a new window. */
export function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" dir="auto">
      {children}
    </a>
  );
}
