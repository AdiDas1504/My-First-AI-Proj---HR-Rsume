import { randomUUID } from "node:crypto";
import { z } from "zod";
import { answersToSource, runTailor } from "@/lib/ai";
import { errorResponse, UserError } from "@/lib/errors";
import { requireActivePlan } from "@/lib/guards";
import { checkHonesty, dropUnsupportedSkills } from "@/lib/honesty";
import { applyCorrections, correctionsToSource, keepEverything, normalizeLanguages, sameItem, verifiableFields } from "@/lib/resume-facts";
import type { Correction } from "@/lib/types";
import { takeRateLimit } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";

export const maxDuration = 180;

const bodySchema = z.object({
  answers: z.record(z.string(), z.string().max(1500)).default({}),
  /** Answers to "what else is worth adding", by suggestion id. */
  extras: z.record(z.string(), z.string().max(1500)).default({}),
  /** Details the candidate marked as wrong: field id -> the correct value ("" = remove). */
  fixes: z.record(z.string(), z.string().max(1500)).default({}),
  /** Skills the candidate approved or added. */
  skills: z.array(z.string().max(80)).max(40).default([]),
});

/** Step 2 of tailoring: write the resume using the analysis and the candidate's answers. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, ent } = await requireActivePlan();
    const { id } = await params;
    const store = getStore();
    const session = await store.getSession(user.id, id);
    if (!session) throw new UserError("הבדיקה לא נמצאה. אפשר להתחיל התאמה חדשה.", 404);
    // A second click must not use a second credit.
    if (session.documentId) return Response.json({ ok: true, id: session.documentId });

    if (ent.remaining <= 0) {
      throw new UserError(`ניצלתם את ${ent.quota} ההתאמות של התקופה הנוכחית. המכסה מתחדשת בתחילת התקופה הבאה.`, 429);
    }
    if (!(await takeRateLimit(`tailor:user:${user.id}`, 5, 10))) {
      throw new UserError("רגע, יותר מדי בקשות ברצף. נסו שוב בעוד כמה דקות.", 429);
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) throw new UserError("התשובות שנשלחו לא תקינות.");
    const body = parsed.data;
    const a = session.analysis;
    const known = new Map(session.questions.map((q) => [q.id, q]));
    const answered = Object.entries(body.answers).filter(([qid, v]) => known.has(qid) && v.trim());
    const answers = answered.map(([qid, v]) => ({ topic: known.get(qid)!.topic, question: known.get(qid)!.question, answer: v.trim() }));
    const suggestions = new Map((a.suggestions ?? []).map((x) => [x.id, x]));
    const extras = Object.entries(body.extras).filter(([sid, v]) => suggestions.has(sid) && v.trim());
    for (const [sid, v] of extras) {
      const sug = suggestions.get(sid)!;
      answers.push({ topic: sug.text, question: `האם יש לך: ${sug.text}?`, answer: v.trim() });
    }

    // Corrections only for details we actually showed; ids from the client are not trusted beyond that.
    const fields = new Map((a.profile ? verifiableFields(a.profile) : []).map((f) => [f.id, f]));
    const fixes = Object.fromEntries(Object.entries(body.fixes).filter(([fid, v]) => fields.has(fid) && v.trim() !== fields.get(fid)!.value));
    const corrections: Correction[] = Object.entries(fixes).map(([fid, v]) => {
      const f = fields.get(fid)!;
      return { fieldId: fid, label: `${f.group} · ${f.label}`, original: f.value, value: v.trim() };
    });
    const fixed = a.profile ? applyCorrections(a.profile, fixes) : null;
    const approvedSkills: string[] = [];
    for (const raw of body.skills) {
      const skill = raw.trim();
      if (skill && !approvedSkills.some((x) => sameItem(x, skill))) approvedSkills.push(skill);
    }

    const out = await runTailor(session.resumeText, session.job, session.language, {
      analysis: a,
      answers,
      profile: fixed?.profile ?? null,
      corrections,
      approvedSkills,
    });
    // The honesty check accepts facts from the resume AND from what the candidate told us.
    const source = [
      session.resumeText,
      answersToSource(answers),
      correctionsToSource(corrections),
      approvedSkills.length ? `כישורים שהמועמד אישר: ${approvedSkills.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    const checked = dropUnsupportedSkills(out.resume, source);
    const dropped = checked.dropped;
    let resume = checked.resume;
    const changeLog = [...out.changeLog];
    if (fixed) {
      // Iron rule: nothing the candidate wrote is deleted.
      const kept = keepEverything(resume, fixed.profile, { removed: fixed.removed, extraSkills: approvedSkills });
      resume = kept.resume;
      if (kept.restored.length) changeLog.push(`החזרנו פריטים שכתבת ושלא נכנסו בטיוטה: ${kept.restored.join(", ")}`);
      const own = [...fixed.profile.skills, ...approvedSkills];
      const added = resume.skills.filter((x) => !own.some((o) => sameItem(o, x)));
      if (added.length) changeLog.push(`הוספנו כישורים שמתאימים לתפקיד ונשענים על הניסיון שלך: ${added.join(", ")}. אפשר להסיר בעריכה.`);
    }
    resume = { ...resume, languages: normalizeLanguages(resume.languages, resume.language) };
    const addOnlyIfTrue = [
      ...out.addOnlyIfTrue,
      ...dropped.map((skill) => ({ requirement: skill, suggestion: "הוצאנו את זה מרשימת הכישורים כי לא מצאנו לזה בסיס בקורות החיים או בתשובות. אם זה נכון, אפשר להחזיר בעריכה." })),
    ];
    const now = new Date().toISOString();
    const docId = randomUUID();
    await store.createDocument({
      id: docId,
      userId: user.id,
      title: [a.jobTitle, a.company].filter(Boolean).join(" · ") || "משרה",
      analysis: { ...a, language: resume.language },
      resume,
      addOnlyIfTrue,
      changeLog,
      honestyFlags: checkHonesty(resume, source),
      sourceResumeText: source,
      coverLetter: null,
      createdAt: now,
      updatedAt: now,
    });
    await store.addUsage(user.id, "tailor");
    await store.updateSession({
      ...session,
      // Everything the candidate told us, kept with the session (same retention).
      answers: {
        ...Object.fromEntries(answered.map(([qid, v]) => [qid, v.trim()])),
        ...Object.fromEntries(extras.map(([sid, v]) => [`extra:${sid}`, v.trim()])),
        ...Object.fromEntries(Object.entries(fixes).map(([fid, v]) => [`fix:${fid}`, v.trim()])),
        ...Object.fromEntries(approvedSkills.map((x, n) => [`skill:${n}`, x])),
      },
      documentId: docId,
      updatedAt: now,
    });
    return Response.json({ ok: true, id: docId });
  } catch (err) {
    return errorResponse(err);
  }
}
