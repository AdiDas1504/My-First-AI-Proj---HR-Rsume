import type { HonestyFlag } from "@/lib/types";

/**
 * Details in the resume that we could not find in what the candidate gave us.
 * Shown as one calm line that opens a short list, so it does not take over the page.
 */
export function HonestyFlags({ flags, source }: { flags: HonestyFlag[]; source: "resume" | "answers" }) {
  if (!flags.length) return null;
  const count = flags.length === 1 ? "פרט אחד כדאי לבדוק" : `${flags.length} פרטים כדאי לבדוק`;
  return (
    <details className="mt-4 rounded-2xl border border-amber/40 bg-amber-soft/60 px-5 py-3 text-amber-ink">
      <summary className="cursor-pointer font-semibold">
        {count}{" "}
        <span className="font-normal">
          · לא מצאנו {flags.length === 1 ? "אותו" : "אותם"} ב{source === "resume" ? "קורות החיים ובתשובות שלך" : "תשובות שלך"}
        </span>
      </summary>
      <p className="mt-2 text-[0.95rem]">אם הם נכונים, אפשר להשאיר. אם לא, תקנו בעריכה או בסבב תיקונים.</p>
      <ul className="mt-2 list-disc space-y-1 ps-5 text-[0.95rem]">
        {flags.map((f, i) => (
          <li key={i}>
            <span className="font-semibold">{f.field}:</span> <bdi>{f.value}</bdi>
          </li>
        ))}
      </ul>
    </details>
  );
}
