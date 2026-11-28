// Types for the Music Extension API (`/api/music/*`).
// Shapes mirror the live FastAPI responses; nothing here is aspirational.

export type FindingKind =
  | "established"
  | "emerging"
  | "hypothesis"
  | "contradiction"
  | "question"
  | "more_evidence_needed"
  | "project_difference";

export type ReviewStatus = "proposed" | "accepted" | "rejected" | "deferred";
export type RunStatus = "pending" | "running" | "succeeded" | "failed" | "skipped";
export type ModelTier = "fast" | "agentic" | "deep";

export interface MusicArtist {
  id: string;
  slug: string;
  name: string;
  bio: string | null;
  properties: Record<string, unknown>;
  valid_from: string | null;
  valid_to: string | null;
}

export interface ArtistProfile {
  id: string;
  version: number;
  philosophy: string | null;
  sonic_principles: unknown[];
  emotional_territory: string | null;
  audiovisual_language: string | null;
  identity_refs: string[];
  epistemic_status: string;
  review_status: ReviewStatus;
  valid_from: string | null;
  valid_to: string | null;
}

export interface ArtistDetail extends MusicArtist {
  profiles: ArtistProfile[];
  counts: { projects: number; compositions: number };
}

export interface MusicProject {
  id: string;
  artist_id: string;
  slug: string;
  name: string;
  status: string;
  entity_id: string | null;
  properties: Record<string, unknown>;
  valid_from: string | null;
  valid_to: string | null;
  /** Present on the list endpoint only. */
  composition_count?: number;
}

export interface Finding {
  id: string;
  run_id: string;
  cognition_type: string;
  kind: FindingKind;
  title: string;
  statement: string;
  evidence_refs: string[];
  confidence: number | null;
  epistemic_status: string;
  review_status: ReviewStatus;
  reviewed_at: string | null;
  review_note: string | null;
  promoted_memory_id: string | null;
  project_id: string | null;
  properties: { contradicts_refs?: string[] } & Record<string, unknown>;
  valid_to: string | null;
  created_at: string | null;
}

export interface FindingSummary {
  id: string;
  title: string;
  statement: string;
  confidence: number | null;
  evidence_refs: string[];
}

export interface CognitionRun {
  id: string;
  cognition_type: string;
  status: RunStatus;
  model: string | null;
  project_id: string | null;
  error: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string | null;
  evidence_count?: number;
  params?: { evidence_ids?: string[]; max_evidence?: number; model?: string; raw_preview?: string; parse_stats?: Record<string, number> };
  findings?: Finding[];
}

export interface MusicIdentity {
  artist: { id: string; slug: string; name: string; bio: string | null } | null;
  artist_profile: {
    id: string;
    philosophy: string | null;
    sonic_principles: unknown[];
    emotional_territory: string | null;
    audiovisual_language: string | null;
  } | null;
  project_profiles: Array<{
    id: string;
    project_id: string;
    direction: string | null;
    musical_characteristics: unknown[];
    emotional_territory: string | null;
    audiovisual_language: string | null;
  }>;
  findings_by_kind: Record<string, FindingSummary[]>;
  accepted_count: number;
}

export interface MusicDecision {
  id: string;
  title: string;
  question: string | null;
  chosen: string;
  rationale: string;
  reversible: boolean | null;
  project_id: string | null;
  composition_id: string | null;
  decided_at: string | null;
}

export interface EvidenceItem {  id: string;
  kind: string;
  found: boolean;
  label: string | null;
  text: string | null;
  epistemic_status: string | null;
  meta: Record<string, unknown>;
}

export interface ListResponse<T> {
  items: T[];
  count: number;
}
