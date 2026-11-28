"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeading } from "@/components/ui/PageHeading";
import { Button } from "@/components/ui/Button";
import { EvidenceList } from "@/components/studio/EvidenceList";
import { KindBadge } from "@/components/studio/KindBadge";
import { PromoteDialog } from "@/components/studio/PromoteDialog";
import { ReviewActions } from "@/components/studio/ReviewActions";
import { Section } from "@/components/studio/Section";
import { formatConfidence, REVIEW_LABEL, reviewTone } from "@/components/studio/kinds";
import { getFinding } from "@/lib/music-api";
import type { Finding } from "@/lib/music-types";

export default function FindingDetailPage() {
  const params = useParams<{ id: string }>();
  const findingId = params.id;
  const [finding, setFinding] = useState<Finding | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const fresh = await getFinding(findingId);
        if (!cancelled) {
          setFinding(fresh);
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
  }, [findingId, version]);

  const refresh = () => {
    setLoading(true);
    setVersion((v) => v + 1);
  };

  if (loading) return <p className="text-xs text-muted">Loading finding…</p>;

  if (error || !finding) {
    return (
      <div className="space-y-4">
        <PageHeading eyebrow="Finding" title="Not found" />
        <p className="rounded border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error ?? "Finding not found."}
        </p>
        <Link href="/studio/cognition" className="text-xs text-accent-2 hover:text-foreground">
          ← Back to the Lab
        </Link>
      </div>
    );
  }

  const contradicts = (finding.properties?.contradicts_refs ?? []) as string[];
  const canPromote = finding.review_status === "accepted" && !finding.promoted_memory_id;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/studio/cognition" className="text-[11px] text-muted hover:text-foreground">
          ← Cognition
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <KindBadge kind={finding.kind} />
          <span className={`text-[11px] uppercase tracking-wider ${reviewTone(finding.review_status)}`}>
            {REVIEW_LABEL[finding.review_status]}
          </span>
          {finding.promoted_memory_id ? (
            <span className="text-[11px] uppercase tracking-wider text-accent-2">In memory</span>
          ) : null}
        </div>
        <h1 className="mt-2 max-w-3xl text-2xl font-semibold tracking-tight text-foreground text-glow">
          {finding.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-subtle">{finding.statement}</p>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-border py-4 text-xs sm:grid-cols-3 lg:grid-cols-5">
        <Meta label="Confidence">{formatConfidence(finding.confidence)}</Meta>
        <Meta label="Epistemic status">{finding.epistemic_status}</Meta>
        <Meta label="Project">
          {finding.project_id ? (
            <code className="font-mono text-[10px]">{finding.project_id}</code>
          ) : (
            "artist-wide"
          )}
        </Meta>
        <Meta label="Produced by">
          <Link href={`/studio/cognition/runs/${finding.run_id}`} className="text-accent-2 hover:text-foreground">
            {finding.run_id.slice(0, 14)}…
          </Link>
        </Meta>
        <Meta label="Created">
          {finding.created_at ? new Date(finding.created_at).toLocaleString() : "—"}
        </Meta>
      </dl>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-6">
          <Section eyebrow="Review" title="Your decision">
            <ReviewActions finding={finding} onChanged={refresh} />
            {finding.reviewed_at ? (
              <p className="mt-3 text-[11px] text-muted">
                Last reviewed {new Date(finding.reviewed_at).toLocaleString()}
                {finding.review_note ? ` — ${finding.review_note}` : ""}
              </p>
            ) : null}
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Accepting records your agreement. It does not write memory.
            </p>
          </Section>

          <Section eyebrow="Memory" title="Promotion">
            {finding.promoted_memory_id ? (
              <div className="space-y-3">
                <p className="text-xs text-subtle">
                  Written to CurlyOS memory as{" "}
                  <strong className="text-foreground">{finding.epistemic_status}</strong>.
                </p>
                <EvidenceList ids={[finding.promoted_memory_id]} />
              </div>
            ) : canPromote ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-subtle">
                  This finding is accepted but not yet memory. Promotion is a separate, explicit
                  step: you choose its epistemic status and the exact text stored.
                </p>
                <Button onClick={() => setPromoteOpen(true)}>Promote to memory…</Button>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-muted">
                Accept this finding to enable promotion. Accepted findings remain hypotheses until
                you promote them.
              </p>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section eyebrow="Why" title="Supporting evidence" aside={<span>{finding.evidence_refs.length}</span>}>
            <EvidenceList ids={finding.evidence_refs} />
          </Section>

          {contradicts.length > 0 ? (
            <Section eyebrow="Conflict" title="Contradicted by" aside={<span>{contradicts.length}</span>}>
              <EvidenceList ids={contradicts} />
            </Section>
          ) : null}
        </div>
      </div>

      {promoteOpen ? (
        <PromoteDialog
          finding={finding}
          onClose={() => setPromoteOpen(false)}
          onPromoted={refresh}
        />
      ) : null}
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
