"use client";

import { useState } from "react";
import type { SkillSuggestion } from "@/lib/types";

export type SkillPick = {
  skill: string;
  basis: SkillSuggestion["basis"] | "added";
  why: string;
  on: boolean;
  kind?: SkillSuggestion["kind"];
};

/**
 * Step 3 of the review: the candidate's own skills stay; skills we matched to
 * the role are offered for approval (the ones their experience shows are
 * pre-selected, the "only if true" ones are not); and they can add their own.
 */
export function SkillsStep({
  own,
  picks,
  onChange,
  disabled,
}: {
  own: string[];
  picks: SkillPick[];
  onChange: (next: SkillPick[]) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const update = (i: number, patch: Partial<SkillPick>) =>
    onChange(picks.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  // The resume shows at most 6 skills, so at most 6 can be chosen here.
  const chosen = picks.filter((p) => p.on).length;
  const full = chosen >= 6;
  const add = () => {
    const skill = draft.trim();
    if (!skill) return;
    onChange([...picks, { skill, basis: "added", why: "", on: true }]);
    setDraft("");
  };
  const ours = picks
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.basis !== "added");
  const added = picks
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.basis === "added");

  return (
    <div className="space-y-6">
      {own.length > 0 && (
        <section aria-labelledby="own-skills">
          <h3 id="own-skills" className="font-sans text-lg font-bold">
            הכישורים שכבר כתבת
          </h3>
          <p className="hint mt-1">
            כולם נשארים בקורות החיים. אנחנו רק מסדרים אותם לפי מה שחשוב במשרה.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {own.map((s, i) => (
              <li key={i} className="chip bg-mint text-forest">
                <bdi>{s}</bdi>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(
        [
          ["professional", "כישורים שהתאמנו לתפקיד", "our-skills"],
          ["personal", "תכונות אישיות שמגייסים מחפשים בתפקיד", "our-personal"],
        ] as const
      ).map(([kind, title, hid]) => {
        const group = ours.filter(
          ({ p }) => (p.kind ?? "professional") === kind,
        );
        if (!group.length) return null;
        return (
          <section key={kind} aria-labelledby={hid}>
            <h3 id={hid} className="font-sans text-lg font-bold">
              {title}
            </h3>
            <p className="hint mt-1">
              {kind === "professional"
                ? "מה שמסומן מראש עולה מהניסיון שכבר כתבת. מה שלא מסומן מקובל בתפקיד הזה וכדאי לסמן אותו רק אם הוא נכון לגביך. אפשר גם לשנות את הניסוח."
                : "נכניס רק תכונות שסימנת. מה שמסומן מראש עולה ממה שכבר עשית."}
            </p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {group.map(({ p, i }) => (
                <li
                  key={i}
                  className={`rounded-2xl border p-3 ${p.on ? "border-forest bg-mint/40" : "border-line"}`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-forest"
                      aria-label={`להוסיף את ${p.skill}`}
                      checked={p.on}
                      disabled={disabled || (full && !p.on)}
                      onChange={(e) => update(i, { on: e.target.checked })}
                    />
                    <input
                      className="input !min-h-10 !py-1.5"
                      dir="auto"
                      aria-label="ניסוח"
                      maxLength={80}
                      disabled={disabled}
                      value={p.skill}
                      onChange={(e) => update(i, { skill: e.target.value })}
                    />
                  </div>
                  <p className="mt-1.5 ps-8 text-sm text-muted">
                    <span
                      className={`chip me-1 !px-2 !py-0 ${p.basis === "resume" ? "bg-mint text-forest" : "bg-amber-soft text-amber-ink"}`}
                    >
                      {p.basis === "resume"
                        ? "עולה מהניסיון שלך"
                        : "רק אם נכון"}
                    </span>
                    {p.why}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <p className="font-semibold text-forest" aria-live="polite">
        בחרת {chosen} מתוך 6 לכל היותר
      </p>

      <section aria-labelledby="add-skill">
        <h3 id="add-skill" className="font-sans text-lg font-bold">
          להוסיף כישור משלך
        </h3>
        <div className="mt-2 flex gap-2">
          <input
            className="input"
            dir="auto"
            maxLength={80}
            placeholder="למשל: ניהול משמרות, Monday"
            aria-label="כישור להוספה"
            disabled={disabled}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
          <button
            type="button"
            className="btn btn-secondary shrink-0"
            disabled={disabled || !draft.trim()}
            onClick={add}
          >
            הוספה
          </button>
        </div>
        {added.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {added.map(({ p, i }) => (
              <li key={i} className="chip bg-mint text-forest">
                <bdi>{p.skill}</bdi>
                <button
                  type="button"
                  className="ms-1 rounded-full px-1 leading-none hover:bg-white"
                  aria-label={`הסרת ${p.skill}`}
                  disabled={disabled}
                  onClick={() => onChange(picks.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
