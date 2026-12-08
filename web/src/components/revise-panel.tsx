"use client";

import { useState } from "react";
import type { HonestyFlag, TailoredResume } from "@/lib/types";
import { ProgressNote } from "./progress-note";

export type Revised = { resume: TailoredResume; honestyFlags: HonestyFlag[]; changeLog: string[]; scoreAfter?: number | null; keywordsAfter?: number | null };

/** Common requests, to start from: a clear request is applied in one round. */
const STARTERS = [
  { label: "להוסיף הישג", text: "להוסיף בתפקיד ___ את ההישג: ___" },
  { label: "לעדכן פרט", text: "לעדכן: ___ (במקום ___)" },
  { label: "להחליף כישור", text: "להחליף את הכישור ___ ב-___" },
  { label: "להדגיש נושא", text: "להדגיש יותר את הניסיון שלי ב-___" },
  { label: "להוריד שורה", text: "להוריד את השורה על ___" },
  { label: "עיצוב", text: "בעיצוב: ___ (למשל כישורים בשורה אחת, בלי המלבנים, צבע ירוק)" },
];

/**
 * Rounds of fixes after the first version: the candidate writes in their own
 * words what is wrong or missing, the engine rewrites and they can repeat.
 */
export function RevisePanel({ endpoint, dirty, onRevised }: { endpoint: string; dirty: boolean; onRevised: (r: Revised) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rounds, setRounds] = useState(0);
  // When the request was unclear, the engine asks one question; the answer goes with the request.
  const [asked, setAsked] = useState<{ request: string; question: string } | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: asked ? `${asked.request}\nתשובה לשאלה "${asked.question}": ${text}` : text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "לא הצלחנו לעדכן. נסו שוב.");
      if (data.question) {
        setAsked({ request: asked ? asked.request : text, question: data.question });
        setText("");
        return;
      }
      setAsked(null);
      onRevised(data as Revised);
      setText("");
      setRounds((n) => n + 1);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-5 md:p-6" aria-labelledby="revise-title">
      <h2 id="revise-title" className="text-xl">
        משהו לא מדויק או חסר?
      </h2>
      <p className="mt-1 text-muted">
        כתבו מה לתקן או להוסיף בעברית או באנגלית ואנחנו נעדכן את קורות החיים בשפה שלהם. למשל: &quot;אני כבר לא סטודנטית, סיימתי את התואר ב-2024&quot; או
        &quot;תוסיפו שהייתי אחראית על קליטת עובדים חדשים&quot;. אפשר לעשות כמה סבבים.
      </p>
      {busy ? (
        <div className="mt-4">
          <ProgressNote steps={["קוראים את הבקשה שלך…", "מעדכנים את קורות החיים…", "מריצים בדיקת יושר…"]} />
        </div>
      ) : (
        <>
          {asked ? (
            <p className="mt-4 rounded-xl bg-amber-soft/70 px-4 py-3 text-amber-ink" role="status">
              <span className="font-semibold">שאלה קצרה כדי לעשות את זה נכון: </span>
              {asked.question}
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2" aria-label="בקשות נפוצות">
              {STARTERS.map((x) => (
                <button key={x.label} type="button" className="chip-toggle" onClick={() => setText(x.text)}>
                  {x.label}
                </button>
              ))}
            </div>
          )}
          <label htmlFor="revise-text" className="sr-only">
            {asked ? "התשובה שלך" : "מה לתקן או להוסיף"}
          </label>
          <textarea
            id="revise-text"
            className="input mt-4 !min-h-24"
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={asked ? "התשובה שלך" : "מה לתקן או להוסיף? כמה שיותר מדויק, ככה פחות סבבים"}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" disabled={dirty || text.trim().length < 3} onClick={submit}>
              {asked ? "לשלוח תשובה" : rounds > 0 ? "לעוד סבב תיקונים" : "לעדכן את קורות החיים"}
            </button>
            {dirty && <span className="text-sm text-amber-ink">שמרו קודם את השינויים הידניים</span>}
            {rounds > 0 && !dirty && <span className="text-sm text-forest">עודכן. מה שינינו מופיע ברשימת השינויים.</span>}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
