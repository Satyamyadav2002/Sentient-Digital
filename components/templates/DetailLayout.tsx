import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function DetailLayout({
  backHref,
  backLabel,
  header,
  primary,
  secondary,
}: {
  backHref: string;
  backLabel: string;
  header: React.ReactNode;
  primary: React.ReactNode;
  secondary: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {backLabel}
      </Link>
      {header}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">{primary}</div>
        <div className="space-y-5 xl:col-span-5">{secondary}</div>
      </div>
    </div>
  );
}
