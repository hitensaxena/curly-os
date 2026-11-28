"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { PageHeading } from "@/components/ui/PageHeading";
import { FindingRow } from "@/components/studio/FindingRow";
import { KindBadge } from "@/components/studio/KindBadge";
import { Section, Stat } from "@/components/studio/Section";
import { KIND_ORDER, runTone } from "@/components/studio/kinds";
import { getDecisions, getFindings, getIdentity, getProjects, getRuns } from "@/lib/music-api";
import { relTime } from "@/lib/format";
import type {
  CognitionRun,
  Finding,
  MusicDecision,
  MusicIdentity,
  MusicProject,
} from "@/lib/music-types";

const FINDINGS_LIMIT = 500;

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? "—" : relTime(ms);
}

export default function StudioOverview() {
  const [identity, setIdentity] = useState<MusicIdentity | null>(null);
  const [projects, setProjects] = useState<MusicProject[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [runs, setRuns] = useState<CognitionRun[]>([]);
  const [decisions, setDecisions] = useState<MusicDecision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [identityRes, projectRes, findingRes, runRes, decisionRes] = await Promise.all([
          getIdentity(),
          getProjects(),
          getFindings({ limit: FINDINGS_LIMIT }),
          getRuns(100),
          getDecisions(20),
        ]);
        if (cancelled) return;
        setIdentity(identityRes);
        setProjects(projectRes.items);
        setFindings(findingRes.items);
        setRuns(runRes.items);
        setDecisions(decisionRes.items);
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

  const stats = useMemo(() => {
    const byKind = new Map<string, number>();
    for (const f of findings) byKind.set(f.kind, (byKind.get(f.kind) ?? 0) + 1);
    return {
      byKind,
      total: findings.length,
      proposed: findings.filter((f) => f.review_status === "proposed").length,
      accepted: identity?.accepted_count ?? findings.filter((f) => f.review_status === "accepted").length,
      promoted: findings.filter((f) => f.promoted_memory_id).length,
      runs: runs.length,
    };
  }, [findings, runs, identity]);

  const recentFindings = useMemo(
    () =>
      [...findings]
        .sort((a, b) => Date.parse(b.created_at ?? "") - Date.parse(a.created_at ?? ""))
        .slice(0, 6),
    [findings],
  );

  const recentRuns = runs.slice(0, 5);

  const established = findings.filter((f) => f.kind === "established" && f.review_status === "accepted");
  const emerging = findings.filter((f) => f.kind === "emerging" && f.review_status === "accepted");
  const openQuestions = findings.filter(
    (f) =>
      (f.kind === "question" || f.kind === "more_evidence_needed") &&
      f.review_status !== "rejected",
  );

  return (
    <div className="space-y-9">
      <PageHeading
        eyebrow="Creative intelligence"
        title="Studio"
        subtitle="What the evidence currently says about CRAZYMAGE — and what it does not."
        actions={
          <Link
            href="/studio/cognition"
            className="rounded border border-border px-3 py-1.5 text-xs text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            Open Cognition Lab →
          </Link>
        }
      />

      {error ? (
        <div className="rounded border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-foreground">
          Could not reach the CurlyOS API: {error}
          <button onClick={refresh} className="ml-2 underline underline-offset-2">
            Retry
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-border py-5 sm:grid-cols-3 lg:grid-cols-6">
        <Stat value={loading ? "…" : stats.runs >= 100 ? "100+" : stats.runs} label="Recent runs" />
        <Stat value={loading ? "…" : stats.total >= FINDINGS_LIMIT ? `${FINDINGS_LIMIT}+` : stats.total} label="Findings" />
        <Stat value={loading ? "…" : stats.proposed} label="Awaiting review" tone="text-warning" />
        <Stat value={loading ? "…" : stats.accepted} label="Accepted" tone="text-accent" />
        <Stat value={loading ? "…" : stats.promoted} label="In memory" tone="text-accent-2" />
        <Stat value={loading ? "…" : projects.length} label="Projects" />
      </div>

      <Section
        eyebrow="Identity"
        title="What the evidence currently supports"
        aside={<Link href="/studio/identity" className="hover:text-foreground">Identity explorer →</Link>}
      >
        {identity?.artist_profile?.philosophy ? (
          <blockquote className="mb-5 border-l-2 border-accent-2/60 pl-4 text-sm leading-relaxed text-subtle">
            {identity.artist_profile.philosophy}
          </blockquote>
        ) : (
          <p className="mb-5 text-xs text-muted">
            No accepted artist profile has been recorded yet. Findings below come from
            cognition runs, not from a profile you wrote.
          </p>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          <IdentityColumn
            label="Established"
            items={established}
            empty="Nothing has been accepted as established yet."
          />
          <IdentityColumn
            label="Emerging"
            items={emerging}
            empty="No emerging patterns accepted yet."
          />
          <IdentityColumn
            label="Open questions"
            items={openQuestions}
            empty="No open questions from cognition yet."
          />
        </div>
      </Section>

      <Section eyebrow="Projects" title="Five worlds" aside={<span>{projects.length} active</span>}>
        {projects.length === 0 && !loading ? (
          <p className="text-xs text-muted">No projects recorded.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {projects.map((p) => (
              <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
                <span className="flex items-baseline gap-3">
                  <span className="text-sm text-foreground">{p.name}</span>
                  <span className="text-[10px] uppercase tracking-wider text-muted">
                    {p.status}
                  </span>
                </span>
                <span className="flex items-baseline gap-4 text-[11px] text-muted">
                  <span className="tabular-nums">
                    {p.composition_count ?? 0}{" "}
                    {p.composition_count === 1 ? "composition" : "compositions"}
                  </span>
                  {p.entity_id ? (
                    <span className="text-accent-2">graph node</span>
                  ) : (
                    <span className="text-disabled">no graph node</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        eyebrow="Intelligence"
        title="Findings by category"
        aside={<span>{stats.total} total</span>}
      >
        <div className="mb-5 flex flex-wrap gap-x-6 gap-y-2">
          {KIND_ORDER.map((kind) => (
            <span key={kind} className="flex items-baseline gap-2">
              <KindBadge kind={kind} />
              <span className="text-xs tabular-nums text-muted">{stats.byKind.get(kind) ?? 0}</span>
            </span>
          ))}
        </div>

        {loading ? (
          <p className="text-xs text-muted">Loading findings…</p>
        ) : recentFindings.length === 0 ? (
          <p className="text-xs text-muted">
            No findings yet. Run Sonic Identity Cognition to produce the first set.
          </p>
        ) : (
          <div>
            {recentFindings.map((f) => (
              <FindingRow key={f.id} finding={f} />
            ))}
          </div>
        )}
      </Section>

      <Section
        eyebrow="Activity"
        title="Recent cognition runs"
        aside={<Link href="/studio/cognition" className="hover:text-foreground">All runs →</Link>}
      >
        {recentRuns.length === 0 ? (
          <p className="text-xs text-muted">No runs yet.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {recentRuns.map((run) => (
              <li key={run.id}>
                <Link
                  href={`/studio/cognition/runs/${run.id}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-xs transition-colors hover:text-foreground"
                >
                  <span className="flex items-baseline gap-3">
                    <span className={`uppercase tracking-wider ${runTone(run.status)}`}>
                      {run.status}
                    </span>
                    <span className="text-muted">{run.model ?? "model unknown"}</span>
                    <span className="text-muted tabular-nums">
                      {run.evidence_count ?? 0} evidence
                    </span>
                  </span>
                  <span className="text-muted">{timeAgo(run.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section eyebrow="Decisions" title="Creative decisions" aside={<span>{decisions.length}</span>}>
        {decisions.length === 0 ? (
          <p className="text-xs text-muted">
            No creative decisions recorded. Decisions are written through the API or MCP and
            appear here once recorded.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {decisions.slice(0, 5).map((d) => (
              <li key={d.id} className="py-3">
                <p className="text-sm text-foreground">{d.title}</p>
                <p className="mt-1 text-xs text-muted">{d.chosen}</p>
                <p className="mt-1 text-[11px] text-disabled">{timeAgo(d.decided_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function IdentityColumn({
  label,
  items,
  empty,
}: {
  label: string;
  items: Finding[];
  empty: string;
}) {
  return (
    <div>
      <p className="mb-2 text-[10px] uppercase tracking-[0.18em] text-muted">{label}</p>
      {items.length === 0 ? (
        <p className="text-xs text-disabled">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.slice(0, 3).map((f) => (
            <li key={f.id}>
              <Link
                href={`/studio/findings/${f.id}`}
                className="text-xs leading-relaxed text-subtle hover:text-foreground"
              >
                {f.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
