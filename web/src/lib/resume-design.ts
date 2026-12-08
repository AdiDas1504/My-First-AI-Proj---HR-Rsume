import type { FontId, ResumeDesign, ResumeTemplate, TailoredResume, ThemeId } from "./types";

/**
 * Color themes and fonts of the designed resume. Every theme keeps strong
 * contrast (WCAG AA for body text) on screen and in print, and every font has
 * full Hebrew and Latin support, so any pair works for both languages.
 */
export type Theme = {
  name: string;
  /** Sidebar background, text, headings, muted text and list markers. */
  side: string;
  sideText: string;
  sideHead: string;
  sideMuted: string;
  sideMarker: string;
  /** Main column headings and list markers. */
  mainHead: string;
  marker: string;
  /** Line under the profile heading; empty for none. */
  rule: string;
};

export const THEMES: Record<ThemeId, Theme> = {
  classic: {
    name: "כחול קלאסי",
    side: "#3e5c80",
    sideText: "#ffffff",
    sideHead: "#ffffff",
    sideMuted: "rgba(255,255,255,0.82)",
    sideMarker: "rgba(255,255,255,0.7)",
    mainHead: "#3e5c80",
    marker: "#3e5c80",
    rule: "",
  },
  modern: {
    name: "ירוק וזהב",
    side: "#1f4d3a",
    sideText: "#ffffff",
    sideHead: "#fbe7c6",
    sideMuted: "rgba(255,255,255,0.82)",
    sideMarker: "#e9a23b",
    mainHead: "#1f4d3a",
    marker: "#c07f1c",
    rule: "#e9a23b",
  },
  burgundy: {
    name: "בורדו",
    side: "#6b2737",
    sideText: "#ffffff",
    sideHead: "#f6dfe3",
    sideMuted: "rgba(255,255,255,0.82)",
    sideMarker: "#f0b9c4",
    mainHead: "#6b2737",
    marker: "#6b2737",
    rule: "#6b2737",
  },
  charcoal: {
    name: "פחם",
    side: "#2b2f33",
    sideText: "#ffffff",
    sideHead: "#ffffff",
    sideMuted: "rgba(255,255,255,0.78)",
    sideMarker: "#9fb3c8",
    mainHead: "#2b2f33",
    marker: "#5b7690",
    rule: "",
  },
  teal: {
    name: "טורקיז",
    side: "#0f5e66",
    sideText: "#ffffff",
    sideHead: "#d6f1f2",
    sideMuted: "rgba(255,255,255,0.82)",
    sideMarker: "#8fd4d8",
    mainHead: "#0f5e66",
    marker: "#0f5e66",
    rule: "#0f5e66",
  },
  minimal: {
    name: "בהיר",
    side: "#f2efeb",
    sideText: "#1c1f1d",
    sideHead: "#111111",
    sideMuted: "#555555",
    sideMarker: "#111111",
    mainHead: "#111111",
    marker: "#111111",
    rule: "#111111",
  },
};

export const THEME_ORDER: ThemeId[] = ["classic", "modern", "burgundy", "charcoal", "teal", "minimal"];

export const FONTS: Record<FontId, { name: string; family: string; note: string }> = {
  heebo: { name: "Heebo", family: '"Heebo Variable", Arial, Helvetica, sans-serif', note: "נקי ומודרני" },
  rubik: { name: "Rubik", family: '"Rubik Variable", Arial, Helvetica, sans-serif', note: "רך ועגול" },
  assistant: { name: "Assistant", family: '"Assistant Variable", Arial, Helvetica, sans-serif', note: "צר וקל לקריאה" },
  frank: { name: "Frank Ruhl Libre", family: '"Frank Ruhl Libre Variable", "Times New Roman", serif', note: "קלאסי עם סריפים" },
};

export const FONT_ORDER: FontId[] = ["heebo", "rubik", "assistant", "frank"];

export const DEFAULT_DESIGN: ResumeDesign = { theme: "classic", font: "heebo" };

/** The resume's design; older resumes fall back to their saved template (builder) or the default. */
export function designOf(resume: Pick<TailoredResume, "design">, template?: ResumeTemplate): ResumeDesign {
  const d = resume.design;
  return {
    theme: d?.theme && d.theme in THEMES ? d.theme : (template ?? DEFAULT_DESIGN.theme),
    font: d?.font && d.font in FONTS ? d.font : DEFAULT_DESIGN.font,
    ...(d?.skillsLayout ? { skillsLayout: d.skillsLayout } : {}),
    ...(d?.figures !== undefined ? { figures: d.figures } : {}),
  };
}

/** Approximate advance width of a character, in em, for the resume fonts (the widest of the four). */
function charEm(ch: string): number {
  if (/[.,:;'|!ilj1I\s]/.test(ch)) return 0.3;
  if (/[ftr()\-\/]/.test(ch)) return 0.4;
  if (/[mwMW@]/.test(ch)) return 0.9;
  if (/[A-Z]/.test(ch)) return 0.68;
  if (/[\u0590-\u05FF]/.test(ch)) return 0.6;
  return 0.58;
}

/** Width of a line of text, in em. */
export function textEm(text: string): number {
  return [...text].reduce((sum, ch) => sum + charEm(ch), 0);
}

/**
 * Font size for one contact line in the sidebar, so it stays on one line:
 * shrinks with the text's width down to a readable minimum. Lines too long
 * even at the minimum (rare) may wrap.
 */
export function contactFit(text: string): { fontSize: string; nowrap: boolean } {
  const MAX_PT = 9.5;
  const MIN_PT = 6.5;
  // 10% spare room for font differences; 100cqi is the sidebar's text width (about 175pt on A4).
  const em = Math.max(1, textEm(text) * 1.1);
  const nowrap = em * MIN_PT <= 175;
  return { fontSize: nowrap ? `clamp(${MIN_PT}pt, calc(100cqi / ${em.toFixed(2)}), ${MAX_PT}pt)` : `${MIN_PT + 0.5}pt`, nowrap };
}
