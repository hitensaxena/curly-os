import type { ReactNode } from "react";

/**
 * Section — an editorial block: eyebrow, title, optional right-hand meta, and
 * a hairline rule. No card, no shadow; hierarchy comes from type and space.
 */
export function Section({
  eyebrow,
  title,
  aside,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={["border-t border-border pt-5", className].filter(Boolean).join(" ")}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          {eyebrow ? (
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-2">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="mt-1 text-sm font-semibold tracking-tight text-foreground">{title}</h2>
        </div>
        {aside ? <div className="text-xs text-muted">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function Stat({ value, label, tone }: { value: ReactNode; label: string; tone?: string }) {
  return (
    <div>
      <p className={["text-2xl font-semibold tabular-nums", tone ?? "text-foreground"].join(" ")}>
        {value}
      </p>
      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}
