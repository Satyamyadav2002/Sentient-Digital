import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center text-ink">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        404 · Page not found
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Return to the Sentient Digital Finance workspace to inspect payables, receivables, reconciliation, or compliance.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-control bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>
    </div>
  );
}
