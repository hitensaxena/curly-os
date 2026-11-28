import Link from "next/link";

import { KindBadge } from "@/components/studio/KindBadge";
import { formatConfidence, REVIEW_LABEL, reviewTone } from "@/components/studio/kinds";
import type { Finding } from "@/lib/music-types";

/**
 * One finding as a row, not a card. The left rule carries the category colour,
 * so a long list can be scanned by kind without reading the labels.
 */
export function FindingRow({ finding }: { finding: Finding }) {
  const meta = finding.properties?.contradicts_refs?.length ?? 0;

  return (
    <Link
      href={`/studio/findings/${finding.id}`}
      className="group flex gap-4 border-b border-border/60 py-3.5 last:border-b-0"
    >
      <span
        className={`mt-1 h-8 w-px shrink-0 ${kindBar(finding.kind)}`}
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <KindBadge kind={finding.kind} />
          <span className="text-sm font-medium text-foreground group-hover:text-accent-2">
            {finding.title}
          </span>
        </span>
        <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-muted">
          {finding.statement}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
          <span className={reviewTone(finding.review_status)}>
            {REVIEW_LABEL[finding.review_status]}
          </span>
          <span className="tabular-nums">confidence {formatConfidence(finding.confidence)}</span>
          <span className="tabular-nums">
            {finding.evidence_refs.length} evidence
            {finding.evidence_refs.length === 1 ? "" : " refs"}
          </span>
          {meta > 0 ? <span className="text-danger">{meta} contradicted</span> : null}
          {finding.promoted_memory_id ? <span className="text-accent-2">in memory</span> : null}
        </span>
      </span>
    </Link>
  );
}

function kindBar(kind: string): string {
  switch (kind) {
    case "established":
      return "bg-accent";
    case "emerging":
      return "bg-accent-2";
    case "hypothesis":
      return "bg-warning";
    case "contradiction":
      return "bg-danger";
    case "project_difference":
      return "bg-accent-3";
    default:
      return "bg-subtle";
  }
}
