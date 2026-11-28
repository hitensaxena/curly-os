"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { promoteFinding } from "@/lib/music-api";
import type { Finding } from "@/lib/music-types";

const STATUSES: Array<{ value: string; label: string; blurb: string }> = [
  {
    value: "hypothesis",
    label: "Hypothesis",
    blurb:
      "Stored as a hypothesis. It is never returned as established fact, and only appears in divergent recall.",
  },
  {
    value: "conjecture",
    label: "Conjecture",
    blurb:
      "Weaker than a hypothesis. Kept as a speculative note; visible only in divergent recall.",
  },
  {
    value: "belief",
    label: "Belief",
    blurb: "A worldview you hold. Beliefs surface in normal recall alongside canonical facts.",
  },
  {
    value: "canonical",
    label: "Canonical",
    blurb:
      "Established. Surfaces everywhere as fact. Choose this only if you consider it settled.",
  },
];

/**
 * Promotion is the deliberate step that writes a finding into CurlyOS memory.
 * The status is always visible before confirming, and nothing is preselected
 * as canonical. Mounted only while open, so every opening starts clean.
 */
export function PromoteDialog({
  finding,
  onClose,
  onPromoted,
}: {
  finding: Finding;
  onClose: () => void;
  onPromoted: () => void;
}) {
  const [status, setStatus] = useState("hypothesis");
  const [text, setText] = useState(`${finding.title}. ${finding.statement}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memoryId, setMemoryId] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const result = await promoteFinding(finding.id, status, text.trim() || undefined);
      setMemoryId(result.memory_id);
      onPromoted();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const selected = STATUSES.find((s) => s.value === status);

  return (
    <Modal open onClose={onClose} title="Promote to CurlyOS memory" widthClass="max-w-2xl">
      {memoryId ? (
        <div className="space-y-4">
          <p className="text-sm text-foreground">Promoted as {status}.</p>
          <p className="text-xs text-muted">
            Memory id <code className="font-mono text-disabled">{memoryId}</code>
          </p>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-medium text-foreground">{finding.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{finding.statement}</p>
          </div>

          <fieldset>
            <legend className="mb-2 text-[10px] uppercase tracking-[0.18em] text-accent-2">
              Epistemic status
            </legend>
            <div className="space-y-1">
              {STATUSES.map((s) => (
                <label
                  key={s.value}
                  className={[
                    "flex cursor-pointer gap-3 rounded border px-3 py-2 transition-colors",
                    status === s.value
                      ? "border-accent/60 bg-accent-soft"
                      : "border-border hover:bg-surface-2",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="epistemic_status"
                    value={s.value}
                    checked={status === s.value}
                    onChange={() => setStatus(s.value)}
                    className="mt-1 accent-[color:var(--accent)]"
                  />
                  <span>
                    <span className="block text-xs font-medium text-foreground">{s.label}</span>
                    <span className="block text-[11px] leading-relaxed text-muted">{s.blurb}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="promote-text"
              className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-accent-2"
            >
              Text to store
            </label>
            <textarea
              id="promote-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              className="w-full rounded border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-foreground focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-muted">
              Edit freely. This exact text becomes the memory, with the finding and its run
              recorded as provenance.
            </p>
          </div>

          {selected ? (
            <p className="rounded border border-border bg-surface px-3 py-2 text-[11px] leading-relaxed text-subtle">
              You are about to write a CurlyOS memory as{" "}
              <strong className="text-foreground">{selected.label.toLowerCase()}</strong>.{" "}
              {selected.blurb}
            </p>
          ) : null}

          {error ? <p className="text-xs text-danger">{error}</p> : null}

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={confirm} loading={busy} disabled={!text.trim()}>
              Promote to memory
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
