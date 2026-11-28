"use client";

import type { VerifiableField } from "@/lib/resume-facts";

/** "ok" = correct; a string = wrong, with the correct value ("" = remove it). */
export type Verdict = "ok" | { fix: string };

/**
 * Step 1 of the review: every detail we read from the resume, grouped by
 * section, each marked correct or wrong. Wrong opens a field for the correct
 * value, and the writer uses that instead of the original.
 */
export function DetailsCheck({
  fields,
  verdicts,
  onChange,
  disabled,
}: {
  fields: VerifiableField[];
  verdicts: Record<string, Verdict>;
  onChange: (next: Record<string, Verdict>) => void;
  disabled?: boolean;
}) {
  const groups: { name: string; items: VerifiableField[] }[] = [];
  for (const f of fields) {
    const g = groups.find((x) => x.name === f.group);
    if (g) g.items.push(f);
    else groups.push({ name: f.group, items: [f] });
  }
  const set = (id: string, v: Verdict) => onChange({ ...verdicts, [id]: v });
  const done = fields.filter((f) => verdicts[f.id]).length;

  return (
    <div className="space-y-5">
      <p className="font-semibold text-forest" aria-live="polite">
        בדקת {done} מתוך {fields.length} פרטים
      </p>
      {groups.map((g, gi) => {
        const open = g.items.filter((f) => !verdicts[f.id]);
        return (
          <section key={gi} className="rounded-2xl border border-line p-5" aria-labelledby={`grp-${gi}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id={`grp-${gi}`} className="font-sans text-lg font-bold">
                <bdi>{g.name}</bdi>
              </h3>
              {open.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary !min-h-9 !px-4 text-sm"
                  disabled={disabled}
                  onClick={() => onChange({ ...verdicts, ...Object.fromEntries(open.map((f) => [f.id, "ok" as const])) })}
                >
                  הכל כאן נכון
                </button>
              )}
            </div>
            <ul className="mt-3 divide-y divide-line">
              {g.items.map((f) => {
                const v = verdicts[f.id];
                const wrong = typeof v === "object";
                const long = f.value.length > 70;
                return (
                  <li key={f.id} className="py-3">
                    <fieldset>
                      <legend className="sr-only">
                        {f.label}: {f.value}
                      </legend>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <span className="block text-sm text-muted">{f.label}</span>
                          <span className={`block break-words ${wrong ? "text-muted line-through" : ""}`} dir="auto">
                            {f.value}
                          </span>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <label className="chip-toggle">
                            <input
                              type="radio"
                              name={`v-${f.id}`}
                              className="sr-only"
                              checked={v === "ok"}
                              disabled={disabled}
                              onChange={() => set(f.id, "ok")}
                            />
                            נכון
                          </label>
                          <label className="chip-toggle chip-toggle-danger">
                            <input
                              type="radio"
                              name={`v-${f.id}`}
                              className="sr-only"
                              checked={wrong}
                              disabled={disabled}
                              onChange={() => set(f.id, { fix: f.value })}
                            />
                            לא נכון
                          </label>
                        </div>
                      </div>
                      {wrong && (
                        <label className="mt-3 block">
                          <span className="mb-1 block text-sm font-semibold">מה נכון?</span>
                          {long ? (
                            <textarea
                              className="input min-h-24"
                              dir="auto"
                              maxLength={1500}
                              disabled={disabled}
                              value={v.fix}
                              onChange={(e) => set(f.id, { fix: e.target.value })}
                            />
                          ) : (
                            <input
                              className="input"
                              dir="auto"
                              maxLength={300}
                              disabled={disabled}
                              value={v.fix}
                              onChange={(e) => set(f.id, { fix: e.target.value })}
                            />
                          )}
                          <span className="hint mt-1 block">כתבו את הפרט הנכון בשפה שלך. אם הוא בכלל לא צריך להופיע, מחקו את הכל והשאירו ריק.</span>
                        </label>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
