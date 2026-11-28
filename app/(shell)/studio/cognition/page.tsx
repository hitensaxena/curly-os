"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { PageHeading } from "@/components/ui/PageHeading";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/studio/Section";
import { runTone } from "@/components/studio/kinds";
import { getRun, getRuns, startSonicIdentity } from "@/lib/music-api";
import { relTime } from "@/lib/format";
import type { CognitionRun, ModelTier } from "@/lib/music-types";

const TERMINAL = new Set(["succeeded", "failed", "skipped"]);
const POLL_MS = 2000;
const POLL_LIMIT = 150; // ~5 minutes

const TIERS: Array<{ value: ModelTier; label: string; note: string }> = [
  { value: "fast", label: "fast", note: "Default. Structured reasoning on a smaller model." },
  { value: "agentic", label: "agentic", note: "Stronger model; slower and more expensive." },
  {
    value: "deep",
    label: "deep",
    note: "Currently unreliable on this machine's LLM bridge — the configured model returns empty content, and the run is recorded as failed rather than silently empty.",
  },
];

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? "—" : relTime(ms);
}

function duration(run: CognitionRun): string {
  if (!run.started_at || !run.finished_at) return "—";
  const ms = Date.parse(run.finished_at) - Date.parse(run.started_at);
  if (!Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function CognitionLab() {
  const [tier, setTier] = useState<ModelTier>("fast");
  const [runs, setRuns] = useState<CognitionRun[]>([]);
  const [run, setRun] = useState<CognitionRun | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingRuns, setLoadingRuns] = useState(true);
  const activeRun = useRef<string | null>(null);

  const loadRuns = useCallback(async () => {
    try {
      const res = await getRuns(100);
      setRuns(res.items);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingRuns(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await getRuns(100);
        if (!cancelled) setRuns(res.items);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoadingRuns(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Navigating away stops the poll loop.
  useEffect(() => () => {
    activeRun.current = null;
  }, []);

  async function runPolling(runId: string) {
    activeRun.current = runId;
    for (let attempt = 0; attempt < POLL_LIMIT; attempt += 1) {
      if (activeRun.current !== runId) return;
      try {
        const fresh = await getRun(runId);
        if (activeRun.current !== runId) return;
        setRun(fresh);
        if (TERMINAL.has(fresh.status)) break;
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e));
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
    void loadRuns();
  }

  async function start() {
    setStarting(true);
    setError(null);
    setRun(null);
    try {
      const res = await startSonicIdentity({ tier });
      await runPolling(res.run_id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setStarting(false);
    }
  }

  const inFlight = run !== null && !TERMINAL.has(run.status);
  const tierNote = TIERS.find((t) => t.value === tier)?.note;

  return (
    <div className="space-y-9">
      <PageHeading
        eyebrow="Cognition Lab"
        title="Sonic Identity Cognition"
        subtitle="One run reads your existing memories, identity facts, accepted findings and catalogue — then proposes what it sees."
      />

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          <div className="border border-border bg-surface/60 p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-accent-2">
              What a run receives
            </p>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-subtle">
              <li>Current memories retrieved from your existing hybrid recall.</li>
              <li>Current identity facts.</li>
              <li>Accepted artist and project profiles, and accepted findings.</li>
              <li>Compositions and any accepted classifications.</li>
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Every proposed finding must cite ids the run was actually given. Uncited claims are
              dropped before anything is stored.
            </p>
          </div>

          <div className="space-y-3">
            <label
              htmlFor="tier"
              className="block text-[10px] uppercase tracking-[0.18em] text-accent-2"
            >
              Model tier
            </label>
            <select
              id="tier"
              value={tier}
              onChange={(e) => setTier(e.target.value as ModelTier)}
              className="w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              {TIERS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {tierNote ? <p className="text-[11px] leading-relaxed text-muted">{tierNote}</p> : null}
          </div>

          <Button onClick={start} loading={starting || inFlight}>
            {inFlight ? "Running…" : "Start run"}
          </Button>

          {error ? (
            <p className="rounded border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-foreground">
              {error}
            </p>
          ) : null}
        </div>

        <div className="border-l border-border pl-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Current run</p>
          {!run ? (
            <p className="mt-3 text-xs text-muted">
              No run in progress. Completed runs appear below.
            </p>
          ) : (
            <div className="mt-3 space-y-3 text-xs">
              <p className={`uppercase tracking-wider ${runTone(run.status)}`}>{run.status}</p>
              <dl className="grid grid-cols-[7rem_1fr] gap-y-1.5 text-[11px]">
                <dt className="text-muted">model</dt>
                <dd className="text-subtle">{run.model ?? "—"}</dd>
                <dt className="text-muted">evidence supplied</dt>
                <dd className="text-subtle tabular-nums">{run.evidence_count ?? 0}</dd>
                <dt className="text-muted">findings</dt>
                <dd className="text-subtle tabular-nums">
                  {run.findings ? run.findings.length : "…"}
                </dd>
                <dt className="text-muted">duration</dt>
                <dd className="text-subtle tabular-nums">{duration(run)}</dd>
              </dl>
              {run.error ? (
                <p className="rounded border border-danger/40 bg-danger/10 px-3 py-2 text-[11px] leading-relaxed">
                  {run.error}
                </p>
              ) : null}
              {TERMINAL.has(run.status) ? (
                <Link
                  href={`/studio/cognition/runs/${run.id}`}
                  className="inline-block text-accent-2 hover:text-foreground"
                >
                  Open run and findings →
                </Link>
              ) : (
                <p className="text-[11px] text-muted">Polling every {POLL_MS / 1000}s.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <Section eyebrow="History" title="Cognition runs" aside={<span>{runs.length}</span>}>
        {loadingRuns ? (
          <p className="text-xs text-muted">Loading runs…</p>
        ) : runs.length === 0 ? (
          <p className="text-xs text-muted">No runs yet.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {runs.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/studio/cognition/runs/${r.id}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 transition-colors hover:text-foreground"
                >
                  <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
                    <span className={`uppercase tracking-wider ${runTone(r.status)}`}>
                      {r.status}
                    </span>
                    <span className="text-subtle">{r.model ?? "model unknown"}</span>
                    <span className="text-muted tabular-nums">{r.evidence_count ?? 0} evidence</span>
                    <span className="text-muted tabular-nums">{duration(r)}</span>
                  </span>
                  <span className="flex items-baseline gap-3 text-[11px] text-muted">
                    <code className="font-mono text-disabled">{r.id.slice(0, 12)}</code>
                    <span>{timeAgo(r.created_at)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
