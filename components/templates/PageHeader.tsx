import React from "react";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  italicAccent?: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  italicAccent,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="mb-8 border-b border-hairline/80 pb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          {eyebrow && (
            <div className="badge-sheen inline-flex items-center gap-2 rounded-pill border border-accent-border/75 bg-gradient-to-r from-accent-soft to-amber-soft/75 px-3 py-0.5 shadow-xs">
              <span className="h-1.5 w-1.5 rounded-pill bg-gradient-to-r from-accent to-amber-bright" />
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
                {eyebrow}
              </p>
            </div>
          )}
          <h1 className="text-[28px] font-semibold leading-[1.14] tracking-[-0.028em] text-ink sm:text-[36px]">
            {title}
            {italicAccent && (
              <>
                {" "}
                <span className="font-display-italic font-normal text-gradient ml-0.5 text-[1.08em]">
                  {italicAccent}
                </span>
              </>
            )}
          </h1>
          {description && (
            <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </div>
    </div>
  );
}
