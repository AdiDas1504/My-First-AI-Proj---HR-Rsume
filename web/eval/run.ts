/**
 * Quality evaluation against the real Claude API.
 *
 *   ANTHROPIC_API_KEY=... npm run eval            (from web/)
 *   EVAL_REPS=2  EVAL_PARTS=scan,analyze,tailor,v2   (optional)
 *
 * Measures what users complained about:
 *  1. Do scores really differ between strong, partial and poor fits? Are they stable?
 *  2. Does the analysis research what the role needs beyond the ad, ask about it,
 *     and use the answers in the resume without inventing anything?
 * Writes a Markdown report to eval/results/latest.md (fictional data only).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { answersToSource, runAnalyze, runExtractProfile, runRevise, runScan, runTailor, type AnalyzeOutput, type CandidateAnswer } from "../src/lib/ai";
import { applyCorrections, keepEverything, sameItem, verifiableFields } from "../src/lib/resume-facts";
import { writeTailoredResume } from "../src/lib/tailor-pipeline";
import { runPlanRevision } from "../src/lib/ai";
import { estimateColumns } from "../src/lib/resume-length";
import type { Analysis, TailoredResume } from "../src/lib/types";
import { checkHonesty, dropUnsupportedSkills } from "../src/lib/honesty";
import { extractJob, type JobInput } from "../src/lib/extract";
import { EXPECTED, HR_CASE, JOBS, LONG_RESUME, PHARMA_CASE, RESUMES, V2_CASE, type JobId, type ResumeId } from "./fixtures";
import { fitOnePage } from "../src/lib/one-page";
import { polishResume } from "../src/lib/polish";

const REPS = Math.max(1, Number(process.env.EVAL_REPS ?? 2));
const PARTS = new Set((process.env.EVAL_PARTS ?? "scan,analyze,tailor,v2,onepage,pharma").split(","));
const job = (id: JobId): JobInput => ({ kind: "text", text: JOBS[id] });
const resumeIds = Object.keys(RESUMES) as ResumeId[];
const jobIds = Object.keys(JOBS) as JobId[];

async function retry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i >= 3) throw new Error(`${label}: ${(err as Error).message}`);
      await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
    }
  }
}

async function pool<T>(tasks: (() => Promise<T>)[], size: number): Promise<T[]> {
  const out: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < tasks.length) {
        const i = next++;
        out[i] = await tasks[i]();
      }
    }),
  );
  return out;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const sd = (xs: number[]) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
const inBand = (s: number, [lo, hi]: [number, number]) => s >= lo && s <= hi;
const best = (j: JobId) => resumeIds.reduce((a, b) => (EXPECTED[j][a][0] >= EXPECTED[j][b][0] ? a : b));

// Keep the AI layer's error logs (status and API message) for the failure report.
const errorLog: string[] = [];
const origError = console.error;
console.error = (...args: unknown[]) => {
  errorLog.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ").slice(0, 600));
  origError(...args);
};

async function main() {
  process.env.AI_USAGE_LOG = "0"; // evaluation calls are not site usage
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Set ANTHROPIC_API_KEY to run the evaluation against Claude.");
  const lines: string[] = [`# JobFit quality evaluation`, ``, `Date: ${new Date().toISOString()} · scan reps: ${REPS}`, ``];
  const checks: { name: string; ok: boolean; detail: string }[] = [];
  const check = (name: string, ok: boolean, detail = "") => checks.push({ name, ok, detail });

  /* ---------- 1. free scan: the full matrix, repeated ---------- */
  const scan: Record<string, number[]> = {};
  if (PARTS.has("scan")) {
    const tasks = jobIds.flatMap((j) =>
      resumeIds.flatMap((r) =>
        Array.from({ length: REPS }, () => async () => {
          const res = await retry(() => runScan(RESUMES[r], job(j)), `scan ${r}/${j}`);
          (scan[`${j}|${r}`] ??= []).push(res.score);
        }),
      ),
    );
    await pool(tasks, 4);

    lines.push(`## 1. Free scan (Haiku): score matrix`, ``, `| job \\ resume | ${resumeIds.join(" | ")} |`, `|---|${resumeIds.map(() => "---").join("|")}|`);
    for (const j of jobIds) {
      lines.push(
        `| ${j} | ${resumeIds
          .map((r) => {
            const s = scan[`${j}|${r}`];
            const ok = s.every((x) => inBand(x, EXPECTED[j][r]));
            return `${s.join(" / ")} ${ok ? "" : `⚠️ (${EXPECTED[j][r].join("-")})`}`;
          })
          .join(" | ")} |`,
      );
    }
    const diag = jobIds.flatMap((j) => scan[`${j}|${best(j)}`]);
    const off = jobIds.flatMap((j) => resumeIds.filter((r) => EXPECTED[j][r][1] <= 40).flatMap((r) => scan[`${j}|${r}`]));
    const drift = Math.max(...Object.values(scan).map((s) => Math.max(...s) - Math.min(...s)));
    const all = Object.values(scan).flat();
    const bands = Object.entries(scan).filter(([k, s]) => {
      const [j, r] = k.split("|") as [JobId, ResumeId];
      return s.every((x) => inBand(x, EXPECTED[j][r]));
    }).length;
    lines.push(
      ``,
      `- Best-fit average: **${mean(diag).toFixed(0)}** · poor-fit average: **${mean(off).toFixed(0)}** · separation: **${(mean(diag) - mean(off)).toFixed(0)}**`,
      `- Spread (standard deviation of all scores): **${sd(all).toFixed(0)}**`,
      `- Largest change between repeated runs of the same pair: **${drift}** points`,
      `- Pairs inside their expected band: **${bands}/${Object.keys(scan).length}**`,
      ``,
    );
    check("scan: separation between best and poor fits ≥ 45", mean(diag) - mean(off) >= 45, `${(mean(diag) - mean(off)).toFixed(0)}`);
    check("scan: repeated runs differ by ≤ 12 points", drift <= 12, `${drift}`);
    check("scan: ≥ 80% of pairs inside expected band", bands / Object.keys(scan).length >= 0.8, `${bands}/${Object.keys(scan).length}`);
    for (const j of jobIds) {
      const top = resumeIds.reduce((a, b) => (mean(scan[`${j}|${a}`]) >= mean(scan[`${j}|${b}`]) ? a : b));
      check(`scan: best candidate ranks first for ${j}`, top === best(j) || (j === "hrManagerJob" && top === "hrManagerPlain"), top);
    }
  }

  /* ---------- 2. full analysis (Sonnet) on key pairs ---------- */
  const analyses: Record<string, AnalyzeOutput> = {};
  if (PARTS.has("analyze") || PARTS.has("tailor")) {
    const pairs: [JobId, ResumeId][] = [
      ["hrManagerJob", "hrManager"],
      ["hrManagerJob", "hrManagerPlain"],
      ["hrManagerJob", "hrGeneralist"],
      ["hrManagerJob", "projectManager"],
      ["accountantJob", "accountant"],
      ["accountantJob", "hrManager"],
      ["projectManagerJob", "projectManager"],
      ["projectManagerJob", "accountant"],
      ["frontendJob", "juniorDev"],
      ["frontendJob", "projectManager"],
    ];
    const todo = PARTS.has("analyze") ? pairs : pairs.filter(([j, r]) => j === HR_CASE.job && r === HR_CASE.resume);
    await pool(
      todo.map(([j, r]) => async () => {
        analyses[`${j}|${r}`] = await retry(() => runAnalyze(RESUMES[r], job(j)), `analyze ${r}/${j}`);
      }),
      3,
    );
    if (PARTS.has("analyze")) {
      lines.push(`## 2. Full analysis (Sonnet)`, ``, `| pair | expected | score | alignment | seniority | requirements (met/partial/missing) | unverified quotes |`, `|---|---|---|---|---|---|---|`);
      let inside = 0;
      for (const [j, r] of todo) {
        const a = analyses[`${j}|${r}`].analysis;
        const c = (s: string) => a.requirements.filter((x) => x.status === s).length;
        const ok = inBand(a.score, EXPECTED[j][r]);
        inside += ok ? 1 : 0;
        lines.push(
          `| ${j} / ${r} | ${EXPECTED[j][r].join("-")} | ${a.score}${ok ? "" : " ⚠️"} | ${a.roleAlignment} | ${a.seniority} | ${c("met")}/${c("partial")}/${c("missing")} | ${a.requirements.filter((x) => x.verified === false).length} |`,
        );
      }
      lines.push(``);
      check("analysis: ≥ 80% of pairs inside expected band", inside / todo.length >= 0.8, `${inside}/${todo.length}`);
    }
  }

  /* ---------- 3. the HR case: research, questions, answers, writing ---------- */
  if (PARTS.has("tailor")) {
    const key = `${HR_CASE.job}|${HR_CASE.resume}`;
    const { analysis, questions } = analyses[key];
    const insights = analysis.insights ?? [];
    const research = insights.map((i) => `${i.topic} ${i.why}`).join("\n") + "\n" + questions.map((q) => q.question).join("\n");
    const found = HR_CASE.expectedTopics.filter((re) => re.test(research));
    lines.push(
      `## 3. HR case: research and questions`,
      ``,
      `Resume: a real HR manager whose resume lists tasks only. Ad: does not mention business partnering or metrics.`,
      ``,
      `**What the engine found the role needs:**`,
      ...insights.map((i) => `- ${i.topic} (${i.source === "role" ? "beyond the ad" : "in the ad"}, ${i.resumeStatus})`),
      ``,
      `**Questions it asked:**`,
      ...questions.map((q) => `- ${q.question}`),
      ``,
    );
    check("HR case: role research covers key expectations beyond the ad", found.length >= HR_CASE.minTopics, `${found.length}/${HR_CASE.expectedTopics.length} topics`);
    check("HR case: at least 3 expectations marked as beyond the ad", insights.filter((i) => i.source === "role").length >= 3, `${insights.filter((i) => i.source === "role").length}`);
    check("HR case: 3-7 questions", questions.length >= 3 && questions.length <= 7, `${questions.length}`);

    // Give each simulated answer to the question that asks about it.
    const topicOf = [/הנהל|עסק|אסטרטג|שותפ|יעד/, /מד(ד|ו)|נתונ|ROI|KPI|תחלופ|תוצא|השפע/, /ניהל|צוות|כפו?יפ|כפופ|עובדים תחת|מדווחים אליך|עובדים ש/];
    const used = new Set<string>();
    const answers: CandidateAnswer[] = [];
    HR_CASE.answers.forEach((answer, n) => {
      const q = questions.find((x) => !used.has(x.id) && topicOf[n].test(x.question));
      if (q) {
        used.add(q.id);
        answers.push({ topic: q.topic, question: q.question, answer });
        return;
      }
      // The same topic may come as an idea in "what else is worth adding"; the candidate answers it there.
      const sug = (analysis.suggestions ?? []).find((x) => !used.has(x.id) && topicOf[n].test(`${x.text} ${x.why}`));
      if (sug) {
        used.add(sug.id);
        answers.push({ topic: sug.text, question: `האם יש לך: ${sug.text}?`, answer });
      }
    });
    check(
      "HR case: asked (or suggested) business partnering, metrics and team management",
      answers.length === HR_CASE.answers.length,
      `${answers.length}/${HR_CASE.answers.length} matched`,
    );

    const lang = "auto" as const;
    const withAnswers = await retry(() => runTailor(RESUMES[HR_CASE.resume], job(HR_CASE.job), lang, { analysis, answers }), "tailor with answers");
    const noAnswers = await retry(() => runTailor(RESUMES[HR_CASE.resume], job(HR_CASE.job), lang, { analysis, answers: [] }), "tailor without answers");
    const text = (x: typeof withAnswers) => JSON.stringify(x.resume);
    // Same post-processing as the site: unsupported skills move to "add only if true".
    const srcWith = [RESUMES[HR_CASE.resume], answersToSource(answers)].join("\n\n");
    const cleanWith = dropUnsupportedSkills(withAnswers.resume, srcWith);
    const cleanWithout = dropUnsupportedSkills(noAnswers.resume, RESUMES[HR_CASE.resume]);
    const flagsWith = checkHonesty(cleanWith.resume, srcWith);
    const flagsWithout = checkHonesty(cleanWithout.resume, RESUMES[HR_CASE.resume]);
    const usedTerms = HR_CASE.expectedInResume.filter((re) => re.test(text(withAnswers)));
    lines.push(
      `## 4. HR case: writing`,
      ``,
      `**With the answers** (summary): ${withAnswers.resume.summary}`,
      ``,
      `Most recent role:`,
      ...(withAnswers.resume.experience[0]?.bullets ?? []).map((b) => `- ${b}`),
      ``,
      `Honesty flags: ${flagsWith.length ? flagsWith.map((f) => `${f.value} (${f.reason})`).join("; ") : "none"}`,
      `Skills moved to "add only if true": ${cleanWith.dropped.join(", ") || "none"}`,
      ``,
      `**Without answers** (summary): ${noAnswers.resume.summary}`,
      ``,
      `Honesty flags: ${flagsWithout.length ? flagsWithout.map((f) => `${f.value} (${f.reason})`).join("; ") : "none"}`,
      ``,
    );
    check("HR case: answers show up in the resume", usedTerms.length === HR_CASE.expectedInResume.length, `${usedTerms.length}/${HR_CASE.expectedInResume.length}`);
    // The engine writes; answers are notes. No run of 6+ words may be copied from an answer.
    const words = (t: string) => t.replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter(Boolean);
    const resumeWords = ` ${words(text(withAnswers)).join(" ")} `;
    const pasted = answers.flatMap((a) => {
      const w = words(a.answer);
      return w.slice(0, Math.max(0, w.length - 5)).map((_, i) => w.slice(i, i + 6).join(" ")).filter((run) => resumeWords.includes(` ${run} `));
    });
    check("HR case: answers are rewritten professionally, not pasted", pasted.length === 0, pasted.length ? `copied: "${pasted[0]}"` : "");
    check("HR case: no invented facts with answers", flagsWith.length === 0, `${flagsWith.length} flags`);
    check("HR case: no invented facts without answers", flagsWithout.length === 0, `${flagsWithout.length} flags`);
    check("HR case: without answers, no metrics it was never given", !/30 (ימים|יום)|45/.test(text(noAnswers)), "");
  }

  /* ---------- a pharma product manager posting for a consumer-goods product manager ---------- */
  if (PARTS.has("pharma")) {
    const pjob: JobInput = { kind: "text", text: PHARMA_CASE.job };
    const { analysis } = await retry(() => runAnalyze(PHARMA_CASE.resume, pjob, "en"), "pharma analyze");
    const checks = analysis.keywordChecks ?? [];
    check("pharma: quick keyword checks for the gaps (3+)", checks.length >= 3, checks.map((k) => `${k.keyword}: ${k.question}`).join(" · "));
    check("pharma: asks about pharma/medical, marketing or sales", checks.some((k) => /פארמה|רפוא|שיווק|מכירות|pharma|medical|marketing|sales/i.test(`${k.keyword} ${k.question}`)), "");
    // The candidate accepts the notes, approves what the resume shows and answers one check "yes".
    const fixes: Record<string, string> = {};
    for (const n of analysis.detailNotes ?? []) if (n.kind === "remove" && n.preselect) fixes[n.id] = "";
    const skills = (analysis.skillSuggestions ?? []).filter((x) => x.basis === "resume" && x.kind !== "personal").map((x) => x.skill);
    const marketing = checks.find((k) => /שיווק|marketing/i.test(`${k.keyword} ${k.question}`));
    const w = await retry(
      () =>
        writeTailoredResume({
          resumeText: PHARMA_CASE.resume,
          job: pjob,
          language: "en",
          analysis,
          answers: marketing ? [{ topic: marketing.keyword, question: marketing.question, answer: "כן. הכנתי חומרי שיווק דיגיטליים ומודפסים להשקות של המוצרים" }] : [],
          fixes,
          skills,
          confirmedKeywords: marketing ? [marketing.keyword] : [],
        }),
      "pharma write",
    );
    const r = w.resume;
    check("pharma: current role first", /^(|present|current|now|היום|כיום|הווה)$/i.test((r.experience.filter((e) => !e.military)[0]?.end ?? "x").trim()), r.experience.map((e) => `${e.title} (${e.start}-${e.end || "now"})`).join(" · "));
    check("pharma: a title line that fits the posting", /product/i.test(r.headline) && !/pharma/i.test(r.headline), r.headline);
    check("pharma: the life sciences degree is in the profile", /B\.?Sc|life science|laborator/i.test(r.summary), r.summary);
    check("pharma: ATS keywords rose clearly", (w.keywordsAfter ?? 0) >= 50 && (w.keywordsAfter ?? 0) > (analysis.keywordsBefore ?? 0), `${analysis.keywordsBefore}% -> ${w.keywordsAfter}%`);
    check("pharma: no pharma experience claimed", !/pharma(ceutical)? (experience|industry|product manager)/i.test(JSON.stringify(r.experience)), "");
    check("pharma: no marketing plans claimed (only materials were confirmed)", !/marketing plans?|marketing strateg/i.test(JSON.stringify(r)), "");
    guidelineChecks("pharma", r, r, analysis, w.keywordsAfter);
    check("pharma: no invented facts", w.honestyFlags.length === 0, w.honestyFlags.map((f) => `${f.field}: ${f.value}`).join(", "));
    // Revision requests are understood before anything is rewritten.
    const design = await runPlanRevision(r, "תעשה שכל כישור יופיע בשורה נפרדת", { jobTitle: analysis.jobTitle });
    check("revise: a layout request becomes a design change", design.kind === "design" && design.design.skillsLayout === "list", `${design.kind} ${JSON.stringify(design.design)}`);
    const add = await runPlanRevision(r, "תוסיף בתפקיד של הטקסטיל שהובלתי השקה של 5 מוצרים חדשים בשנה", { jobTitle: analysis.jobTitle });
    check("revise: a small addition becomes a targeted edit", add.kind === "patch" && add.ops.length > 0 && add.ops.length <= 3, `${add.kind} ${JSON.stringify(add.ops).slice(0, 200)}`);
    const vague = await runPlanRevision(r, "תשפר", { jobTitle: analysis.jobTitle });
    check("revise: an unclear request gets a question", vague.kind === "clarify" && vague.question.length > 5, `${vague.kind}: ${vague.question}`);
    lines.push(
      `## Pharma case`,
      ``,
      `**Title line:** ${r.headline}`,
      ``,
      `**Profile:** ${r.summary}`,
      ``,
      ...r.experience.flatMap((e) => [`**${e.title} | ${e.organization}** (${e.start} - ${e.end || "Present"})`, ...e.bullets.map((b) => `- ${b}`), ``]),
      `**Skills:** ${r.skills.join(", ")}`,
      ``,
      `**Keywords:** ${(analysis.keywords ?? []).join(", ")} · ${analysis.keywordsBefore}% -> ${w.keywordsAfter}%`,
      ``,
    );
  }

  /* ---------- one page: a resume that was too long ---------- */
  if (PARTS.has("onepage")) {
    const before = estimateColumns(LONG_RESUME);
    const start = polishResume(LONG_RESUME);
    const fit = await retry(() => fitOnePage(start, start, { dropSchool: true }), "one page");
    const after = estimateColumns(fit.resume);
    check("one page: the long resume now fits", after.side <= 285 && after.main <= 285, `before: sidebar ${before.side} · main ${before.main} -> after: sidebar ${after.side} · main ${after.main} (mm, page 297)`);
    check("one page: every role kept", fit.resume.experience.length === LONG_RESUME.experience.length, `${fit.resume.experience.length}/${LONG_RESUME.experience.length}`);
    const nums = (t: string) => new Set((t.match(/\d[\d,]*\+?/g) ?? []).map((n) => n.replace(/[,+]/g, "")).filter((n) => !/^(19|20)\d\d$/.test(n)));
    const lost = [...nums(JSON.stringify(LONG_RESUME.experience))].filter((n) => !nums(JSON.stringify(fit.resume)).has(n));
    check("one page: no number lost", lost.length === 0, lost.join(", "));
    check("one page: 6 skills at most, no high school", fit.resume.skills.length <= 6 && !/High School|Matriculation/i.test(JSON.stringify(fit.resume.education)), `${fit.resume.skills.length} skills · ${fit.resume.education.map((e) => e.degree).join(" | ")}`);
    lines.push(`## One page`, ``, `**Main role after shortening:**`, ...fit.resume.experience[0].bullets.map((b) => `- ${b}`), ``, `**Skills:** ${fit.resume.skills.join(", ")}`, ``);
  }

  /* ---------- job links: can we read a LinkedIn posting from a server? ---------- */
  if (PARTS.has("links")) {
    const urls = (process.env.EVAL_LINKS ?? "https://www.linkedin.com/jobs/view/4484677701/").split(",");
    for (const url of urls) {
      const res = await extractJob({ url }).then(
        (j) => ({ ok: true, detail: j.kind === "text" ? `${j.text.length} chars: ${j.text.slice(0, 120).replace(/\s+/g, " ")}` : "image" }),
        (err: Error) => ({ ok: false, detail: err.message }),
      );
      check(`links: read ${new URL(url).hostname} job page`, res.ok, res.detail);
    }
  }

  /** The checklist from the owner's resume guidelines (docs: CV_Guidelines). */
  function guidelineChecks(tag: string, r: TailoredResume, profile: TailoredResume, analysis: Analysis, keywordsAfter: number | null, sameLanguageAsPosting = true) {
    const cols = estimateColumns(r);
    check(`${tag}: fits one page (estimated)`, cols.side <= 297 && cols.main <= 297, `sidebar ${cols.side}mm · main ${cols.main}mm of 297`);
    const repeated = r.experience.flatMap((e) => {
      const nums = e.bullets.flatMap((b) => b.match(/(?<![A-Za-z])\d[\d,.+%]*(?![A-Za-z])/g) ?? []).filter((n) => !/^(19|20)\d\d$/.test(n));
      return nums.filter((n, i) => nums.indexOf(n) !== i);
    });
    check(`${tag}: each number once per role`, repeated.length === 0, repeated.join(", "));
    const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
    const longBullets = r.experience.flatMap((e) => e.bullets).filter((b) => words(b) > 26);
    check(`${tag}: short bullets (26 words at most)`, longBullets.length === 0, longBullets.map((b) => `${words(b)}: ${b.slice(0, 50)}`).join(" | "));
    check(`${tag}: profile is short (90 words at most)`, words(r.summary) <= 90, `${words(r.summary)} words`);
    const employers = profile.experience.map((e) => e.organization).filter((o) => o.length > 2);
    const named = employers.filter((o) => r.summary.includes(o) || (r.language === "en" && /Tech-Plus|Café Namal/i.test(r.summary)));
    check(`${tag}: no employer names in the profile`, named.length === 0, named.join(", "));
    // Keywords are matched literally, so they are compared only when the resume is in the posting's language.
    if (sameLanguageAsPosting) check(`${tag}: ATS keywords rose`, keywordsAfter !== null && keywordsAfter >= (analysis.keywordsBefore ?? 0), `${analysis.keywordsBefore}% -> ${keywordsAfter}%`);
    const allSkills = [...r.skills, ...(r.personalSkills ?? [])];
    check(`${tag}: one skills list of 4-6`, allSkills.length >= 4 && allSkills.length <= 6 && !(r.personalSkills ?? []).length, allSkills.join(", "));
    check(`${tag}: no high school next to a degree`, !r.education.some((e) => /בגרות|תיכון|high school|matriculation/i.test(`${e.degree} ${e.institution}`)), r.education.map((e) => e.degree).join(" | "));
  }

  /* ---------- 5. engine v2: check details, research, skills, expand/compress, keep all, revise ---------- */
  if (PARTS.has("v2")) {
    const vjob: JobInput = { kind: "text", text: V2_CASE.job };
    const profile = await retry(() => runExtractProfile(V2_CASE.resume), "v2 extract");
    const fields = verifiableFields(profile);
    check("v2: details read as written (2 roles, 2 studies, 3 skills, 3 languages)",
      profile.experience.length === 2 && profile.education.length === 2 && profile.skills.length >= 3 && profile.languages.length === 3,
      `${profile.experience.length} roles · ${profile.education.length} studies · ${profile.skills.length} skills · ${profile.languages.length} languages`);
    check("v2: the student title is shown for the candidate to correct", /סטודנטית/.test(profile.experience[0]?.title ?? ""), profile.experience[0]?.title ?? "");

    const { analysis } = await retry(() => runAnalyze(V2_CASE.resume, vjob), "v2 analyze");
    check("v2: role research used a live web search", Boolean(analysis.webResearch), "");
    const plan = analysis.writingPlan ?? [];
    const level = (re: RegExp) => plan.find((p) => re.test(p.item))?.level;
    check("v2: 'what else to add' has 3+ ideas", (analysis.suggestions ?? []).length >= 3, `${(analysis.suggestions ?? []).length}`);
    const pro = (analysis.skillSuggestions ?? []).filter((x) => x.kind !== "personal");
    check("v2: 4+ skills matched to the role, none already listed",
      pro.length >= 4 && !pro.some((x) => profile.skills.some((s) => sameItem(s, x.skill))),
      pro.map((x) => `${x.skill} (${x.basis})`).join(", "));
    const pers = (analysis.skillSuggestions ?? []).filter((x) => x.kind === "personal");
    check("v2: 3-5 personal qualities offered for approval", pers.length >= 3 && pers.length <= 5, pers.map((x) => `${x.skill} (${x.basis})`).join(", "));
    check("v2: plan expands recruiting/onboarding and keeps happy hour brief",
      level(/האפי|happy/i) !== "expand" && [level(/גיוס|recruit/i), level(/קליטה|onboard/i)].includes("expand"),
      plan.map((p) => `${p.item}: ${p.level}`).join(" · "));

    // The candidate corrects the student title and the degree's status.
    const id = (label: string, group: RegExp) => fields.find((f) => f.label === label && group.test(f.group))?.id ?? "";
    const fixes: Record<string, string> = {};
    fixes[id("תפקיד", /טק-פלוס|סטודנטית/)] = V2_CASE.corrections.title;
    const statusId = id("סטטוס", /פסיכולוגיה|בר-אילן/);
    if (statusId) fixes[statusId] = V2_CASE.corrections.status;
    fixes[id("שנים / שנת סיום", /פסיכולוגיה|בר-אילן/)] = V2_CASE.corrections.eduDates;
    delete fixes[""];
    // The candidate accepts every removal the engine recommended.
    const notes = analysis.detailNotes ?? [];
    const matricId = `edu-${profile.education.findIndex((e) => /בגרות/.test(e.degree))}`;
    check("v2: recommends removing the matriculation certificate (there is a degree)", notes.some((n) => n.kind === "remove" && n.id === matricId), notes.map((n) => `${n.id} ${n.kind}: ${n.reason}`).join(" · "));
    check("v2: flags the student title as maybe out of date", notes.some((n) => n.kind === "outdated" && /^exp-0/.test(n.id)), "");
    for (const n of notes) if (n.kind === "remove") fixes[n.id] = "";
    const approvedSkills = (analysis.skillSuggestions ?? []).filter((x) => x.basis === "resume" && x.kind !== "personal").map((x) => x.skill);
    const approvedPersonal = (analysis.skillSuggestions ?? []).filter((x) => x.basis === "resume" && x.kind === "personal").map((x) => x.skill);
    // Exactly what the site runs when the candidate presses "write".
    const write = (language: "he" | "en") =>
      retry(
        () => writeTailoredResume({ resumeText: V2_CASE.resume, job: vjob, language, analysis: { ...analysis, profile }, answers: [], fixes, skills: approvedSkills, personal: approvedPersonal }),
        `v2 write ${language}`,
      );
    const w = await write("he");
    const final = w.resume;
    const fixed = applyCorrections(profile, fixes);
    const LEVEL = /\s[–-]\s(שפת אם|שוטפת|מקצועית|בסיסית|Native|Fluent|Professional|Basic)$/;
    check("v2: only the four language levels", final.languages.every((l) => LEVEL.test(l)), final.languages.join(" | "));
    // Skills are chosen (4-6 that fit the job), so they are not part of "nothing dropped".
    const missingFinal = [
      ...fixed.profile.languages.filter((x) => !final.languages.some((y) => sameItem(x.split(/\s[–-]\s/)[0], y))),
      ...fixed.profile.experience.filter((e) => !final.experience.some((y) => sameItem(e.organization, y.organization))).map((e) => e.organization),
      ...fixed.profile.education.filter((e) => !final.education.some((y) => sameItem(e.institution, y.institution))).map((e) => e.institution),
    ];
    const restored = w.changeLog.find((c) => c.startsWith("החזרנו")) ?? "nothing";
    check("v2: final resume keeps every role, study and language", missingFinal.length === 0, `${missingFinal.join(", ") || "all kept"} · safety net: ${restored}`);
    check("v2: corrections applied (title and graduated)",
      /רכזת גיוס/.test(final.experience[0]?.title ?? "") && !/סטודנטית/.test(JSON.stringify(final)) && !/בלימודים/.test(final.education[0]?.status ?? ""),
      `${final.experience[0]?.title} · ${final.education[0]?.status} · ${final.education[0]?.start}-${final.education[0]?.end}`);
    const job0 = final.experience[0]?.bullets ?? [];
    const happy = job0.filter((b) => /האפי|happy|רווחה|אירוע/i.test(b)).length;
    check("v2: central work expanded, happy hour one line at most", job0.length >= 3 && happy <= 1, `${job0.length} bullets in the main role, ${happy} about events`);
    check("v2: no invented facts (no flags)", w.honestyFlags.length === 0, w.honestyFlags.map((f) => `${f.field}: ${f.value}`).join(", "));
    const sentences = [final.summary, ...final.experience.flatMap((e) => e.bullets)].join("\n");
    const MARKS = /[~;—\u05BE\u05F4·]|\d\s*–\s*\d/;
    check("v2: no machine-looking marks and no comma before ו", !MARKS.test(sentences) && !/,\s+ו[\u05d0-\u05ea]/.test(sentences), (sentences.match(/.{0,20}(?:[~;—\u05BE\u05F4·]|,\s+ו[\u05d0-\u05ea]).{0,20}/g) ?? []).join(" | "));
    guidelineChecks("v2", final, fixed.profile, analysis, w.keywordsAfter);
    check("v2: matriculation removed as the candidate chose", !/בגרות/.test(JSON.stringify(final)), final.education.map((e) => e.degree).join(" · "));
    check("v2: score of the written resume reported and not lower", w.scoreAfter !== null && w.scoreAfter >= analysis.score, `${analysis.score} -> ${w.scoreAfter}`);

    // The same candidate, a Hebrew resume written in English.
    const en = await write("en");
    const enText = JSON.stringify({ ...en.resume, design: undefined });
    check("en: not a single Hebrew word", !/[\u0590-\u05FF]/.test(enText), (enText.match(/[^"]*[\u0590-\u05FF][^"]*/g) ?? []).slice(0, 4).join(" | "));
    check("en: no duplicated roles or studies",
      en.resume.experience.length === fixed.profile.experience.length && en.resume.education.length === fixed.profile.education.length,
      `${en.resume.experience.length}/${fixed.profile.experience.length} roles · ${en.resume.education.length}/${fixed.profile.education.length} studies`);
    check("en: official English names (Bar-Ilan University)", /Bar[- ]Ilan University/i.test(enText), en.resume.education.map((e) => `${e.degree} | ${e.institution}`).join(" · "));
    check("en: no flags", en.honestyFlags.length === 0, en.honestyFlags.map((f) => `${f.field}: ${f.value}`).join(", "));
    const enSentences = [en.resume.summary, ...en.resume.experience.flatMap((e) => e.bullets)].join("\n");
    check("en: no machine-looking marks", !MARKS.test(enSentences), (enSentences.match(/.{0,20}(?:[~;—·]|\d\s*–\s*\d).{0,20}/g) ?? []).join(" | "));
    guidelineChecks("en", en.resume, fixed.profile, analysis, en.keywordsAfter, false);
    check("en: languages in English with the four levels", en.resume.languages.every((l) => /\s[–-]\s(Native|Fluent|Professional|Basic)$/.test(l)), en.resume.languages.join(" | "));
    lines.push(
      `## 6. Hebrew resume written in English`,
      ``,
      `**Summary:** ${en.resume.summary}`,
      ``,
      ...en.resume.experience.flatMap((e) => [`**${e.title} | ${e.organization}** (${e.start} – ${e.end || "Present"})`, ...e.bullets.map((b) => `- ${b}`), ``]),
      `**Education:** ${en.resume.education.map((e) => `${e.degree}, ${e.institution}`).join(" · ")}`,
      ``,
      `**Skills:** ${en.resume.skills.join(", ")} · **Languages:** ${en.resume.languages.join(" · ")}`,
      ``,
      `**Score:** ${analysis.score} -> ${en.scoreAfter}`,
      ``,
    );

    const rev = await retry(() => runRevise(final, V2_CASE.revision, { jobTitle: analysis.jobTitle }), "v2 revise");
    const revSource = `${w.source}\n\nבקשת תיקון של המועמד:\n${V2_CASE.revision}`;
    const revKept = keepEverything(rev.resume, final, { removed: rev.removedOnRequest });
    check("v2: revision round applied the request", /40/.test(JSON.stringify(rev.resume)), rev.changeLog.join(" · "));
    check("v2: revision kept everything else", rev.resume.experience.length === final.experience.length && rev.resume.education.length === final.education.length, revKept.restored.join(", "));
    const revFlags = checkHonesty(revKept.resume, revSource);
    check("v2: revision invented nothing", revFlags.length === 0, revFlags.map((f) => f.value).join(", "));
    lines.push(
      `## 5. Engine v2 (details check, research, skills, expand/compress, revisions)`,
      ``,
      `Web search used in the research: ${analysis.webResearch ? "yes" : "no"}`,
      ``,
      `**What else to add:** ${(analysis.suggestions ?? []).map((x) => x.text).join(" · ")}`,
      ``,
      `**Main role after writing:**`,
      ...job0.map((b) => `- ${b}`),
      ``,
      `**Languages:** ${final.languages.join(" · ")} · **Skills:** ${final.skills.join(", ")}`,
      ``,
      `**After the revision round:** ${rev.resume.experience[0]?.bullets.join(" / ")}`,
      ``,
    );
  }

  const passed = checks.filter((c) => c.ok).length;
  lines.splice(4, 0, `**Checks passed: ${passed}/${checks.length}**`, ``, ...checks.map((c) => `- ${c.ok ? "✅" : "❌"} ${c.name}${c.detail ? ` (${c.detail})` : ""}`), ``);
  const report = lines.join("\n");
  const dir = path.join(process.cwd(), "eval", "results");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "latest.md"), report);
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  console.log(report);
}

main().catch((err) => {
  console.error(err);
  // Leave a report even on failure, so the result is visible on the eval-results branch.
  const dir = path.join(process.cwd(), "eval", "results");
  mkdirSync(dir, { recursive: true });
  // Shape of the key only (never its value), to tell a wrong paste from a revoked key.
  const key = process.env.ANTHROPIC_API_KEY ?? "";
  const shape = `key set: ${key ? "yes" : "no"} · starts with sk-ant-: ${key.trim().startsWith("sk-ant-") ? "yes" : "no"} · spaces or line breaks around it: ${key !== key.trim() ? "yes" : "no"} · length: ${key.trim().length}`;
  writeFileSync(path.join(dir, "latest.md"), `# JobFit quality evaluation\n\n**The evaluation failed:** ${(err as Error).message}\n\n${shape}\n\nLast errors:\n\n${errorLog.slice(-3).map((e) => "- " + e).join("\n")}\n`);
  process.exit(1);
});
