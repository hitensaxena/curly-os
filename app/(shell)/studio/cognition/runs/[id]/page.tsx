"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { PageHeading } from "@/components/ui/PageHeading";
import { FindingRow } from "@/components/studio/FindingRow";
import { Section } from "@/components/studio/Section";
import { KIND_ORDER, kindMeta, runTone } from "@/components/studio/kinds";
import { getRun } from "@/lib/music-api";
import type { CognitionRun, Finding } from "@/lib/music-types";

export default function RunDetailPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const [run, setRun] = useState<CognitionRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const fresh = await getRun(runId);
        if (!cancelled) {
          setRun(fresh);
          setError(null);
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [runId, version]);

  const refresh = () => {
    setLoading(true);
    setVersion((v) => v + 1);
  };

  const grouped = useMemo(() => {
    const map = new Map<string, Finding[]>();
    for (const f of run?.findings ?? []) {
      map.set(f.kind, [...(map.get(f.kind) ?? []), f]);
    }
    return map;
  }, [run]);

  if (loading) {
    return <p className="text-xs text-muted">Loading run…</p>;
  }

  if (error || !run) {
    return (
      <div className="space-y-4">
        <PageHeading eyebrow="Cognition" title="Run" />
        <p className="rounded border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error ?? "Run not found."}
        </p>
        <Link href="/studio/cognition" className="text-xs text-accent-2 hover:text-foreground">
          ← Back to the Lab
        </Link>
      </div>
    );
  }

  const stats = run.params?.parse_stats as Record<string, number> | undefined;
  const preview = run.params?.raw_preview;

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Cognition run"
        title={run.cognition_type.replaceAll("_", " ")}
        subtitle={run.id}
        actions={
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={refresh}
              className="text-xs text-muted transition-colors hover:text-foreground"
            >
              Refresh
            </button>
            <Link href="/studio/cognition" className="text-xs text-muted hover:text-foreground">
              ← Lab
            </Link>
          </div>
        }
      />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-border py-4 text-xs sm:grid-cols-3 lg:grid-cols-6">
        <Meta label="Status">
          <span className={`uppercase tracking-wider ${runTone(run.status)}`}>{run.status}</span>
        </Meta>
        <Meta label="Model">{run.model ?? "—"}</Meta>
        <Meta label="Evidence">{run.evidence_count ?? 0}</Meta>
        <Meta label="Findings">{run.findings?.length ?? 0}</Meta>
        <Meta label="Started">{run.started_at ? new Date(run.started_at).toLocaleString() : "—"}</Meta>
        <Meta label="Finished">{run.finished_at ? new Date(run.finished_at).toLocaleString() : "—"}</Meta>
      </dl>

      {run.error ? (
        <div className="rounded border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          <p className="font-medium text-foreground">Run failed</p>
          <p className="mt-1 text-xs leading-relaxed text-subtle">{run.error}</p>
        </div>
      ) : null}

      {preview ? (
        <Section eyebrow="Diagnostics" title="Model response could not be parsed">
          {stats ? (
            <p className="mb-2 text-[11px] text-muted">
              {Object.entries(stats).map(([k, v]) => `${k}: ${v}`).join(" · ")}
            </p>
          ) : null}
          <pre className="max-h-64 overflow-auto rounded border border-border bg-surface p-3 text-[11px] leading-relaxed text-subtle">
            {preview}
          </pre>
        </Section>
      ) : null}

      <Section eyebrow="Findings" title="What this run proposed" aside={<span>{run.findings?.length ?? 0}</span>}>
        {(run.findings?.length ?? 0) === 0 ? (
          <p className="text-xs text-muted">
            This run produced no findings. {stats ? "The response did not contain usable records." : ""}
          </p>
        ) : (
          <div className="space-y-6">
            {KIND_ORDER.filter((k) => grouped.has(k)).map((kind) => (
              <div key={kind}>
                <p className={`mb-1 text-[10px] uppercase tracking-[0.18em] ${kindMeta(kind).tone}`}>
                  {kindMeta(kind).label} · {grouped.get(kind)?.length}
                </p>
                <div>
                  {(grouped.get(kind) ?? []).map((f) => (
                    <FindingRow key={f.id} finding={f} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-0.5 text-subtle">{children}</dd>
    </div>
  );
}
