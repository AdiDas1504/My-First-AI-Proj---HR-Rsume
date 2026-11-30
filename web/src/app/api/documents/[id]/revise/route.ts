import { errorResponse, UserError } from "@/lib/errors";
import { requireActivePlan } from "@/lib/guards";
import { takeRateLimit } from "@/lib/rate-limit";
import { parseReviseBody, reviseResume } from "@/lib/revise";
import { getStore } from "@/lib/store";

export const maxDuration = 120;

/** A round of fixes on a tailored resume, in the candidate's own words. Does not use a credit. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireActivePlan();
    const { id } = await params;
    const store = getStore();
    const doc = await store.getDocument(user.id, id);
    if (!doc) throw new UserError("המסמך לא נמצא.", 404);
    const instruction = parseReviseBody(await req.json().catch(() => null));
    if (!(await takeRateLimit(`revise:user:${user.id}`, 20, 60))) {
      throw new UserError("הרבה סבבי תיקונים ברצף. אפשר לערוך ידנית, או לנסות שוב בעוד שעה.", 429);
    }
    const r = await reviseResume(doc.resume, instruction, doc.sourceResumeText, doc.analysis.jobTitle, doc.analysis);
    await store.updateDocument({
      ...doc,
      resume: r.resume,
      analysis: {
        ...doc.analysis,
        ...(r.scoreAfter !== null ? { scoreAfter: r.scoreAfter } : {}),
        ...(r.keywordsAfter !== null ? { keywordsAfter: r.keywordsAfter } : {}),
      },
      honestyFlags: r.honestyFlags,
      changeLog: [...doc.changeLog, ...r.changeLog],
      sourceResumeText: r.source,
      updatedAt: new Date().toISOString(),
    });
    return Response.json({ ok: true, resume: r.resume, honestyFlags: r.honestyFlags, changeLog: r.changeLog, scoreAfter: r.scoreAfter, keywordsAfter: r.keywordsAfter });
  } catch (err) {
    return errorResponse(err);
  }
}
