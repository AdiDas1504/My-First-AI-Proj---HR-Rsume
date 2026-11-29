"use client";

import { useState } from "react";
import { overflow } from "@/lib/resume-length";
import type { TailoredResume } from "@/lib/types";
import type { Revised } from "./revise-panel";

/** Shown when the resume (e.g. after manual edits) no longer fits on one page. */
export function OnePageNotice({ resume, endpoint, dirty, onShortened }: { resume: TailoredResume; endpoint: string; dirty: boolean; onShortened: (r: Revised) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const over = overflow(resume);
  if (over.side === 0 && over.main === 0) return null;

  async function shorten() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "לא הצלחנו לקצר. נסו שוב.");
      onShortened(data as Revised);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft/60 px-5 py-3 text-amber-ink">
      <p>
        <span className="font-semibold">קורות החיים ארוכים מעמוד אחד. </span>
        {dirty ? "שמרו את השינויים ואז אפשר לקצר." : "נקצר את הניסוח בלי להוריד אף פרט."}
      </p>
      <button type="button" className="btn btn-secondary !min-h-9 !px-4 text-sm" disabled={busy || dirty} onClick={shorten}>
        {busy ? "מקצרים…" : "לקצר לעמוד אחד"}
      </button>
      {error && <p className="w-full text-danger">{error}</p>}
    </div>
  );
}
