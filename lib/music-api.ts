// Typed client for the Music Extension API, over the existing /api proxy.
// Relative URLs only, so the browser never sees CURLYOS_API_TOKEN — the token
// stays in the server-side proxy (app/api/[...path]/route.ts).

import type {
  ArtistDetail,
  CognitionRun,
  EvidenceItem,
  Finding,
  FindingKind,
  ListResponse,
  ModelTier,
  MusicArtist,
  MusicDecision,
  MusicIdentity,
  MusicProject,
  ReviewStatus,
} from "@/lib/music-types";

async function getJSON<T>(path: string, timeout = 30_000): Promise<T> {
  const res = await fetch(path, { signal: AbortSignal.timeout(timeout) });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body?.detail ?? body?.error ?? detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(`${path} → ${res.status} ${detail}`);
  }
  return (await res.json()) as T;
}

async function postJSON<T>(path: string, body: unknown, timeout = 30_000): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const payload = await res.json();
      detail = payload?.detail ?? payload?.error ?? detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

const id = (value: string) => encodeURIComponent(value);

// ── reads ────────────────────────────────────────────────────────────────────

export function getArtists(): Promise<ListResponse<MusicArtist>> {
  return getJSON("/api/music/artists");
}

export function getArtist(artistId: string): Promise<ArtistDetail> {
  return getJSON(`/api/music/artists/${id(artistId)}`);
}

export function getProjects(): Promise<ListResponse<MusicProject>> {
  return getJSON("/api/music/projects");
}

export function getIdentity(): Promise<MusicIdentity> {
  return getJSON("/api/music/identity");
}

export function getDecisions(limit = 50): Promise<ListResponse<MusicDecision>> {
  return getJSON(`/api/music/decisions?limit=${limit}`);
}

export function getFindings(params: {
  review_status?: ReviewStatus;
  kind?: FindingKind;
  limit?: number;
} = {}): Promise<ListResponse<Finding>> {
  const sp = new URLSearchParams();
  if (params.review_status) sp.set("review_status", params.review_status);
  if (params.kind) sp.set("kind", params.kind);
  sp.set("limit", String(params.limit ?? 200));
  return getJSON(`/api/music/findings?${sp}`);
}

export function getFinding(findingId: string): Promise<Finding> {
  return getJSON(`/api/music/findings/${id(findingId)}`);
}

export function getRuns(limit = 50): Promise<ListResponse<CognitionRun>> {
  return getJSON(`/api/music/cognition/runs?limit=${limit}`);
}

export function getRun(runId: string): Promise<CognitionRun> {
  return getJSON(`/api/music/cognition/runs/${id(runId)}`);
}

export function resolveEvidence(ids: string[]): Promise<ListResponse<EvidenceItem>> {
  if (ids.length === 0) return Promise.resolve({ items: [], count: 0 });
  return postJSON("/api/music/evidence/resolve", { ids: ids.slice(0, 100) });
}

// ── writes ───────────────────────────────────────────────────────────────────

export interface StartRunBody {
  tier: ModelTier;
  background?: boolean;
  max_evidence?: number;
}

export interface StartRunResult {
  run_id: string;
  status: string;
  background: boolean;
  findings?: number;
  error?: string;
  dropped_uncited?: number;
  evidence_supplied?: number;
}

export function startSonicIdentity(body: StartRunBody): Promise<StartRunResult> {
  // The run can take minutes on a slow model; the call itself returns at once
  // when background=true, which is what the Lab uses plus polling.
  return postJSON("/api/music/cognition/sonic-identity",
    { background: true, ...body }, 120_000);
}

export function reviewFinding(
  findingId: string,
  decision: "accept" | "reject" | "defer",
  note = "",
): Promise<{ id: string; review_status: ReviewStatus }> {
  return postJSON(`/api/music/findings/${id(findingId)}/review`, { decision, note });
}

export function promoteFinding(
  findingId: string,
  epistemicStatus: string,
  text?: string,
): Promise<{
  finding_id: string;
  memory_id: string;
  epistemic_status: string;
  embedded: number;
}> {
  return postJSON(`/api/music/findings/${id(findingId)}/promote`, {
    epistemic_status: epistemicStatus,
    ...(text ? { text } : {}),
  }, 120_000);
}
