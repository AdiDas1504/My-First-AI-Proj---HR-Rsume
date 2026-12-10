import { answersToText } from "@/lib/builder";
import { errorResponse, UserError } from "@/lib/errors";
import { requireUser } from "@/lib/guards";
import { takeRateLimit } from "@/lib/rate-limit";
import { parseReviseBody, reviseResume } from "@/lib/revise";
import { getStore } from "@/lib/store";

export const maxDuration = 120;

/** A round of fixes on a built resume, in the candidate's own words. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const store = getStore();
    const draft = await store.getDraft(user.id, id);
    if (!draft) throw new UserError("הטיוטה לא נמצאה.", 404);
    if (!draft.unlocked || !draft.resume) throw new UserError("עוד אין קורות חיים לעדכון.", 409);
    const instruction = parseReviseBody(await req.json().catch(() => null));
    if (!(await takeRateLimit(`revise:user:${user.id}`, 20, 60))) {
      throw new UserError("הרבה סבבי תיקונים ברצף. אפשר לערוך ידנית, או לנסות שוב בעוד שעה.", 429);
    }
    const source = `${answersToText(draft.answers)}\n${draft.sourceResumeText}`;
    const r = await reviseResume(draft.resume, instruction, source, draft.resume.headline || "");
    // Unclear request: nothing changed; the candidate is asked one short question.
    if (r.question) return Response.json({ ok: true, question: r.question });
    await store.updateDraft({
      ...draft,
      resume: r.resume,
      honestyFlags: r.honestyFlags,
      notes: [...draft.notes, ...r.changeLog],
      // Keep the candidate's request with the source, so later edits pass the honesty check.
      sourceResumeText: `${draft.sourceResumeText}\n\nבקשת תיקון של המועמד:\n${instruction}`,
      updatedAt: new Date().toISOString(),
    });
    return Response.json({ ok: true, resume: r.resume, honestyFlags: r.honestyFlags, changeLog: r.changeLog });
  } catch (err) {
    return errorResponse(err);
  }
}
