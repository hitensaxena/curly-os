"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { REVIEW_LABEL, reviewTone } from "@/components/studio/kinds";
import { reviewFinding } from "@/lib/music-api";
import type { Finding } from "@/lib/music-types";

/**
 * Accept / reject / defer. Accepting records the artist's agreement; it does
 * not write memory. Promotion is a separate control (PromoteDialog).
 */
export function ReviewActions({
  finding,
  onChanged,
}: {
  finding: Finding;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<"accept" | "reject" | "defer" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(decision: "accept" | "reject" | "defer") {
    setBusy(decision);
    setError(null);
    try {
      await reviewFinding(finding.id, decision);
      onChanged();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[11px] text-muted">
          Review:{" "}
          <span className={reviewTone(finding.review_status)}>
            {REVIEW_LABEL[finding.review_status]}
          </span>
        </span>
        <Button
          size="sm"
          variant="primary"
          loading={busy === "accept"}
          disabled={busy !== null}
          onClick={() => act("accept")}
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="secondary"
          loading={busy === "reject"}
          disabled={busy !== null}
          onClick={() => act("reject")}
        >
          Reject
        </Button>
        <Button
          size="sm"
          variant="ghost"
          loading={busy === "defer"}
          disabled={busy !== null}
          onClick={() => act("defer")}
        >
          Defer
        </Button>
      </div>
      {error ? <p className="mt-2 text-xs text-danger">Review failed: {error}</p> : null}
    </div>
  );
}
