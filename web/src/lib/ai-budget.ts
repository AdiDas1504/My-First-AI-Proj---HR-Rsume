import { UserError } from "./errors";

/**
 * Each tailored resume may use up to $1 of AI work in total: analysis, writing,
 * revisions and shortening. Manual editing stays free and unlimited.
 */
export const RESUME_BUDGET_MICROS = 1_000_000;

export function assertBudget(spentMicros: number | undefined) {
  if ((spentMicros ?? 0) >= RESUME_BUDGET_MICROS) {
    throw new UserError(
      "הגעתם למכסת העדכונים האוטומטיים לקורות החיים האלה. אפשר להמשיך לערוך ידנית בלי הגבלה, או להתחיל התאמה חדשה למשרה.",
      429,
    );
  }
}
