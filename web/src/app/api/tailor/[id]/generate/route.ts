import { randomUUID } from "node:crypto";
import { z } from "zod";
import { withCostMeter } from "@/lib/ai-usage-log";
import { writeTailoredResume } from "@/lib/tailor-pipeline";
import { errorResponse, UserError } from "@/lib/errors";
import { requireActivePlan } from "@/lib/guards";
import { takeRateLimit } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";

export const maxDuration = 300;

const bodySchema = z.object({
  answers: z.record(z.string(), z.string().max(1500)).default({}),
  /** Answers to "what else is worth adding", by suggestion id. */
  extras: z.record(z.string(), z.string().max(1500)).default({}),
  /** Details the candidate marked as wrong: field id -> the correct value ("" = remove). */
  fixes: z.record(z.string(), z.string().max(1500)).default({}),
  /** Skills the candidate approved or added. */
  skills: z.array(z.string().max(80)).max(40).default([]),
  /** Personal qualities the candidate approved. */
  personal: z.array(z.string().max(80)).max(10).default([]),
  /** Quick keyword checks answered "yes", with an optional detail. */
  keywords: z
    .array(
      z.object({
        id: z.string().max(10),
        detail: z.string().max(300).default(""),
      }),
    )
    .max(12)
    .default([]),
});

/** Step 2 of tailoring: write the resume using the analysis and the candidate's answers. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user, ent } = await requireActivePlan();
    const { id } = await params;
    const store = getStore();
    const session = await store.getSession(user.id, id);
    if (!session)
      throw new UserError("הבדיקה לא נמצאה. אפשר להתחיל התאמה חדשה.", 404);
    // A second click must not use a second credit.
    if (session.documentId)
      return Response.json({ ok: true, id: session.documentId });

    if (ent.remaining <= 0) {
      throw new UserError(
        `ניצלתם את ${ent.quota} ההתאמות של התקופה הנוכחית. המכסה מתחדשת בתחילת התקופה הבאה.`,
        429,
      );
    }
    if (!(await takeRateLimit(`tailor:user:${user.id}`, 5, 10))) {
      throw new UserError(
        "רגע, יותר מדי בקשות ברצף. נסו שוב בעוד כמה דקות.",
        429,
      );
    }

    const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) throw new UserError("התשובות שנשלחו לא תקינות.");
    const body = parsed.data;
    const a = session.analysis;
    const known = new Map(session.questions.map((q) => [q.id, q]));
    const answered = Object.entries(body.answers).filter(
      ([qid, v]) => known.has(qid) && v.trim(),
    );
    const answers = answered.map(([qid, v]) => ({
      topic: known.get(qid)!.topic,
      question: known.get(qid)!.question,
      answer: v.trim(),
    }));
    // A "yes" on a quick keyword check is the candidate's own fact.
    const checks = new Map((a.keywordChecks ?? []).map((k) => [k.id, k]));
    const confirmedKeywords = body.keywords.filter((k) => checks.has(k.id));
    for (const k of confirmedKeywords) {
      const c = checks.get(k.id)!;
      answers.push({
        topic: c.keyword,
        question: c.question,
        answer: `כן. ${k.detail}`.trim(),
      });
    }
    const suggestions = new Map((a.suggestions ?? []).map((x) => [x.id, x]));
    const extras = Object.entries(body.extras).filter(
      ([sid, v]) => suggestions.has(sid) && v.trim(),
    );
    for (const [sid, v] of extras) {
      const sug = suggestions.get(sid)!;
      answers.push({
        topic: sug.text,
        question: `האם יש לך: ${sug.text}?`,
        answer: v.trim(),
      });
    }

    const { result: w, micros } = await withCostMeter(() =>
      writeTailoredResume({
        resumeText: session.resumeText,
        job: session.job,
        language: session.language,
        analysis: a,
        answers,
        fixes: body.fixes,
        skills: body.skills,
        personal: body.personal,
        confirmedKeywords: confirmedKeywords.map(
          (k) => checks.get(k.id)!.keyword,
        ),
      }),
    );
    const {
      resume,
      changeLog,
      addOnlyIfTrue,
      source,
      scoreAfter,
      fixes,
      approvedSkills,
    } = w;
    const now = new Date().toISOString();
    const docId = randomUUID();
    await store.createDocument({
      id: docId,
      userId: user.id,
      title: [a.jobTitle, a.company].filter(Boolean).join(" · ") || "משרה",
      analysis: {
        ...a,
        // Analysis plus writing: the start of this resume's $1 AI budget.
        aiCostMicros: (a.aiCostMicros ?? 0) + micros,
        language: resume.language,
        ...(scoreAfter !== null ? { scoreAfter } : {}),
        ...(w.keywordsAfter !== null ? { keywordsAfter: w.keywordsAfter } : {}),
      },
      resume,
      addOnlyIfTrue,
      changeLog,
      honestyFlags: w.honestyFlags,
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
        ...Object.fromEntries(
          extras.map(([sid, v]) => [`extra:${sid}`, v.trim()]),
        ),
        ...Object.fromEntries(
          Object.entries(fixes).map(([fid, v]) => [`fix:${fid}`, v.trim()]),
        ),
        ...Object.fromEntries(approvedSkills.map((x, n) => [`skill:${n}`, x])),
        ...Object.fromEntries(
          body.personal.map((x, n) => [`personal:${n}`, x]),
        ),
        ...Object.fromEntries(
          confirmedKeywords.map((k) => [`kw:${k.id}`, k.detail || "כן"]),
        ),
      },
      documentId: docId,
      updatedAt: now,
    });
    return Response.json({ ok: true, id: docId });
  } catch (err) {
    return errorResponse(err);
  }
}
