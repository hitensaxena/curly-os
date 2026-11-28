import { kindMeta } from "@/components/studio/kinds";

export function KindBadge({ kind, className }: { kind: string; className?: string }) {
  const meta = kindMeta(kind);
  return (
    <span
      className={["inline-flex items-center gap-1.5", className].filter(Boolean).join(" ")}
      title={meta.hint}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.bar}`} aria-hidden />
      <span className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${meta.tone}`}>
        {meta.label}
      </span>
    </span>
  );
}
