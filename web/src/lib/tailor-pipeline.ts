import "server-only";
import {
  answersToSource,
  resolveLanguage,
  runLanguageGuard,
  runRescore,
  runTailor,
  runTranslateItems,
  runTranslateProfile,
  runWeaveKeywords,
  type CandidateAnswer,
} from "./ai";
import { applyPatch } from "./resume-patch";
import { resumeToText } from "./builder";
import type { JobInput } from "./extract";
import { checkHonesty, dropUnsourcedFigures, dropUnsupportedSkills, hebrewRatio, newNumbers } from "./honesty";
import { keywordMatch } from "./keywords";
import { fitOnePage } from "./one-page";
import { polishResume } from "./polish";
import {
  applyCorrections,
  correctionsToSource,
  keepEverything,
  knownDetailIds,
  normalizeLanguages,
  parseLanguage,
  sameItem,
  verifiableFields,
} from "./resume-facts";
import type { AddOnlyIfTrue, Analysis, Correction, HonestyFlag, TailoredResume } from "./types";

export type WriteInput = {
  resumeText: string;
  job: JobInput;
  language: "auto" | "he" | "en";
  analysis: Analysis;
  /** Answers to the questions and to "what else is worth adding". */
  answers: CandidateAnswer[];
  /** Details the candidate marked as wrong: field id -> the correct value ("" = remove). */
  fixes: Record<string, string>;
  /** Skills the candidate approved or added. */
  skills: string[];
  /** Personal qualities the candidate approved. */
  personal?: string[];
  /** Keywords the candidate confirmed on the quick checks. */
  confirmedKeywords?: string[];
};

export type WriteOutput = {
  resume: TailoredResume;
  changeLog: string[];
  addOnlyIfTrue: AddOnlyIfTrue[];
  honestyFlags: HonestyFlag[];
  /** Everything the candidate gave us, for later honesty checks. */
  source: string;
  scoreAfter: number | null;
  /** Share of the posting's keywords in the written resume. */
  keywordsAfter: number | null;
  fixes: Record<string, string>;
  approvedSkills: string[];
  /** The confirmed details in the resume's language (for tests). */
  details: TailoredResume | null;
};

/**
 * Writes the tailored resume, from the candidate's confirmed details to the
 * final check. Shared by the site and the quality evaluation, so both run the
 * same steps:
 * 1. apply the candidate's corrections to the details they confirmed;
 * 2. adapt the details to the resume's language (a bilingual writer, not word for word);
 * 3. write; 4. drop skills with no basis; 5. put back anything the candidate wrote;
 * 6. make sure one language only and no machine-looking marks; 7. score the new resume.
 */
/** One entry per skill: "Phone interviews" and "Phone Interviews" are the same skill. */
export function dedupeSkills(skills: string[]): string[] {
  const out: string[] = [];
  for (const x of skills) if (x.trim() && !out.some((y) => sameItem(y, x))) out.push(x);
  return out;
}

/** A language ("English, advanced") belongs in the languages section, not in the skills. */
export function withoutLanguages(skills: string[], languages: string[]): string[] {
  const names = languages.map((l) => parseLanguage(l).name.toLowerCase()).filter((n) => n.length > 2);
  return skills.filter((x) => !names.some((n) => x.toLowerCase().startsWith(n)));
}

export async function writeTailoredResume(input: WriteInput): Promise<WriteOutput> {
  const a = input.analysis;
  const answers = input.answers;
  // Corrections only for details we actually showed; ids from the client are not trusted beyond that.
  const fields = new Map((a.profile ? verifiableFields(a.profile) : []).map((f) => [f.id, f]));
  const known = a.profile ? knownDetailIds(a.profile) : new Set<string>();
  const fixes = Object.fromEntries(
    Object.entries(input.fixes).filter(([fid, v]) => known.has(fid) && (!fields.has(fid) || v.trim() !== fields.get(fid)!.value)),
  );
  const corrections: Correction[] = Object.entries(fixes).map(([fid, v]) => {
    const f = fields.get(fid);
    if (f) return { fieldId: fid, label: `${f.group} · ${f.label}`, original: f.value, value: v.trim() };
    // A whole role or study removed.
    const parts = fields.size ? [...fields.values()].filter((x) => x.groupId === fid) : [];
    return { fieldId: fid, label: parts[0]?.group ?? fid, original: parts.map((x) => x.value).join(" · "), value: "" };
  });
  const fixed = a.profile ? applyCorrections(a.profile, fixes) : null;
  const approvedSkills: string[] = [];
  for (const raw of input.skills) {
    const skill = raw.trim();
    if (skill && !approvedSkills.some((x) => sameItem(x, skill))) approvedSkills.push(skill);
  }

  // One language from start to finish: the confirmed details are adapted to the
  // resume's language first, so the writer and the "never delete" check agree.
  const lang = resolveLanguage(input.language, input.job, a);
  const details = fixed ? await runTranslateProfile(fixed.profile, lang) : null;
  // Skills the candidate approved or typed in the other language are adapted too, so they are not added twice.
  const wrongScript = (x: string) => (lang === "en" ? /[\u0590-\u05FF]/.test(x) : !/[\u0590-\u05FF]/.test(x) && /\s/.test(x));
  const toAdapt = approvedSkills.filter(wrongScript);
  const adaptedSkills = toAdapt.length ? await runTranslateItems(toAdapt, lang).catch(() => null) : null;
  const skillsInLang = approvedSkills.map((x) => (adaptedSkills && toAdapt.includes(x) ? adaptedSkills[toAdapt.indexOf(x)] : x));
  const personalRaw = [...new Set((input.personal ?? []).map((x) => x.trim()).filter(Boolean))].slice(0, 8);
  const personalToAdapt = personalRaw.filter(wrongScript);
  const adaptedPersonal = personalToAdapt.length ? await runTranslateItems(personalToAdapt, lang).catch(() => null) : null;
  const personalInLang = personalRaw.map((x) => (adaptedPersonal && personalToAdapt.includes(x) ? adaptedPersonal[personalToAdapt.indexOf(x)] : x));
  // ATS: the posting's keywords that the candidate really has, from the resume or confirmed by them.
  // (Literal matching: only when the resume is written in the posting's language.)
  const keywordsLang = hebrewRatio((a.keywords ?? []).join(" ")) > 0.3 ? "he" : "en";
  const atsKeywords =
    keywordsLang === lang
      ? [...new Set([...keywordMatch(a.keywords ?? [], input.resumeText).found, ...(a.keywordsSupported ?? []), ...(input.confirmedKeywords ?? [])])]
      : [];
  const out = await runTailor(input.resumeText, input.job, lang, {
    analysis: a,
    answers,
    profile: details,
    corrections,
    approvedSkills: skillsInLang,
    approvedPersonal: personalInLang,
    atsKeywords,
  });
  // The honesty check accepts facts from the resume AND from what the candidate told us
  // (answers, corrections, approved skills and the details they confirmed).
  const base = [
    input.resumeText,
    answersToSource(answers),
    correctionsToSource(corrections),
    approvedSkills.length ? `כישורים שהמועמד אישר: ${[...new Set([...approvedSkills, ...skillsInLang])].join(", ")}` : "",
    personalRaw.length ? `תכונות שהמועמד אישר: ${[...new Set([...personalRaw, ...personalInLang])].join(", ")}` : "",
    fixed ? `פרטים שהמועמד אישר:\n${resumeToText(fixed.profile)}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  // The adapted details count as the candidate's too, unless the adaptation brought in a new number.
  const adapted = details && details !== fixed?.profile ? resumeToText(details) : "";
  const source = adapted && newNumbers(adapted, base).length === 0 ? `${base}\n\n${adapted}` : base;
  const checked = dropUnsupportedSkills(out.resume, source);
  const dropped = checked.dropped;
  let resume = checked.resume;
  const changeLog = [...out.changeLog];
  if (details) {
    // Iron rule: nothing the candidate wrote is deleted.
    const kept = keepEverything(resume, details, { removed: fixed!.removed, extraSkills: skillsInLang, extraPersonal: personalInLang });
    resume = kept.resume;
    if (kept.restored.length) changeLog.push(`החזרנו פריטים שכתבת ושלא נכנסו בטיוטה: ${kept.restored.join(", ")}`);
  }
  resume = polishResume(await runLanguageGuard({ ...resume, language: lang }), [...skillsInLang, ...personalInLang]);
  resume = {
    ...resume,
    skills: withoutLanguages(dedupeSkills(resume.skills), resume.languages).slice(0, 6),
    languages: normalizeLanguages(resume.languages, resume.language),
  };
  if (details) {
    // Tell the candidate which skills made the short list, and which of them are new.
    const own = [...details.skills, ...(details.personalSkills ?? []), ...fixed!.profile.skills, ...approvedSkills, ...skillsInLang, ...personalRaw, ...personalInLang];
    const added = resume.skills.filter((x) => !own.some((o) => sameItem(o, x)));
    changeLog.push(`בחרנו ${resume.skills.length} כישורים שהכי מתאימים למשרה: ${resume.skills.join(", ")}. רשימה קצרה וממוקדת חזקה יותר. אפשר להחליף בעריכה.`);
    if (added.length) changeLog.push(`מתוכם חדשים שעולים מהניסיון שלך: ${added.join(", ")}.`);
  }
  // One page, always: shorten words (never facts) if it spills over.
  // Keywords the candidate has that the text left out are woven in with a few targeted edits.
  const left = atsKeywords.filter((k) => !keywordMatch([k], resumeToText(resume)).found.length);
  if (left.length) {
    const ops = await runWeaveKeywords(resume, left, source).catch((err) => {
      console.error("Keyword pass failed", (err as Error).message);
      return [];
    });
    if (ops.length) resume = polishResume(applyPatch(resume, ops).resume, [...skillsInLang, ...personalInLang]);
  }
  resume = dropUnsourcedFigures(resume, source);
  const fit = await fitOnePage(resume, details ?? resume);
  resume = fit.resume;
  if (fit.shortened) changeLog.push("קיצרנו את הניסוח כדי שקורות החיים ייכנסו בעמוד אחד, בלי להוריד אף פרט.");
  const scoreAfter = await runRescore(resume, a).catch((err) => {
    console.error("Re-score failed", (err as Error).message);
    return null;
  });
  const addOnlyIfTrue = [
    ...out.addOnlyIfTrue,
    ...dropped.map((skill) => ({ requirement: skill, suggestion: "הוצאנו את זה מרשימת הכישורים כי לא מצאנו לזה בסיס בקורות החיים או בתשובות. אם זה נכון, אפשר להחזיר בעריכה." })),
  ];

  const keywordsAfter = a.keywords?.length ? keywordMatch(a.keywords, resumeToText(resume)).percent : null;
  return {
    resume,
    keywordsAfter,
    changeLog,
    addOnlyIfTrue,
    honestyFlags: checkHonesty(resume, source),
    source,
    scoreAfter,
    fixes,
    approvedSkills,
    details,
  };
}
