// Labels and colour roles for music findings. The backend's `kind` values are
// the source of truth; these only make them readable without changing meaning.

import type { FindingKind, ReviewStatus } from "@/lib/music-types";

export const KIND_ORDER: FindingKind[] = [
  "established",
  "emerging",
  "hypothesis",
  "contradiction",
  "more_evidence_needed",
  "question",
  "project_difference",
];

export const KIND_META: Record<
  FindingKind,
  { label: string; tone: string; bar: string; hint: string }
> = {
  established: {
    label: "Established",
    tone: "text-accent",
    bar: "bg-accent",
    hint: "Supported by the evidence the run was given.",
  },
  emerging: {
    label: "Emerging",
    tone: "text-accent-2",
    bar: "bg-accent-2",
    hint: "A recurring pattern that is not yet fully established.",
  },
  hypothesis: {
    label: "Hypothesis",
    tone: "text-warning",
    bar: "bg-warning",
    hint: "A possible interpretation that needs further investigation.",
  },
  contradiction: {
    label: "Contradiction",
    tone: "text-danger",
    bar: "bg-danger",
    hint: "Evidence or interpretations that conflict with each other.",
  },
  more_evidence_needed: {
    label: "More evidence needed",
    tone: "text-subtle",
    bar: "bg-subtle",
    hint: "The system cannot reach a conclusion from what it has.",
  },
  question: {
    label: "Question",
    tone: "text-subtle",
    bar: "bg-subtle",
    hint: "A question the artist can answer better than the system.",
  },
  project_difference: {
    label: "Project difference",
    tone: "text-accent-3",
    bar: "bg-accent-3",
    hint: "Where one project diverges from the shared artist identity.",
  },
};

export function kindMeta(kind: string) {
  return (
    KIND_META[kind as FindingKind] ?? {
      label: kind.replaceAll("_", " "),
      tone: "text-muted",
      bar: "bg-muted",
      hint: "",
    }
  );
}

export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  proposed: "Proposed",
  accepted: "Accepted",
  rejected: "Rejected",
  deferred: "Deferred",
};

export function reviewTone(status: ReviewStatus): string {
  if (status === "accepted") return "text-success";
  if (status === "rejected") return "text-danger";
  if (status === "deferred") return "text-warning";
  return "text-muted";
}

export function runTone(status: string): string {
  if (status === "succeeded") return "text-success";
  if (status === "failed") return "text-danger";
  if (status === "running") return "text-accent-2";
  return "text-muted";
}

export function formatConfidence(value: number | null): string {
  return value === null || value === undefined ? "—" : value.toFixed(2);
}
