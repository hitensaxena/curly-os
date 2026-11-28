"use client";

import { useEffect, useState } from "react";

import { resolveEvidence } from "@/lib/music-api";
import type { EvidenceItem } from "@/lib/music-types";

const KIND_LABEL: Record<string, string> = {
  memory: "memory",
  identity_fact: "identity fact",
  entity: "graph entity",
  episode: "episode",
  composition: "composition",
  project: "project",
  collection: "collection",
  finding: "finding",
  feature: "feature",
  classification: "classification",
  unknown: "unrecognised",
};

type Resolved =
  | { key: string; ok: true; items: EvidenceItem[] }
  | { key: string; ok: false; error: string };

/**
 * Resolves evidence ids to their stored rows. Unresolved references stay
 * visible and labelled as unresolved — the UI never invents a summary.
 */
export function EvidenceList({
  ids,
  emptyLabel = "No evidence references.",
}: {
  ids: string[];
  emptyLabel?: string;
}) {
  const key = ids.join("|");
  const [resolved, setResolved] = useState<Resolved | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await resolveEvidence(ids);
        if (!cancelled) setResolved({ key, ok: true, items: res.items });
      } catch (e: unknown) {
        if (!cancelled) {
          setResolved({ key, ok: false, error: e instanceof Error ? e.message : String(e) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // `key` captures the identity of `ids`; the array itself is re-created per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (ids.length === 0) {
    return <p className="text-xs text-muted">{emptyLabel}</p>;
  }

  const current = resolved?.key === key ? resolved : null;

  if (!current) {
    return (
      <ul className="space-y-2" aria-busy="true">
        {ids.map((ref) => (
          <li key={ref} className="h-10 animate-pulse rounded bg-surface" />
        ))}
      </ul>
    );
  }

  if (!current.ok) {
    return <p className="text-xs text-danger">Could not resolve evidence: {current.error}</p>;
  }

  return (
    <ul className="divide-y divide-border/60">
      {current.items.map((item) => (
        <li key={item.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="flex items-baseline gap-2">
              <span className="text-[10px] uppercase tracking-[0.16em] text-accent-2">
                {KIND_LABEL[item.kind] ?? item.kind}
              </span>
              {item.epistemic_status ? (
                <span className="text-[10px] uppercase tracking-wider text-muted">
                  {item.epistemic_status}
                </span>
              ) : null}
              {!item.found ? (
                <span className="text-[10px] uppercase tracking-wider text-danger">unresolved</span>
              ) : null}
            </span>
            <code className="font-mono text-[10px] text-disabled">{item.id}</code>
          </div>
          {item.found ? (
            <p className="mt-1 text-xs leading-relaxed text-subtle">{item.text ?? item.label}</p>
          ) : (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              No stored row for this reference in your scope.
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
