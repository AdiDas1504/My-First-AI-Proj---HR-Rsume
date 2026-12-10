import { z } from "zod";

/** Validation for user edits to a resume (tailored or built). */
const s = z.string().max(2000);

export const resumeEditSchema = z.object({
  language: z.enum(["he", "en"]),
  fullName: s,
  headline: s,
  contact: z.object({ email: s, phone: s, location: s, links: z.array(s).max(10) }),
  summary: z.string().max(3000),
  experience: z
    .array(
      z.object({
        title: s,
        organization: s,
        location: s,
        start: s,
        end: s,
        bullets: z.array(s).max(15),
        military: z.boolean().optional(),
        scope: s.optional(),
        companyNote: s.optional(),
        highlights: z.array(z.object({ value: s, label: s })).max(3).optional(),
      }),
    )
    .max(20),
  education: z.array(z.object({ degree: s, institution: s, start: s, end: s, details: s, status: s.optional(), honors: s.optional() })).max(10),
  skills: z.array(s).max(60),
  languages: z.array(s).max(15),
  certifications: z.array(s).max(30),
  personalSkills: z.array(s).max(10).optional(),
  unique: s.optional(),
  design: z
    .object({
      theme: z.enum(["classic", "modern", "minimal", "burgundy", "charcoal", "teal"]),
      font: z.enum(["heebo", "rubik", "assistant", "frank"]),
      skillsLayout: z.enum(["list", "line"]).optional(),
      figures: z.boolean().optional(),
    })
    .optional(),
});
