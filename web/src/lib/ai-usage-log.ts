import "server-only";
import { after } from "next/server";
import { aiCostMicros } from "./ai-cost";
import { AsyncLocalStorage } from "node:async_hooks";
import { getStore } from "./store";

/** Adds up the cost of every AI call made inside `withCostMeter`, e.g. all the work on one resume. */
const meter = new AsyncLocalStorage<{ micros: number }>();

export async function withCostMeter<T>(fn: () => Promise<T>): Promise<{ result: T; micros: number }> {
  const box = { micros: 0 };
  const result = await meter.run(box, fn);
  return { result, micros: box.micros };
}

/** Saves the tokens and cost of one AI call for the owner dashboard. Never blocks or fails the request. */
export function logAiUsage(
  model: string,
  purpose: string,
  usage: { input_tokens: number; output_tokens: number; server_tool_use?: { web_search_requests?: number } | null } | undefined,
) {
  if (!usage) return;
  const costMicros = aiCostMicros(model, usage.input_tokens, usage.output_tokens, usage.server_tool_use?.web_search_requests ?? 0);
  const box = meter.getStore();
  if (box) box.micros += costMicros;
  if (process.env.AI_USAGE_LOG === "0") return;
  const save = () =>
    getStore()
      .addAiUsage({
        model,
        purpose,
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
        costMicros,
        createdAt: new Date().toISOString(),
      })
      .catch((err) => console.error("ai usage log failed", err));
  try {
    after(save); // after the response is sent
  } catch {
    void save(); // outside a request (scripts)
  }
}
