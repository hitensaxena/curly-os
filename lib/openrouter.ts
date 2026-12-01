// Server-only LLM access for the webapp chat.
//
// Speaks the OpenAI chat-completions protocol to any compatible endpoint. The
// default is the local OpenCode Go bridge (127.0.0.1:8799, launchd
// `art.curlybrackets.opencode-go-bridge`) — it owns the `x-opencode-session`
// header and rotates the short-lived token, so this file only needs a base URL.
//
// Override with CURLYOS_CHAT_BASE_URL / CURLYOS_CHAT_MODEL / CURLYOS_CHAT_API_KEY
// to point chat at any other OpenAI-compatible provider.
const BASE = (
  process.env.CURLYOS_CHAT_BASE_URL ?? "http://127.0.0.1:8799/v1"
).replace(/\/+$/, "");

export const CHAT_COMPLETIONS_URL = `${BASE}/chat/completions`;
export const CHAT_MODEL = process.env.CURLYOS_CHAT_MODEL ?? "beam-free";

// Ordered failover chain (primary first, then backups). A model that 429s or
// errors before the stream opens is skipped for the next. Both are free-tier
// models on the OpenCode Go plan — same chain as CurlyOS-Core's NADAM/CURLYOS
// model policy, so no paid inference is used anywhere in the system.
const DEFAULT_CHAIN = "beam-free,hy4-flash-free";
export const CHAT_MODEL_CHAIN: string[] = (() => {
  const raw = process.env.CURLYOS_CHAT_MODEL_CHAIN ?? DEFAULT_CHAIN;
  const chain = raw.split(",").map((s) => s.trim()).filter(Boolean);
  return [CHAT_MODEL, ...chain.filter((m) => m !== CHAT_MODEL)];
})();

export function chatKey(): string {
  // The local bridge ignores the value; kept so any OpenAI-compatible provider
  // works by setting one env var.
  return process.env.CURLYOS_CHAT_API_KEY ?? "bridge";
}
