"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { PageHeading } from "@/components/ui/PageHeading";
import { KindBadge } from "@/components/studio/KindBadge";
import { Section } from "@/components/studio/Section";
import { KIND_ORDER, kindMeta } from "@/components/studio/kinds";
import { getFindings, getIdentity, resolveEvidence } from "@/lib/music-api";
import type { EvidenceItem, Finding, MusicIdentity } from "@/lib/music-types";

export default function IdentityExplorer() {
  const [identity, setIdentity] = useState<MusicIdentity | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const [memoryState, setMemoryState] = useState<{ key: string; items: EvidenceItem[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [ident, all] = await Promise.all([getIdentity(), getFindings({ limit: 500 })]);
        if (cancelled) return;
        setIdentity(ident);
        setFindings(all.items);
        setError(null);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [version]);

  const refresh = () => {
    setLoading(true);
    setVersion((v) => v + 1);
  };

  const accepted = useMemo(
    () => findings.filter((f) => f.review_status === "accepted" && !f.valid_to),
    [findings],
  );
  const promoted = useMemo(() => findings.filter((f) => f.promoted_memory_id), [findings]);
  const promotedKey = promoted.map((f) => f.promoted_memory_id).join("|");

  useEffect(() => {
    const ids = promoted
      .map((f) => f.promoted_memory_id)
      .filter((id): id is string => Boolean(id));
    if (ids.length === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await resolveEvidence(ids);
        if (!cancelled) setMemoryState({ key: promotedKey, items: res.items });
      } catch {
        if (!cancelled) setMemoryState({ key: promotedKey, items: [] });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promotedKey]);

  const memories = memoryState?.key === promotedKey ? memoryState.items : [];

  const byKind = useMemo(() => {
    const map = new Map<string, Finding[]>();
    for (const f of accepted) map.set(f.kind, [...(map.get(f.kind) ?? []), f]);
    return map;
  }, [accepted]);

  return (
    <div className="space-y-9">
      <PageHeading
        eyebrow="Identity"
        title="The evolving CRAZYMAGE identity"
        subtitle="A reading of the evidence. It changes when you accept, reject or promote — not on its own."
      />

      {error ? (
        <p className="rounded border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}{" "}
          <button onClick={refresh} className="underline underline-offset-2">
            Retry
          </button>
        </p>
      ) : null}

      <div className="border-y border-border py-5">
        {identity?.artist_profile?.philosophy ? (
          <blockquote className="max-w-3xl border-l-2 border-accent-2/60 pl-4 text-sm leading-relaxed text-subtle">
            {identity.artist_profile.philosophy}
          </blockquote>
        ) : (
          <p className="text-xs text-muted">
            No accepted artist profile is recorded. The philosophy below this line does not exist
            yet — the identity shown is assembled from reviewed findings only.
          </p>
        )}
        {identity?.artist_profile?.emotional_territory ? (
          <p className="mt-3 max-w-3xl text-xs leading-relaxed text-muted">
            Emotional territory: {identity.artist_profile.emotional_territory}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-6 text-xs">
        <div>
          <p className="text-2xl font-semibold tabular-nums text-foreground">
            {loading ? "…" : accepted.length}
          </p>
          <p className="text-[11px] uppercase tracking-wider text-muted">Accepted findings</p>
        </div>
        <div>
          <p className="text-2xl font-semibold tabular-nums text-accent-2">
            {loading ? "…" : promoted.length}
          </p>
          <p className="text-[11px] uppercase tracking-wider text-muted">Promoted to memory</p>
        </div>
        <div>
          <p className="text-2xl font-semibold tabular-nums text-foreground">
            {loading ? "…" : findings.length - accepted.length}
          </p>
          <p className="text-[11px] uppercase tracking-wider text-muted">Proposed / not accepted</p>
        </div>
      </div>

      {KIND_ORDER.map((kind) => {
        const rows = byKind.get(kind) ?? [];
        if (rows.length === 0) return null;
        return (
          <Section
            key={kind}
            eyebrow={kindMeta(kind).label}
            title={kindMeta(kind).hint}
            aside={<span>{rows.length}</span>}
          >
            <ul className="divide-y divide-border/60">
              {rows.map((f) => (
                <li key={f.id} className="py-3">
                  <Link href={`/studio/findings/${f.id}`} className="group block">
                    <span className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-medium text-foreground group-hover:text-accent-2">
                        {f.title}
                      </span>
                      {f.promoted_memory_id ? (
                        <span className="text-[10px] uppercase tracking-wider text-accent-2">
                          in memory
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                      {f.statement}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}

      <Section
        eyebrow="Memory"
        title="Promoted findings"
        aside={<span>{promoted.length}</span>}
      >
        {promoted.length === 0 ? (
          <p className="text-xs text-muted">Nothing has been promoted to memory yet.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {promoted.map((f) => {
              const memory = memories.find((m) => m.id === f.promoted_memory_id);
              return (
                <li key={f.id} className="py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      href={`/studio/findings/${f.id}`}
                      className="text-sm text-foreground hover:text-accent-2"
                    >
                      {f.title}
                    </Link>
                    <span className="flex items-baseline gap-3 text-[10px] uppercase tracking-wider">
                      <span className="text-muted">{f.epistemic_status}</span>
                      <code className="font-mono text-disabled">{f.promoted_memory_id}</code>
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {memory?.found
                      ? memory.text
                      : "Memory text unavailable — reference could not be resolved."}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          Hypotheses are stored but only surface in divergent recall. Beliefs and canonical
          memories surface in normal recall.
        </p>
      </Section>

      <Section
        eyebrow="Projects"
        title="Project-specific direction"
        aside={<span>{identity?.project_profiles.length ?? 0}</span>}
      >
        {(identity?.project_profiles.length ?? 0) === 0 ? (
          <p className="text-xs text-muted">
            No accepted project profiles. Project differences appear here when a finding of kind
            <span className="mx-1 text-accent-3">project_difference</span> is accepted.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {identity?.project_profiles.map((p) => (
              <li key={p.id} className="py-3">
                <p className="text-xs text-foreground">{p.direction ?? p.project_id}</p>
                {p.emotional_territory ? (
                  <p className="mt-1 text-xs text-muted">{p.emotional_territory}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="border-t border-border pt-4 text-[11px] text-muted">
        <KindBadge kind="hypothesis" /> findings are never promoted automatically. Every promotion
        is an explicit action recorded against the finding.
      </div>
    </div>
  );
}
