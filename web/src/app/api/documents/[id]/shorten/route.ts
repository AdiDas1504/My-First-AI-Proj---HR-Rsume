import { errorResponse, UserError } from "@/lib/errors";
import { requireActivePlan } from "@/lib/guards";
import { checkHonesty } from "@/lib/honesty";
import { assertBudget } from "@/lib/ai-budget";
import { withCostMeter } from "@/lib/ai-usage-log";
import { fitOnePage } from "@/lib/one-page";
import { takeRateLimit } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";

export const maxDuration = 120;

/** Shortens a tailored resume to one page: fewer words, the same facts. Does not use a credit. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireActivePlan();
    const { id } = await params;
    const store = getStore();
    const doc = await store.getDocument(user.id, id);
    if (!doc) throw new UserError("המסמך לא נמצא.", 404);
    if (!(await takeRateLimit(`revise:user:${user.id}`, 20, 60))) {
      throw new UserError("הרבה עדכונים ברצף. נסו שוב בעוד שעה.", 429);
    }
    assertBudget(doc.analysis.aiCostMicros);
    const { result: fit, micros } = await withCostMeter(() => fitOnePage(doc.resume, doc.resume, { dropSchool: true }));
    const honestyFlags = checkHonesty(fit.resume, doc.sourceResumeText);
    const changeLog = fit.shortened ? [...doc.changeLog, "קיצרנו את הניסוח כדי שקורות החיים ייכנסו בעמוד אחד."] : doc.changeLog;
    await store.updateDocument({
      ...doc,
      resume: fit.resume,
      analysis: { ...doc.analysis, aiCostMicros: (doc.analysis.aiCostMicros ?? 0) + micros },
      honestyFlags,
      changeLog,
      updatedAt: new Date().toISOString(),
    });
    return Response.json({ ok: true, resume: fit.resume, honestyFlags, changeLog: fit.shortened ? ["קיצרנו את הניסוח כדי שקורות החיים ייכנסו בעמוד אחד."] : [] });
  } catch (err) {
    return errorResponse(err);
  }
}
