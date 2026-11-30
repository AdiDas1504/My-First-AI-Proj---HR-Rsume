"use client";

import type {
  EducationItem,
  ExperienceItem,
  TailoredResume,
} from "@/lib/types";
import { isMilitary } from "@/lib/resume-layout";
import {
  formatLanguage,
  LANGUAGE_LEVELS,
  LEVEL_LABEL,
  parseLanguage,
  type LanguageLevel,
} from "@/lib/resume-facts";

const lines = (v: string) =>
  v
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

function Field({
  label,
  value,
  onChange,
  multiline,
  dir,
  hint,
  list,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  dir?: "rtl" | "ltr" | "auto";
  hint?: string;
  list?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      {multiline ? (
        <textarea
          className="input !min-h-28 text-[0.95rem]"
          dir={dir}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className="input text-[0.95rem]"
          dir={dir}
          list={list}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && <span className="hint mt-1 block">{hint}</span>}
    </label>
  );
}

function move<T>(items: T[], i: number, by: -1 | 1): T[] {
  const j = i + by;
  if (j < 0 || j >= items.length) return items;
  const next = [...items];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** Up / down / remove controls for one entry. */
function EntryTools({
  index,
  count,
  name,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  name: string;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn btn-quiet !min-h-9 !px-3 text-sm"
        disabled={index === 0}
        onClick={() => onMove(-1)}
        aria-label={`הזזת ${name} למעלה`}
      >
        ↑ למעלה
      </button>
      <button
        type="button"
        className="btn btn-quiet !min-h-9 !px-3 text-sm"
        disabled={index === count - 1}
        onClick={() => onMove(1)}
        aria-label={`הזזת ${name} למטה`}
      >
        ↓ למטה
      </button>
      <button
        type="button"
        className="text-sm text-danger underline"
        onClick={onRemove}
      >
        הסרה
      </button>
    </div>
  );
}

/** A list of short items (skills, tools, certifications, links): edit, remove, add, reorder. */
function ListEditor({
  legend,
  items,
  onChange,
  dir,
  addLabel,
  placeholder,
}: {
  legend: string;
  items: string[];
  onChange: (v: string[]) => void;
  dir: "rtl" | "ltr" | "auto";
  addLabel: string;
  placeholder?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 font-semibold">{legend}</legend>
      {items.map((x, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            className="input !min-h-10 !py-1.5 text-[0.95rem]"
            dir={dir}
            aria-label={`${legend} ${i + 1}`}
            value={x}
            onChange={(e) =>
              onChange(items.map((y, j) => (j === i ? e.target.value : y)))
            }
          />
          <button
            type="button"
            className="btn btn-quiet !min-h-10 !px-2.5"
            disabled={i === 0}
            onClick={() => onChange(move(items, i, -1))}
            aria-label={`הזזת ${x || "הפריט"} למעלה`}
          >
            ↑
          </button>
          <button
            type="button"
            className="btn btn-quiet !min-h-10 !px-2.5 text-danger"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            aria-label={`הסרת ${x || "הפריט"}`}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-secondary !min-h-9 text-sm"
        onClick={() => onChange([...items, ""])}
      >
        + {addLabel}
      </button>
      {placeholder && <p className="hint">{placeholder}</p>}
    </fieldset>
  );
}

function LanguagesEditor({
  items,
  onChange,
  lang,
}: {
  items: string[];
  onChange: (v: string[]) => void;
  lang: "he" | "en";
}) {
  const rows = items.map(parseLanguage);
  const write = (next: { name: string; level: LanguageLevel | null }[]) =>
    onChange(next.map((r) => formatLanguage(r.name, r.level, lang)));
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 font-semibold">שפות</legend>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            className="input !min-h-10 !py-1.5 text-[0.95rem]"
            dir="auto"
            aria-label={`שפה ${i + 1}`}
            value={r.name}
            onChange={(e) =>
              write(
                rows.map((x, j) =>
                  j === i ? { ...x, name: e.target.value } : x,
                ),
              )
            }
          />
          <select
            className="input !min-h-10 !w-40 !py-1.5 text-[0.95rem]"
            aria-label={`רמה ב${r.name || `שפה ${i + 1}`}`}
            value={r.level ?? ""}
            onChange={(e) =>
              write(
                rows.map((x, j) =>
                  j === i
                    ? {
                        ...x,
                        level: (e.target.value || null) as LanguageLevel | null,
                      }
                    : x,
                ),
              )
            }
          >
            <option value="">בלי רמה</option>
            {LANGUAGE_LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABEL[lang][l]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-quiet !min-h-10 !px-2.5 text-danger"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            aria-label={`הסרת ${r.name || "השפה"}`}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-secondary !min-h-9 text-sm"
        onClick={() => onChange([...items, ""])}
      >
        + שפה
      </button>
      <p className="hint">
        ארבע רמות בלבד, כמו שמקובל:{" "}
        {LANGUAGE_LEVELS.map((l) => LEVEL_LABEL[lang][l]).join(" · ")}
      </p>
    </fieldset>
  );
}

/** Edits every part of the resume. Nothing is locked. */
export function ResumeEditor({
  value,
  onChange,
}: {
  value: TailoredResume;
  onChange: (r: TailoredResume) => void;
}) {
  const dir = value.language === "he" ? "rtl" : "ltr";
  const set = <K extends keyof TailoredResume>(k: K, v: TailoredResume[K]) =>
    onChange({ ...value, [k]: v });
  const setExp = (i: number, patch: Partial<ExperienceItem>) =>
    set(
      "experience",
      value.experience.map((e, j) => (j === i ? { ...e, ...patch } : e)),
    );
  const setEdu = (i: number, patch: Partial<EducationItem>) =>
    set(
      "education",
      value.education.map((e, j) => (j === i ? { ...e, ...patch } : e)),
    );

  return (
    <div
      className="card space-y-7 p-6"
      aria-label="עריכת קורות החיים"
      role="region"
    >
      <datalist id="scope-options">
        <option value="משרה מלאה" />
        <option value="משרה חלקית" />
        <option value="משרת סטודנט" />
        <option value="פרילנס" />
        <option value="Full-time" />
        <option value="Part-time" />
      </datalist>
      <datalist id="status-options">
        <option value="הושלם" />
        <option value="בלימודים" />
        <option value="לקראת סיום" />
        <option value="Completed" />
        <option value="In progress" />
      </datalist>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold">פרטים אישיים</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="שם מלא"
            dir={dir}
            value={value.fullName}
            onChange={(v) => set("fullName", v)}
          />
          <Field
            label="טלפון"
            dir="ltr"
            value={value.contact.phone}
            onChange={(v) => set("contact", { ...value.contact, phone: v })}
          />
          <Field
            label="אימייל"
            dir="ltr"
            value={value.contact.email}
            onChange={(v) => set("contact", { ...value.contact, email: v })}
          />
          <Field
            label="מיקום"
            dir={dir}
            value={value.contact.location}
            onChange={(v) => set("contact", { ...value.contact, location: v })}
          />
        </div>
        <ListEditor
          legend="קישורים"
          items={value.contact.links}
          dir="ltr"
          addLabel="קישור"
          placeholder="למשל linkedin.com/in/your-name"
          onChange={(v) => set("contact", { ...value.contact, links: v })}
        />
      </fieldset>

      <Field
        label="על עצמי"
        dir={dir}
        multiline
        value={value.summary}
        onChange={(v) => set("summary", v)}
      />

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold">ניסיון</legend>
        {value.experience.map((e, i) => (
          <div key={i} className="space-y-3 rounded-2xl bg-paper-2 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="תפקיד"
                dir={dir}
                value={e.title}
                onChange={(v) => setExp(i, { title: v })}
              />
              <Field
                label="מקום עבודה"
                dir={dir}
                value={e.organization}
                onChange={(v) => setExp(i, { organization: v })}
              />
              <Field
                label="מתאריך"
                dir="auto"
                value={e.start}
                onChange={(v) => setExp(i, { start: v })}
              />
              <Field
                label="עד תאריך"
                dir="auto"
                value={e.end}
                onChange={(v) => setExp(i, { end: v })}
                hint="ריק = עד היום"
              />
              <Field
                label="היקף משרה / שעות"
                dir={dir}
                list="scope-options"
                value={e.scope ?? ""}
                onChange={(v) => setExp(i, { scope: v })}
              />
              <Field
                label="מיקום"
                dir={dir}
                value={e.location}
                onChange={(v) => setExp(i, { location: v })}
              />
              <Field
                label="תיאור קצר של החברה"
                dir={dir}
                value={e.companyNote ?? ""}
                onChange={(v) => setExp(i, { companyNote: v })}
                hint="למשל: חברת פינטק גלובלית"
              />
            </div>
            <fieldset>
              <legend className="mb-1 text-sm font-semibold">
                נתונים מרכזיים (עד 3, מוצגים כמלבנים מתחת לתפקיד)
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {[0, 1, 2].map((k) => {
                  const h = e.highlights?.[k] ?? { value: "", label: "" };
                  const write = (patch: Partial<typeof h>) => {
                    const list = [0, 1, 2].map(
                      (n) => e.highlights?.[n] ?? { value: "", label: "" },
                    );
                    list[k] = { ...h, ...patch };
                    setExp(i, {
                      highlights: list.filter(
                        (x) => x.value.trim() || x.label.trim(),
                      ),
                    });
                  };
                  return (
                    <div key={k} className="flex gap-1.5">
                      <input
                        className="input !min-h-10 !w-20 !py-1.5 text-[0.95rem]"
                        dir="ltr"
                        aria-label={`נתון ${k + 1}: מספר`}
                        placeholder="250+"
                        value={h.value}
                        onChange={(ev) => write({ value: ev.target.value })}
                      />
                      <input
                        className="input !min-h-10 !py-1.5 text-[0.95rem]"
                        dir={dir}
                        aria-label={`נתון ${k + 1}: כיתוב`}
                        placeholder="קליטות"
                        value={h.label}
                        onChange={(ev) => write({ label: ev.target.value })}
                      />
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <Field
              label="שורות (שורה לכל נקודה)"
              dir={dir}
              multiline
              value={e.bullets.join("\n")}
              onChange={(v) => setExp(i, { bullets: lines(v) })}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-forest"
                  checked={isMilitary(e)}
                  onChange={(ev) => setExp(i, { military: ev.target.checked })}
                />
                שירות צבאי / לאומי (מוצג במדור נפרד)
              </label>
              <EntryTools
                index={i}
                count={value.experience.length}
                name={e.title || "התפקיד"}
                onMove={(by) =>
                  set("experience", move(value.experience, i, by))
                }
                onRemove={() =>
                  set(
                    "experience",
                    value.experience.filter((_, j) => j !== i),
                  )
                }
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-secondary !min-h-10"
          onClick={() =>
            set("experience", [
              ...value.experience,
              {
                title: "",
                organization: "",
                location: "",
                start: "",
                end: "",
                scope: "",
                bullets: [],
              },
            ])
          }
        >
          + תפקיד
        </button>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold">השכלה</legend>
        {value.education.map((e, i) => (
          <div key={i} className="space-y-3 rounded-2xl bg-paper-2 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="תואר / קורס"
                dir={dir}
                value={e.degree}
                onChange={(v) => setEdu(i, { degree: v })}
              />
              <Field
                label="מוסד"
                dir={dir}
                value={e.institution}
                onChange={(v) => setEdu(i, { institution: v })}
              />
              <Field
                label="מתאריך"
                dir="auto"
                value={e.start}
                onChange={(v) => setEdu(i, { start: v })}
              />
              <Field
                label="עד תאריך / שנת סיום"
                dir="auto"
                value={e.end}
                onChange={(v) => setEdu(i, { end: v })}
              />
              <Field
                label="סטטוס"
                dir={dir}
                list="status-options"
                value={e.status ?? ""}
                onChange={(v) => setEdu(i, { status: v })}
              />
              <Field
                label="פרטים"
                dir={dir}
                value={e.details}
                onChange={(v) => setEdu(i, { details: v })}
              />
              <Field
                label="הצטיינות"
                dir={dir}
                value={e.honors ?? ""}
                onChange={(v) => setEdu(i, { honors: v })}
                hint="רק מה שהתקבל בפועל"
              />
            </div>
            <div className="flex justify-end">
              <EntryTools
                index={i}
                count={value.education.length}
                name={e.degree || "הלימודים"}
                onMove={(by) => set("education", move(value.education, i, by))}
                onRemove={() =>
                  set(
                    "education",
                    value.education.filter((_, j) => j !== i),
                  )
                }
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-secondary !min-h-10"
          onClick={() =>
            set("education", [
              ...value.education,
              {
                degree: "",
                institution: "",
                start: "",
                end: "",
                details: "",
                status: "",
              },
            ])
          }
        >
          + השכלה
        </button>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <ListEditor
          legend="כישורים מקצועיים וכלים"
          items={value.skills}
          dir="auto"
          addLabel="כישור"
          placeholder="כלים באנגלית (Excel, SAP) מוצגים במדור כלים."
          onChange={(v) => set("skills", v)}
        />
        <ListEditor
          legend="כישורים אישיים"
          items={value.personalSkills ?? []}
          dir="auto"
          addLabel="תכונה"
          placeholder="עד 5 תכונות שמתאימות לתפקיד"
          onChange={(v) => set("personalSkills", v)}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <LanguagesEditor
          items={value.languages}
          lang={value.language}
          onChange={(v) => set("languages", v)}
        />
        <ListEditor
          legend="הסמכות"
          items={value.certifications}
          dir="auto"
          addLabel="הסמכה"
          onChange={(v) => set("certifications", v)}
        />
      </div>
      <Field
        label="עוד עליי (משפט אחד)"
        dir={dir}
        value={value.unique ?? ""}
        onChange={(v) => set("unique", v)}
        hint="פרט שזוכרים, למשל תחביב ברמה תחרותית"
      />
    </div>
  );
}
