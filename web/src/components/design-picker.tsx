"use client";

import { FONT_ORDER, FONTS, THEME_ORDER, THEMES } from "@/lib/resume-design";
import type { ResumeDesign } from "@/lib/types";

/** A tiny drawing of the two-column layout in one theme's colors. */
function Swatch({ id }: { id: (typeof THEME_ORDER)[number] }) {
  const t = THEMES[id];
  const line = "h-1.5 rounded-full bg-[#d9d4cf]";
  return (
    <div aria-hidden="true" className="grid h-24 grid-cols-[36%_1fr] overflow-hidden rounded-lg bg-white shadow-soft">
      <div className="space-y-1.5 p-2" style={{ background: t.side }}>
        <div className="h-2 w-4/5 rounded-full" style={{ background: t.sideHead }} />
        <div className="h-1 w-3/5 rounded-full opacity-70" style={{ background: t.sideText }} />
        <div className="h-1 w-2/3 rounded-full opacity-70" style={{ background: t.sideText }} />
        <div className="mt-2 h-1.5 w-1/2 rounded-full" style={{ background: t.sideMarker }} />
        <div className="h-1 w-3/4 rounded-full opacity-70" style={{ background: t.sideText }} />
      </div>
      <div className="space-y-1.5 p-2">
        <div className="h-2 w-1/2 rounded-full bg-[#1c1f1d]" />
        <div className={`${line} w-full`} />
        <div className="mt-2 h-1.5 w-1/3 rounded-full" style={{ background: t.mainHead }} />
        <div className={`${line} w-5/6`} />
        <div className={`${line} w-2/3`} />
      </div>
    </div>
  );
}

/**
 * Color theme and font for the designed resume. The big preview next to it
 * updates right away; every pair works in Hebrew and in English.
 */
export function DesignPicker({ value, onChange, disabled }: { value: ResumeDesign; onChange: (d: ResumeDesign) => void; disabled?: boolean }) {
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-3 font-semibold">צבעים</legend>
        <div className="grid grid-cols-3 gap-2.5">
          {THEME_ORDER.map((id) => (
            <label
              key={id}
              className="cursor-pointer rounded-2xl border-2 border-line bg-paper-2 p-2 transition has-[:checked]:border-forest has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-amber-ink"
            >
              <input
                type="radio"
                name="resume-theme"
                value={id}
                checked={value.theme === id}
                disabled={disabled}
                onChange={() => onChange({ ...value, theme: id })}
                className="sr-only"
              />
              <Swatch id={id} />
              <span className="mt-1.5 block text-center text-sm font-semibold">{THEMES[id].name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-semibold">גופן</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {FONT_ORDER.map((id) => (
            <label
              key={id}
              className="cursor-pointer rounded-2xl border-2 border-line bg-paper-2 px-3 py-2.5 transition has-[:checked]:border-forest has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-amber-ink"
            >
              <input
                type="radio"
                name="resume-font"
                value={id}
                checked={value.font === id}
                disabled={disabled}
                onChange={() => onChange({ ...value, font: id })}
                className="sr-only"
              />
              <span className="block text-xl leading-tight" style={{ fontFamily: FONTS[id].family }} aria-hidden="true">
                אבג <span dir="ltr">Abc</span>
              </span>
              <span className="mt-1 block text-sm font-semibold">
                {FONTS[id].name} <span className="font-normal text-muted">· {FONTS[id].note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="hint">העיצוב חל על התצוגה ועל ה-PDF. קובץ ה-Word נשמר בעמודה אחת עם אותם מדורים, כדי שמערכות סינון יקראו אותו בקלות.</p>
    </div>
  );
}
