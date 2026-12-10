"use client";

import type { VerifiableField } from "@/lib/resume-facts";
import type { DetailNote } from "@/lib/types";

/** "ok" = keep as is; { fix } = wrong, with the correct value ("" = remove it); "remove" = take it out (on our recommendation). */
export type Verdict = "ok" | "remove" | { fix: string };

/** What the review sends: corrected values, and "" for what the candidate chose to remove. */
export function verdictsToFixes(
  fields: VerifiableField[],
  verdicts: Record<string, Verdict>,
): Record<string, string> {
  const out: Record<string, string> = {};
  const removedGroups = new Set<string>();
  for (const f of fields) {
    const v = verdicts[f.id];
    if (v === "remove") {
      if (/^(exp|edu)-\d+$/.test(f.groupId)) removedGroups.add(f.groupId);
      else out[f.id] = "";
    } else if (typeof v === "object") out[f.id] = v.fix;
  }
  for (const g of removedGroups) {
    for (const k of Object.keys(out)) if (k.startsWith(`${g}-`)) delete out[k];
    out[g] = "";
  }
  return out;
}

/**
 * Step 1 of the review: every detail we read from the resume, grouped by
 * section, each marked correct or wrong. Wrong opens a field for the correct
 * value, and the writer uses that instead of the original.
 */
export function DetailsCheck({
  fields,
  verdicts,
  onChange,
  notes = [],
  disabled,
}: {
  fields: VerifiableField[];
  verdicts: Record<string, Verdict>;
  onChange: (next: Record<string, Verdict>) => void;
  notes?: DetailNote[];
  disabled?: boolean;
}) {
  const groups: { name: string; groupId: string; items: VerifiableField[] }[] =
    [];
  for (const f of fields) {
    const g = groups.find((x) => x.name === f.group);
    if (g) g.items.push(f);
    else groups.push({ name: f.group, groupId: f.groupId, items: [f] });
  }
  const note = (id: string, kind: DetailNote["kind"]) =>
    notes.find((n) => n.id === id && n.kind === kind);
  const set = (id: string, v: Verdict) => onChange({ ...verdicts, [id]: v });
  const done = fields.filter((f) => verdicts[f.id]).length;

  return (
    <div className="space-y-5">
      <p className="font-semibold text-forest" aria-live="polite">
        בדקת {done} מתוך {fields.length} פרטים
      </p>
      {groups.map((g, gi) => {
        const open = g.items.filter((f) => !verdicts[f.id]);
        const entry = /^(exp|edu)-\d+$/.test(g.groupId);
        const removeEntry = entry ? note(g.groupId, "remove") : undefined;
        const outdatedEntry = entry ? note(g.groupId, "outdated") : undefined;
        const entryRemoved =
          entry && g.items.every((f) => verdicts[f.id] === "remove");
        return (
          <section
            key={gi}
            className={`rounded-2xl border p-5 ${entryRemoved ? "border-dashed border-line opacity-70" : "border-line"}`}
            aria-labelledby={`grp-${gi}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3
                id={`grp-${gi}`}
                className={`font-sans text-lg font-bold ${entryRemoved ? "line-through" : ""}`}
              >
                <bdi>{g.name}</bdi>
              </h3>
              {open.length > 0 && !entryRemoved && (
                <button
                  type="button"
                  className="btn btn-secondary !min-h-9 !px-4 text-sm"
                  disabled={disabled}
                  onClick={() =>
                    onChange({
                      ...verdicts,
                      ...Object.fromEntries(
                        open.map((f) => [f.id, "ok" as const]),
                      ),
                    })
                  }
                >
                  הכל כאן נכון
                </button>
              )}
            </div>
            {removeEntry && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-soft/70 px-4 py-3 text-amber-ink">
                <p>
                  <span className="font-semibold">מומלץ להוריד: </span>
                  {removeEntry.reason}
                </p>
                {entryRemoved ? (
                  <button
                    type="button"
                    className="btn btn-secondary !min-h-9 !px-4 text-sm"
                    disabled={disabled}
                    onClick={() =>
                      onChange(
                        Object.fromEntries(
                          Object.entries(verdicts).filter(
                            ([id]) => !g.items.some((f) => f.id === id),
                          ),
                        ),
                      )
                    }
                  >
                    להשאיר בכל זאת
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary !min-h-9 !px-4 text-sm"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...verdicts,
                        ...Object.fromEntries(
                          g.items.map((f) => [f.id, "remove" as const]),
                        ),
                      })
                    }
                  >
                    להוריד
                  </button>
                )}
              </div>
            )}
            {outdatedEntry && !entryRemoved && (
              <p className="mt-3 rounded-xl bg-amber-soft/70 px-4 py-3 text-amber-ink">
                <span className="font-semibold">אולי זה כבר השתנה: </span>
                {outdatedEntry.reason}
              </p>
            )}
            {!entryRemoved && (
              <ul className="mt-3 divide-y divide-line">
                {g.items.map((f) => {
                  const v = verdicts[f.id];
                  const wrong = typeof v === "object";
                  const long = f.value.length > 70;
                  const removeItem = entry ? undefined : note(f.id, "remove");
                  const outdated = note(f.id, "outdated");
                  return (
                    <li key={f.id} className="py-3">
                      <fieldset>
                        <legend className="sr-only">
                          {f.label}: {f.value}
                        </legend>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <span className="block text-sm text-muted">
                              {f.label}
                            </span>
                            <span
                              className={`block break-words ${wrong || v === "remove" ? "text-muted line-through" : ""}`}
                              dir="auto"
                            >
                              {f.value}
                            </span>
                            {removeItem && (
                              <span className="mt-1 block text-sm text-amber-ink">
                                <span className="font-semibold">
                                  מומלץ להוריד:{" "}
                                </span>
                                {removeItem.reason}
                              </span>
                            )}
                            {outdated && (
                              <span className="mt-1 block text-sm text-amber-ink">
                                <span className="font-semibold">
                                  אולי זה כבר השתנה:{" "}
                                </span>
                                {outdated.reason}
                              </span>
                            )}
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
                              {removeItem ? "להשאיר" : "נכון"}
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
                              {removeItem ? "לשנות" : "לא נכון"}
                            </label>
                            {removeItem && (
                              <label className="chip-toggle chip-toggle-danger">
                                <input
                                  type="radio"
                                  name={`v-${f.id}`}
                                  className="sr-only"
                                  checked={v === "remove"}
                                  disabled={disabled}
                                  onChange={() => set(f.id, "remove")}
                                />
                                להוריד
                              </label>
                            )}
                          </div>
                        </div>
                        {wrong && (
                          <label className="mt-3 block">
                            <span className="mb-1 block text-sm font-semibold">
                              מה נכון?
                            </span>
                            {long ? (
                              <textarea
                                className="input min-h-24"
                                dir="auto"
                                maxLength={1500}
                                disabled={disabled}
                                value={v.fix}
                                onChange={(e) =>
                                  set(f.id, { fix: e.target.value })
                                }
                              />
                            ) : (
                              <input
                                className="input"
                                dir="auto"
                                maxLength={300}
                                disabled={disabled}
                                value={v.fix}
                                onChange={(e) =>
                                  set(f.id, { fix: e.target.value })
                                }
                              />
                            )}
                            <span className="hint mt-1 block">
                              אפשר לכתוב בעברית או באנגלית, אנחנו נתרגם ונערוך. אם הפרט בכלל לא צריך
                              להופיע, מחקו את הכל והשאירו ריק.
                            </span>
                          </label>
                        )}
                      </fieldset>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
