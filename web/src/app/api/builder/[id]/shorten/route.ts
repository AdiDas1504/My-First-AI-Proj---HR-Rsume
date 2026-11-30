import { answersToText } from "@/lib/builder";
import { errorResponse, UserError } from "@/lib/errors";
import { requireUser } from "@/lib/guards";
import { checkHonesty } from "@/lib/honesty";
import { fitOnePage } from "@/lib/one-page";
import { takeRateLimit } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";

export const maxDuration = 120;

/** Shortens a built resume to one page: fewer words, the same facts. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const store = getStore();
    const draft = await store.getDraft(user.id, id);
    if (!draft?.unlocked || !draft.resume) throw new UserError("עוד אין קורות חיים לקצר.", 409);
    if (!(await takeRateLimit(`revise:user:${user.id}`, 20, 60))) {
      throw new UserError("הרבה עדכונים ברצף. נסו שוב בעוד שעה.", 429);
    }
    const fit = await fitOnePage(draft.resume, draft.resume, { dropSchool: true });
    const honestyFlags = checkHonesty(fit.resume, `${answersToText(draft.answers)}\n${draft.sourceResumeText}`);
    const note = "קיצרנו את הניסוח כדי שקורות החיים ייכנסו בעמוד אחד.";
    await store.updateDraft({ ...draft, resume: fit.resume, honestyFlags, notes: fit.shortened ? [...draft.notes, note] : draft.notes, updatedAt: new Date().toISOString() });
    return Response.json({ ok: true, resume: fit.resume, honestyFlags, changeLog: fit.shortened ? [note] : [] });
  } catch (err) {
    return errorResponse(err);
  }
}
