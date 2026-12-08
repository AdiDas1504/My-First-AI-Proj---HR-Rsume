import type { PlanId } from "./plans";

export type User = {
  id: string;
  phone: string;
  createdAt: string;
  trialUsedAt: string | null;
};

export type SubscriptionStatus = "active" | "canceled" | "expired";

export type Subscription = {
  userId: string;
  plan: PlanId;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  providerRef: string | null;
};

export type OtpChallenge = {
  phone: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
};

export type UsageKind = "scan" | "tailor" | "cover";

export type RequirementStatus = "met" | "partial" | "missing";

/** core = the role's central function / years / domain; credential = degree, license, certification. */
export type RequirementKind = "core" | "skill" | "credential" | "soft";
export type RoleAlignment = "same" | "adjacent" | "transferable" | "unrelated";
export type Seniority = "fits" | "above" | "one_below" | "far_below";

export type Requirement = {
  text: string;
  importance: "must" | "nice";
  status: RequirementStatus;
  /** Short exact quote from the resume that supports the status. */
  evidence: string;
  kind?: RequirementKind;
  /** False when the AI's quote was not found in the resume (status was lowered). */
  verified?: boolean;
};

/** Something employers look for in this role, from the posting or from the role itself. */
export type RoleInsight = {
  topic: string;
  /** "posting" = written in the ad; "role" = typical for this and similar roles even if not written. */
  source: "posting" | "role";
  /** shown = clear in the resume; hidden = there but buried or vague; absent = not in the resume. */
  resumeStatus: "shown" | "hidden" | "absent";
  evidence: string;
  why: string;
};

export type DetailNote = { id: string; kind: "remove" | "outdated"; reason: string; /** Chosen by default (the candidate can still keep it). */ preselect?: boolean };

export type AddSuggestion = {
  id: string;
  kind: "experience" | "achievement" | "tool" | "certification" | "other";
  text: string;
  why: string;
};

export type SkillSuggestion = { skill: string; basis: "resume" | "role"; why: string; kind?: "professional" | "personal" };

/** A detail the candidate marked as wrong. An empty value means "remove it". */
export type Correction = { fieldId: string; label: string; original: string; value: string };

export type TailorQuestion = { id: string; topic: string; question: string; why: string };

export type Analysis = {
  jobTitle: string;
  company: string;
  language: "he" | "en";
  score: number;
  summary: string;
  requirements: Requirement[];
  strengths: string[];
  roleAlignment?: RoleAlignment;
  seniority?: Seniority;
  insights?: RoleInsight[];
  /** The resume's details as written, for the candidate to confirm before writing. */
  profile?: TailoredResume;
  /** Notes on the details: what is worth removing, and what may be out of date. Removal only if the candidate chooses it. */
  detailNotes?: DetailNote[];
  /** "What else is worth adding": experience, achievements, tools, certifications. */
  suggestions?: AddSuggestion[];
  /** Skills relevant to the role, shown for approval. "resume" = the resume shows it; "role" = add only if true. */
  skillSuggestions?: SkillSuggestion[];
  /** Which parts of the background to expand and which to keep to one line. */
  writingPlan?: { item: string; level: "expand" | "brief"; why: string }[];
  /** The posting's keywords, as an ATS would scan for them. */
  keywords?: string[];
  /** AI cost so far for this resume (analysis, writing, revisions), in millionths of a dollar. */
  aiCostMicros?: number;
  /** Quick yes/no checks for important keywords the resume does not show. */
  keywordsSupported?: string[];
  keywordChecks?: { id: string; keyword: string; question: string }[];
  /** Share of the keywords in the original resume, and in the written one. */
  keywordsBefore?: number;
  keywordsAfter?: number;
  /** The score of the written resume against the same requirements (after writing and each revision). */
  scoreAfter?: number;
  /** True when the role research used a live web search. */
  webResearch?: boolean;
  /** 2 = evidence-checked score with knock-outs. Missing on older documents. */
  scoreVersion?: number;
};

export type GapType = "phrasing" | "missing";

export type ScanResult = {
  jobTitle: string;
  company: string;
  score: number;
  /** Score if every gap that better wording can honestly close were closed. */
  potentialScore: number;
  verdict: string;
  strengths: string[];
  phrasingGapCount: number;
  missingGapCount: number;
  topGaps: { requirement: string; tip: string; gapType: GapType }[];
  hiddenGapCount: number;
  /** Requirements the candidate already has at least in part, out of all listed. */
  coveredCount: number;
  requirementCount: number;
  /** One real resume line, rewritten for the job with no new facts. */
  sampleRewrite: { before: string; after: string } | null;
  /** Share of the posting's keywords (as an ATS scans) found in the resume today. */
  keywordPercent?: number;
  keywordCount?: number;
  keywordFound?: number;
};

export type ExperienceItem = {
  title: string;
  organization: string;
  location: string;
  start: string;
  end: string;
  bullets: string[];
  /** Military or national service (shown in its own section). */
  military?: boolean;
  /** Employment scope or hours, as written (e.g. "משרה מלאה", "חצי משרה", "פרילנס"). */
  scope?: string;
  /** A short description of the company, from the candidate's facts (e.g. "חברת פינטק גלובלית"). */
  companyNote?: string;
  /** Up to 3 key figures shown as boxes under the main role. */
  highlights?: { value: string; label: string }[];
};

export type EducationItem = {
  degree: string;
  institution: string;
  start: string;
  end: string;
  details: string;
  /** e.g. "הושלם", "בלימודים", "לקראת סיום". Empty when not stated. */
  status?: string;
  /** Honors actually received (e.g. "בהצטיינות, הצטיינות דיקן"). */
  honors?: string;
};

/** Color theme and font of the designed resume (screen and PDF). */
export type ThemeId = "classic" | "modern" | "minimal" | "burgundy" | "charcoal" | "teal";
export type FontId = "heebo" | "rubik" | "assistant" | "frank";
export type ResumeDesign = {
  theme: ThemeId;
  font: FontId;
  /** Skills one per line (default) or as one running line. */
  skillsLayout?: "list" | "line";
  /** Key-figure boxes under the main role (default: shown when there are real figures). */
  figures?: boolean;
};

export type TailoredResume = {
  language: "he" | "en";
  fullName: string;
  headline: string;
  contact: { email: string; phone: string; location: string; links: string[] };
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  languages: string[];
  certifications: string[];
  /** Personal qualities (up to 5), shown under their own heading. */
  personalSkills?: string[];
  /** One memorable sentence about the candidate. */
  unique?: string;
  /** Chosen design; older resumes have none (classic theme, Heebo). */
  design?: ResumeDesign;
};

export type AddOnlyIfTrue = { requirement: string; suggestion: string };

export type HonestyFlag = { field: string; value: string; reason: string };

export type TailorDocument = {
  id: string;
  userId: string;
  title: string;
  analysis: Analysis;
  resume: TailoredResume;
  addOnlyIfTrue: AddOnlyIfTrue[];
  changeLog: string[];
  honestyFlags: HonestyFlag[];
  /** Original resume text, kept so the honesty check can run again after edits. */
  sourceResumeText: string;
  coverLetter: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Step between analysis and writing: what we found, and the candidate's answers. */
export type TailorSession = {
  id: string;
  userId: string;
  resumeText: string;
  /** The job as given: text, or a screenshot (base64). */
  job: { kind: "text"; text: string; sourceUrl?: string } | { kind: "image"; mediaType: "image/png" | "image/jpeg" | "image/webp"; data: string };
  language: "auto" | "he" | "en";
  analysis: Analysis;
  questions: TailorQuestion[];
  answers: Record<string, string>;
  documentId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Payment = {
  id: string;
  userId: string;
  /** A subscription plan, or "builder" for the one-time resume builder. */
  plan: PlanId | "builder";
  amountAgorot: number;
  status: "paid" | "refunded" | "failed";
  providerRef: string;
  createdAt: string;
};

/* ---------------- resume builder ---------------- */

export type ResumeTemplate = "classic" | "modern" | "minimal";

export type FollowUp = { question: string; answer: string };

export type BuilderRole = {
  title: string;
  organization: string;
  location: string;
  start: string;
  end: string;
  /** What the person did, in their own words. */
  description: string;
  followups: FollowUp[];
};

export type BuilderAnswers = {
  target: { role: string; field: string; seniority: string; language: "he" | "en" };
  personal: { fullName: string; phone: string; email: string; location: string; links: string };
  roles: BuilderRole[];
  education: EducationItem[];
  skills: string;
  languages: string;
  certifications: string;
  extra: string;
};

export type BuilderDraft = {
  id: string;
  userId: string;
  mode: "improve" | "scratch";
  answers: BuilderAnswers;
  /** Original resume text (improve mode). Facts may come from here or from answers. */
  sourceResumeText: string;
  /** Hebrew notes on what is weak in the original resume (improve mode). */
  diagnosis: string[];
  unlocked: boolean;
  resume: TailoredResume | null;
  /** Hebrew notes from the AI about the generated resume. */
  notes: string[];
  honestyFlags: HonestyFlag[];
  template: ResumeTemplate;
  createdAt: string;
  updatedAt: string;
};
