"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { AddSuggestion, Analysis, TailorQuestion } from "@/lib/types";
import { coverage } from "@/lib/scoring";
import { verifiableFields } from "@/lib/resume-facts";
import { ScoreRing } from "./score-ring";
import { FitChips, RequirementsTable, RoleInsights } from "./fit-details";
import { ProgressNote } from "./progress-note";
import { DetailsCheck, verdictsToFixes, type Verdict } from "./details-check";
import { SkillsStep, type SkillPick } from "./skills-step";

const KIND_LABEL: Record<AddSuggestion["kind"], string> = {
  experience: "ניסיון",
  achievement: "הישג",
  tool: "כלי",
  certification: "הסמכה או קורס",
  other: "עוד",
};

type Step = "details" | "questions" | "skills";

/**
 * Between analysis and writing, in steps: the candidate checks every detail we
 * read, answers a few questions (with ideas of what else is worth adding),
 * approves the skills, and then we write. Everything they tell us is used only
 * as stated.
 */
export function TailorReview({
  sessionId,
  analysis,
  questions,
  remaining,
}: {
  sessionId: string;
  analysis: Analysis;
  questions: TailorQuestion[];
  remaining: number;
}) {
  const router = useRouter();
  const fields = useMemo(
    () => (analysis.profile ? verifiableFields(analysis.profile) : []),
    [analysis.profile],
  );
  const steps: Step[] = [
    ...(fields.length ? (["details"] as const) : []),
    "questions",
    "skills",
  ];
  const [step, setStep] = useState<Step>(steps[0]);
  const stepTop = useRef<HTMLHeadingElement>(null);
  // Entries we recommend removing by default (e.g. high school next to a degree) start as "remove".
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>(() => {
    const pre = new Set((analysis.detailNotes ?? []).filter((n) => n.kind === "remove" && n.preselect).map((n) => n.id));
    return Object.fromEntries(fields.filter((f) => pre.has(f.groupId) || pre.has(f.id)).map((f) => [f.id, "remove" as const]));
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [extras, setExtras] = useState<Record<string, string>>({});
  // Quick ATS checks: "yes" with an optional detail, or "no".
  const [kw, setKw] = useState<Record<string, { yes: boolean; detail: string }>>({});
  const [openExtra, setOpenExtra] = useState<Record<string, boolean>>({});
  const [picks, setPicks] = useState<SkillPick[]>(() =>
    (analysis.skillSuggestions ?? []).map((x) => ({
      ...x,
      on: x.basis === "resume",
    })),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const covered = coverage(analysis.requirements);
  const answeredCount =
    questions.filter((q) => !skipped[q.id] && answers[q.id]?.trim()).length +
    Object.keys(extras).filter((k) => openExtra[k] && extras[k]?.trim()).length;
  const checked = fields.filter((f) => verdicts[f.id]).length;
  const detailsDone = checked === fields.length;

  // The candidate's own skills after their corrections.
  const ownSkills = fields
    .filter((f) => f.id.startsWith("skill-"))
    .map((f) => {
      const v = verdicts[f.id];
      return v === "remove"
        ? ""
        : typeof v === "object"
          ? v.fix.trim()
          : f.value;
    })
    .filter(Boolean);

  const index = steps.indexOf(step);
  function go(to: Step) {
    setStep(to);
    requestAnimationFrame(() => {
      stepTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      stepTop.current?.focus({ preventScroll: true });
    });
  }

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const fixes = verdictsToFixes(fields, verdicts);
      const body = {
        answers: Object.fromEntries(
          questions
            .filter((q) => !skipped[q.id])
            .map((q) => [q.id, answers[q.id] ?? ""]),
        ),
        extras: Object.fromEntries(
          Object.entries(extras).filter(([k, v]) => openExtra[k] && v.trim()),
        ),
        fixes,
        keywords: (analysis.keywordChecks ?? [])
          .filter((k) => kw[k.id]?.yes)
          .map((k) => ({ id: k.id, detail: kw[k.id].detail.trim() })),
        skills: picks
          .filter((p) => p.on && p.skill.trim())
          .map((p) => p.skill.trim()),
      };
      const res = await fetch(`/api/tailor/${sessionId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "משהו השתבש. נסו שוב.");
      router.push(`/app/doc/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <section className="card p-6 md:p-7" aria-labelledby="fit-title">
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <ScoreRing score={analysis.score} />
          <div>
            <h2 id="fit-title" className="text-2xl">
              {analysis.jobTitle}
              {analysis.company ? ` · ${analysis.company}` : ""}
            </h2>
            <FitChips analysis={analysis} />
            <p className="mt-3 max-w-2xl text-lg">{analysis.summary}</p>
            {covered.covered > 0 && (
              <p className="mt-3 text-forest">
                כבר יש לך ניסיון ב-
                <strong>
                  {covered.covered} מתוך {covered.total}
                </strong>{" "}
                הדרישות של המשרה, לפחות חלקית. נבליט אותן בקורות החיים.
              </p>
            )}
          </div>
        </div>
        {analysis.strengths.length > 0 && (
          <>
            <h3 className="mt-6 font-sans text-lg font-bold">
              מה כבר עובד לטובתך
            </h3>
            <ul className="mt-2 list-disc space-y-1 ps-5">
              {analysis.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </>
        )}
        <details className="mt-6">
          <summary className="link cursor-pointer font-semibold">
            איך חושב הציון? כל הדרישות והשורות שעליהן הוא נשען
          </summary>
          <div className="mt-4">
            <RequirementsTable analysis={analysis} />
          </div>
        </details>
      </section>

      <details className="card p-6 md:p-7">
        <summary className="cursor-pointer font-display text-xl font-bold">
          מה בדקנו על התפקיד
          {analysis.webResearch ? " (כולל חיפוש עדכני ברשת)" : ""}
        </summary>
        <div className="mt-4">
          <RoleInsights insights={analysis.insights ?? []} plain />
        </div>
      </details>

      <nav aria-label="שלבי ההכנה">
        <ol className="grid gap-2 sm:grid-cols-3">
          {steps.map((st, n) => {
            const name =
              st === "details"
                ? "בדיקת הפרטים"
                : st === "questions"
                  ? "שאלות ורעיונות"
                  : "כישורים";
            const current = st === step;
            const reachable =
              n <= index || steps[0] !== "details" || detailsDone;
            return (
              <li key={st}>
                <button
                  type="button"
                  className={`w-full rounded-2xl border-2 px-4 py-3 text-start font-semibold transition ${
                    current
                      ? "border-forest bg-mint text-forest"
                      : "border-line bg-card"
                  }`}
                  aria-current={current ? "step" : undefined}
                  disabled={busy || !reachable}
                  onClick={() => go(st)}
                >
                  <span className="text-sm text-muted">שלב {n + 1}</span>
                  <span className="block">{name}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {step === "details" && (
        <section className="card p-6 md:p-7" aria-labelledby="step-title">
          <h2
            id="step-title"
            ref={stepTop}
            tabIndex={-1}
            className="text-2xl outline-none"
          >
            קודם נוודא שהבנו נכון
          </h2>
          <p className="mt-1 max-w-2xl text-muted">
            אלה הפרטים שקראנו מקורות החיים. סמנו על כל אחד נכון או לא נכון. אם
            משהו השתנה, למשל סיימת את התואר או שכבר יש לך תפקיד קבוע, סמנו לא
            נכון וכתבו מה נכון. אנחנו נכתוב לפי זה. סימנו גם מה מומלץ להוריד ומה
            אולי כבר השתנה. ההחלטה תמיד שלך ושום דבר לא יורד בלי שבחרת בזה.
          </p>
          <div className="mt-6">
            <DetailsCheck
              fields={fields}
              verdicts={verdicts}
              onChange={setVerdicts}
              notes={analysis.detailNotes ?? []}
              disabled={busy}
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            {!detailsDone && (
              <p className="hint">
                נשארו {fields.length - checked} פרטים לבדיקה
              </p>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={!detailsDone}
              onClick={() => go("questions")}
            >
              הפרטים נכונים, להמשך
            </button>
          </div>
        </section>
      )}

      {step === "questions" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <section className="card p-6 md:p-7" aria-labelledby="step-title">
            <h2
              id="step-title"
              ref={stepTop}
              tabIndex={-1}
              className="text-2xl outline-none"
            >
              כמה שאלות לפני שכותבים
            </h2>
            <p className="mt-1 max-w-2xl text-muted">
              אלה דברים שחשובים בתפקיד הזה ולא ברור מקורות החיים אם יש לך אותם.
              מספיק לענות בכמה מילים, בעברית או באנגלית, רק על מה שנכון. את הניסוח המקצועי
              וההתאמה למשרה אנחנו עושים. אפשר לדלג על כל שאלה.
            </p>
            {(analysis.keywordChecks ?? []).length > 0 && (
              <fieldset className="mt-6 rounded-2xl border border-line p-5">
                <legend className="px-1 font-semibold">בדיקה מהירה: מילים שמערכות סינון מחפשות במשרה הזו</legend>
                <p className="hint">סמנו כן רק אם זה נכון. אם כן, אפשר להוסיף כמה מילים ואנחנו נשלב את זה בקורות החיים.</p>
                <ul className="mt-3 divide-y divide-line">
                  {(analysis.keywordChecks ?? []).map((k) => {
                    const v = kw[k.id];
                    return (
                      <li key={k.id} className="py-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="min-w-0 flex-1">{k.question}</p>
                          <div className="flex shrink-0 gap-2" role="radiogroup" aria-label={k.question}>
                            <label className="chip-toggle">
                              <input
                                type="radio"
                                className="sr-only"
                                name={`kw-${k.id}`}
                                checked={v?.yes === true}
                                disabled={busy}
                                onChange={() => setKw((m) => ({ ...m, [k.id]: { yes: true, detail: m[k.id]?.detail ?? "" } }))}
                              />
                              כן
                            </label>
                            <label className="chip-toggle">
                              <input
                                type="radio"
                                className="sr-only"
                                name={`kw-${k.id}`}
                                checked={v?.yes === false}
                                disabled={busy}
                                onChange={() => setKw((m) => ({ ...m, [k.id]: { yes: false, detail: "" } }))}
                              />
                              לא
                            </label>
                          </div>
                        </div>
                        {v?.yes && (
                          <input
                            className="input mt-2"
                            maxLength={300}
                            disabled={busy}
                            aria-label={`פרטים: ${k.question}`}
                            placeholder="במה, איפה ובאיזה היקף? בעברית או באנגלית (לא חובה)"
                            value={v.detail}
                            onChange={(e) => setKw((m) => ({ ...m, [k.id]: { yes: true, detail: e.target.value } }))}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            )}
            {questions.length === 0 ? (
              <p className="mt-4">
                אין לנו שאלות הפעם, קורות החיים מכסים את מה שחשוב.
              </p>
            ) : (
              <ol className="mt-6 space-y-6">
                {questions.map((q, n) => (
                  <li key={q.id} className="rounded-2xl border border-line p-5">
                    <label
                      htmlFor={`a-${q.id}`}
                      className="block font-semibold"
                    >
                      <span className="text-muted">{n + 1}. </span>
                      {q.question}
                    </label>
                    {q.why && (
                      <p id={`why-${q.id}`} className="mt-1 text-sm text-muted">
                        {q.why}
                      </p>
                    )}
                    <textarea
                      id={`a-${q.id}`}
                      aria-describedby={q.why ? `why-${q.id}` : undefined}
                      className="input mt-3 min-h-20"
                      maxLength={1500}
                      disabled={busy || skipped[q.id]}
                      value={answers[q.id] ?? ""}
                      onChange={(e) =>
                        setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                      }
                      placeholder="בכמה מילים, למשל: כן, ניהלתי 2 עובדות"
                    />
                    <label className="mt-2 inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-forest"
                        checked={Boolean(skipped[q.id])}
                        disabled={busy}
                        onChange={(e) =>
                          setSkipped((s) => ({
                            ...s,
                            [q.id]: e.target.checked,
                          }))
                        }
                      />
                      אין לי ניסיון כזה / לא רלוונטי
                    </label>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {(analysis.suggestions ?? []).length > 0 && (
            <aside className="card h-fit p-5" aria-labelledby="more-title">
              <h2 id="more-title" className="text-xl">
                מה עוד כדאי להוסיף
              </h2>
              <p className="hint mt-1">
                דברים שמעסיקים בתפקיד הזה מחפשים. יש לך אחד מהם? ספרו בכמה מילים
                ונשלב. אם לא, פשוט דלגו.
              </p>
              <ul className="mt-4 space-y-3">
                {(analysis.suggestions ?? []).map((x) => (
                  <li key={x.id} className="rounded-2xl bg-paper-2 p-4">
                    <span className="chip bg-amber-soft text-amber-ink">
                      {KIND_LABEL[x.kind]}
                    </span>
                    <p className="mt-2 font-semibold">{x.text}</p>
                    {x.why && (
                      <p className="mt-1 text-sm text-muted">{x.why}</p>
                    )}
                    {openExtra[x.id] ? (
                      <label className="mt-3 block">
                        <span className="sr-only">ספרו על {x.text}</span>
                        <textarea
                          className="input !min-h-20 text-[0.95rem]"
                          maxLength={1500}
                          disabled={busy}
                          value={extras[x.id] ?? ""}
                          placeholder="בכמה מילים, רק מה שנכון"
                          onChange={(e) =>
                            setExtras((m) => ({ ...m, [x.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="mt-1 text-sm text-muted underline"
                          onClick={() =>
                            setOpenExtra((m) => ({ ...m, [x.id]: false }))
                          }
                        >
                          ביטול
                        </button>
                      </label>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary mt-3 !min-h-9 !px-4 text-sm"
                        disabled={busy}
                        onClick={() =>
                          setOpenExtra((m) => ({ ...m, [x.id]: true }))
                        }
                      >
                        יש לי את זה
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </aside>
          )}

          <div className="flex flex-wrap justify-between gap-3 lg:col-span-2">
            {index > 0 ? (
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => go(steps[index - 1])}
              >
                → חזרה
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => go("skills")}
            >
              להמשך לכישורים
            </button>
          </div>
        </div>
      )}

      {step === "skills" && (
        <section className="card p-6 md:p-7" aria-labelledby="step-title">
          <h2
            id="step-title"
            ref={stepTop}
            tabIndex={-1}
            className="text-2xl outline-none"
          >
            הכישורים בקורות החיים
          </h2>
          <p className="mt-1 max-w-2xl text-muted">
            סמנו את הכישורים שהכי מתאימים לך ולמשרה. בקורות החיים יופיעו 4 עד 6
            ונכתוב לך בדיוק אילו נבחרו.
          </p>
          <div className="mt-6">
            <SkillsStep
              own={ownSkills}
              picks={picks}
              onChange={setPicks}
              disabled={busy}
            />
          </div>
          <div className="mt-6">
            <button
              type="button"
              className="btn btn-quiet"
              disabled={busy}
              onClick={() => go(steps[index - 1])}
            >
              → חזרה
            </button>
          </div>
        </section>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft px-4 py-3 text-danger"
        >
          {error}
        </p>
      )}
      {busy ? (
        <ProgressNote
          steps={[
            "משלבים את התיקונים והתשובות שלך…",
            "מסדרים לפי מה שחשוב בתפקיד…",
            "מנסחים בשפה של המקצוע…",
            "מריצים בדיקת יושר…",
            "עוד כמה שניות…",
          ]}
        />
      ) : step !== "skills" ? null : (
        <div className="card p-6">
          <button
            type="button"
            className="btn btn-primary w-full text-lg"
            onClick={generate}
          >
            {answeredCount === 0
              ? "לכתיבת קורות החיים המותאמים"
              : answeredCount === 1
                ? "לכתיבת קורות החיים עם התשובה שלך"
                : `לכתיבת קורות החיים עם ${answeredCount} התשובות שלך`}
          </button>
          <p className="mt-2 text-center text-sm text-muted">
            משתמש בהתאמה אחת מתוך {remaining} שנשארו לך בתקופה הזו.
          </p>
        </div>
      )}
    </div>
  );
}
