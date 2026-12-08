# CHANGELOG — JobFit AI Resume Tailor

All notable changes to this project will be documented in this file.

This changelog tracks product, technical, documentation, privacy, AI safety, and testing changes.

The format is organized by versions.

---

## Version Legend

### Added

New features, files, or capabilities.

### Changed

Updates or improvements to existing behavior.

### Fixed

Bug fixes or corrections.

### Documented

Product, technical, privacy, AI, or testing documentation.

### Planned

Future work not implemented yet.

---

## [V1.0-web] — Paid Website (web/)

### Added

- New `web/` Next.js app: Hebrew RTL landing page, pricing, FAQ, legal pages and accessibility statement, with visuals generated in Higgsfield.
- Phone login with SMS one-time codes, rate-limited.
- Free fit check (score + top 3 gaps), limited to one per phone and one per device, and 3 per network per day.
- Plans: 19.90 ₪ 7-day trial (once per phone), 49.90 ₪ monthly, 119 ₪ quarterly; fair-use quotas; one-click cancel.
- Claude tailoring with forced structured output; match score computed from the requirement list.
- Deterministic honesty check: numbers, employers, titles, institutions, skills and certifications must trace to the original resume; it re-runs after every edit.
- Resume editor, cover letter, ATS-friendly Word export with proper RTL, and PDF via print.
- Accessibility toolbar, keyboard support, screen-reader status messages.
- Demo mode for local runs; production guard that blocks demo login codes and demo payments.
- Unit tests for pricing, quotas, phone parsing and the honesty check.
- **Tailoring to the specific job, cheaper revisions and a $1 budget per resume (owner feedback).**
  - *Hebrew or English everywhere:* corrections, answers and revision requests can be written casually in either language; the engine translates them to the resume's language and writes them professionally.
  - *ATS keywords:* the analysis lists the posting's important keywords the resume lacks as quick yes/no checks (with an optional detail). Confirmed ones and keywords the resume already supports are given to the writer, and a final pass weaves any that were left out into existing lines. A title line under the name speaks the posting's language when it is truthful.
  - *Requirement coverage:* the writer goes through every requirement, must-haves first, shows each supported one in the posting's words and presents adjacent experience in the posting's terms without claiming the missing domain; a degree in a required field is named in the profile.
  - *Order and layout:* the current role comes first, then by date (never by relevance). Key-figure boxes appear only for real numeric achievements (at least two). Skills are one per line by default, or one line on request.
  - *Revisions:* a fast planner classifies each request first: a targeted edit (only the lines named change), a design change, a full rewrite only when needed, or one clarifying question when the request is unclear (nothing is charged for a rewrite). Starter chips guide the request.
  - *Budget:* AI cost is metered per resume (analysis, writing, revisions, shortening, cover letter); past $1 the AI actions stop with a clear message and manual editing stays free.
  - Keywords the resume supports in substance (worded differently) are woven in too, not only exact matches; the keyword list keeps the posting's script. A key-figure box with a number the candidate never gave (e.g. a counted "3 regions") is dropped.
  - Eval: a fictional pharma product-manager case (life sciences graduate with consumer-product management): keyword checks for the gaps, current role first, a truthful title line, the degree in the profile, ATS keywords rising, no pharma experience claimed, no flags; revision planner checks for design, a targeted edit and a clarifying question.
- **Focused skills, no high school next to a degree, one page that really works (owner feedback).**
  - Skills: one section of 4-6 skills chosen for the job (no separate personal or tools lists), capped in code. Extra skills are no longer put back automatically (an exception to "never delete", at the owner's request); the change list says which skills were chosen. Up to 6 can be chosen on the skills step.
  - Education: with an academic degree, high school and matriculation are pre-marked for removal on the details step (the candidate can keep them); a program merged into its degree counts as kept, so it is not added back as a separate entry.
  - One page: the shortening has hard limits (profile about 60 words, main role 6 bullets, others 3, older roles 1) and up to three rounds; the "shorten to one page" button also drops high school next to a degree. On the resume that did not fit, the sidebar estimate drops from 332mm to 206mm.
  - Key figures show the number only ("150", not "about 150").
  - Header menu: "התאמה למשרה" (the free check for visitors, a new tailoring for members); footer link too.
  - The writer never computes a number from the candidate's figures ("from 45 to 30 days" stays that, never "by 15 days"); one entry per skill regardless of word order; an item that packs two skills is split.
  - Eval: a fictional long resume must fit one page with no role or number lost (sidebar 332mm to 228mm, main 299mm to 260mm); skills 4-6 in one list; no high school next to a degree. Real Claude: 61/62 in the full run (the miss was a computed number, now fixed), then 51/51 on the writing checks.
- **Resume guidelines from the owner: concise one-page writing, removal rubric, ATS keywords, new layout.**
  - *Free scan:* no promised score. The headline names the requirements the candidate has but the resume does not show today; a second number shows the share of the posting's ATS keywords found in the resume. The document shows the keyword match before and after writing (compared only when the resume is in the posting's language).
  - *Details step rubric:* the engine recommends what is worth removing (a matriculation certificate next to a degree, generic skills, unrelated old courses) and flags details that may be out of date ("student", a past graduation year). The candidate chooses: keep, change (keep and edit) or remove. Nothing is removed unless chosen.
  - *Writing:* one page always; decide what matters most (posting, role expectations, background) and say it in the fewest words. Five-sentence profile without employer names or an objective; achievements first with verbs that match the real ownership; each number once per role; specific names kept; the posting's keywords for real experience so every central requirement gets a line; honors under each degree; related programs inside their degree; key figures as boxes under the main role; a one-sentence unique detail. Personal qualities appear only when the candidate approved them on the skills step.
  - *More machine-looking marks removed:* Hebrew maqaf and gershayim, middle dots as separators, bullets opening with "Label:", long or medium dashes in dates (now "2022 - 2025"); natural-translation examples from the guidelines.
  - *Layout:* sidebar about 31%, title and dates on opposite sides, company in the accent color with a short description, key-figure boxes, honors in the accent color, skills as short lines under sub-headings (professional, personal, tools), dates always left to right, text never below about 9pt.
  - *One page:* a length model fitted to real renders (within about 10mm) triggers automatic shortening, fewer words and never fewer facts, after writing, revisions and building; a "shorten to one page" button appears after manual edits.
  - *Files:* the PDF and Word names and the PDF title match the name on the resume (e.g. Stefany_Tzukerman_Cohen_CV_EN).
  - *Builder:* searches the web for what recruiters look for in the target role.
  - Real-Claude evaluation with the guidelines checklist: 54/56 in the full run; the two misses were the test not counting a topic offered in "what else to add", fixed and rerun (10/10).
- **One language, smart translation, human style, calm honesty notes, score after writing (owner feedback).**
  - *One language only:* when the resume is written in another language than the original, the confirmed details (and the skills the candidate approved or typed) are first adapted to that language by a bilingual resume writer: established terms, official names (e.g. Bar-Ilan University), sentences rewritten to read naturally, no facts added or dropped. The writer and the "never delete" check then work in one language, so nothing comes back in the original language or twice. A final check adapts any Hebrew left in an English resume, including the name. Skills to approve are offered in the resume's language, and a language is never listed as a skill.
  - *Human style:* new writing rules for every resume text, revision, built resume and cover letter: no "~", ";", long dashes or arrows, natural connected sentences, no clichés, consistent bullets. A deterministic last pass removes these marks and the comma before ו in Hebrew.
  - *Honesty notes:* "1,000" and "1000" are the same number; the details the candidate confirmed (and their adaptation, if it adds no number) count as their facts. The notes are now one calm, collapsible line instead of a red list. The "AI draft" reminder stays.
  - *Score after writing:* the written resume is checked against the same requirements after writing and after each revision round, with the same evidence rules, and shown as "rose from X to Y". It rises only for what the resume now really shows (it never shows lower than before, since every fact is kept).
  - The writing steps live in one shared function (`tailor-pipeline.ts`), used by the site and by the real-Claude evaluation, which now also writes a Hebrew resume in English and checks: no Hebrew left, no duplicates, official names, four language levels, no flags and no machine-looking marks (22/22).
- **Job links (fix).** LinkedIn often refuses requests from cloud servers (status 429 or 999), so a link that worked before could fail. LinkedIn links are now read through LinkedIn's public job page for logged-out visitors, with one retry after a short pause; other sites are read from their structured job data (schema.org JobPosting) when present; requests use regular browser headers. If LinkedIn still blocks, the message explains how to paste the text or upload a screenshot. Tested from a cloud server with a real LinkedIn link.
- **Resume engine v2 (owner, from user feedback).**
  - *Check your details first:* before writing, the candidate sees every detail we read from the resume (each role's title, workplace, dates, scope/hours and lines; each study's degree, institution, status and years; skills, languages, certifications, contact details) and marks each one correct or wrong. Wrong opens a field for the correct value (empty = remove), and the writer uses the corrections over the original (e.g. "student" corrected to a permanent role, a degree now completed). Read by a new Haiku call (`runExtractProfile`) in parallel with the analysis.
  - *"What else is worth adding" column* next to the questions: experience, achievements, tools and certifications employers look for in the role. "I have this" opens a short answer that the writer uses; nothing is added otherwise.
  - *Skills step:* skills matched to the role are shown before writing. Ones the resume's experience shows are pre-selected; typical-for-the-role ones are marked "only if true" and not selected. The candidate can reword, untick or add. The engine may add a few more the facts clearly show and lists them in "what we changed".
  - *Never delete:* every role, study, skill, language and certification the candidate wrote stays. A deterministic check puts back anything the writer dropped (a less relevant role as one line), except what the candidate marked as wrong or asked to remove.
  - *Expand or compress by relevance:* the analysis plans which parts to expand (detail, scope, results) and which to keep to one factual line, from the posting, the role research and a live web search (up to 3 searches with Claude's web search tool; falls back to no search if unavailable; web pages are treated as data).
  - *Language levels:* only four, in Hebrew and English: שפת אם / שוטפת / מקצועית / בסיסית and Native / Fluent / Professional / Basic. Other wordings ("Very High Level", "רמה גבוהה") are mapped automatically, also in the builder and in revisions.
  - *Revision rounds:* after the first version, the candidate writes in their own words what is wrong or missing and the engine updates the resume (tailored documents and built resumes). Repeatable, does not use a credit, rate-limited to 20 per hour. The request becomes part of the honesty source and is logged in "what we changed".
  - *Full manual editing:* every field is editable, including scope, study status, each link, each skill and certification as its own row, languages with a 4-level menu, and moving entries up or down.
  - *Design:* six color themes (blue, green and gold, burgundy, charcoal, teal, light) and four fonts with Hebrew and Latin (Heebo, Rubik, Assistant, Frank Ruhl Libre), with live preview; saved with the resume and used in the PDF. The sidebar is wider (36%) and each contact line shrinks to stay on one line (long emails included). The builder chooses the design after the resume is written, next to the preview.
  - Owner dashboard: web searches are included in the AI cost ($10 per 1,000); new actions are labeled.
  - Tests: unit tests for language levels, corrections and the never-delete rule; the offline mock now simulates web search with a paused turn; the end-to-end flows cover the three review steps, revisions, design and one-line contact details in all four fonts; the real-Claude evaluation has a new section for these behaviors.
- **Full copy review (owner).** No "one per phone number" in public copy (says "per user" / "for new members"); sentences left awkward by the comma removal rewritten; "ודאו" (verify) restored as "בדקו"; no "within a minute" promise for the tailored resume (the questions step takes longer); privacy wording that changed meaning fixed; login note says "no marketing messages" instead of "used for login only".
- **Design and copy pass (owner).** One font family across the site (Heebo; the serif display font was removed), headings without trailing commas or periods, no comma before "ו" anywhere in the site copy (the AI follows the same rule), "price includes VAT" replaced with "final price" (exempt dealer). FAQ: ATS answer covers Word and PDF; data answer mentions 180-day deletion; honesty answer covers the candidate's answers.
- **Cancellation policy (owner).** Cancelling ends access to paid features immediately and stops future charges; a refund for the current period is possible only if the site was not used in that period. Updated in the account page, cancel confirmation, checkout note, FAQ and terms. `setCancelAtPeriodEnd` replaced by `cancelSubscriptionNow`.
- **Owner dashboard `/admin`** (only for numbers in `ADMIN_PHONES`; anyone else gets 404): key numbers for 7/30/90 days, conversion funnel (visited, signed up, free check, trial, paid) with step-to-step rates, a daily table, real AI cost by action, latest users with phone search, and a tool to allow one more free check for a phone number. Linked from the account page for owners.
- **Privacy-friendly page-view counting**: funnel pages report a view to our own server (`/api/ping`); the visitor is a one-way key of the device cookie, bots and headless browsers are skipped, no third-party scripts. Kept 400 days.
- **Real AI cost**: every Claude call records its model, purpose and token counts (`ai_usage`), priced from Anthropic's list prices. New tables in migration `web/supabase/migrations/2026-11-26_analytics.sql`.
- Score calibration (owner): someone already in the same profession scores at least 30 (e.g. a recruiter with 3 years applying for HR manager asking 5 gets ~30, not 20); the seniority factor is milder (one level below 0.95, far below 0.85). The free check and the analysis now show "you already have experience in X of Y requirements", and the AI explains a years gap plainly while pointing to the required topics the candidate already handles.
- Skills the resume and answers do not support are removed from the skills list automatically and offered as "add only if true" (tailoring) or mentioned in the notes (builder).
- Stability: the free check runs three independent Haiku assessments in parallel and keeps the middle one; the full analysis is requested again when it comes back incomplete (too little research, no questions, placeholder text); clearer rule for "years required" (met / two thirds = partial / less = missing); Hebrew prefix matching fixed in the honesty and evidence checks ("והשמה" matches "השמה").
- Tuning from the first real-Claude evaluation: the seniority factor is milder (missing years are usually also a core requirement, so it no longer double-punishes); the writer may not compute totals the resume does not state (e.g. "7+ years"); the honesty check accepts other Hebrew forms of the same word (רווחה / רווחת), cutting false flags on professional rewording.
- Fix: removed `temperature` from AI requests. Claude 5.5 models reject it ("Extra inputs are not permitted"), which broke the free fit check after the score v2 release. The mock API now rejects it too.
- **Match score v2 (reliability).** The AI no longer drifts to a middle score: it assesses each requirement with a kind (core / skill / credential / soft) and an exact quote from the resume; quotes not found in the resume are discarded and the status lowered. The score is computed in code: core requirements weigh most, "partial" is worth 40%, soft skills little, a missing core must-have caps the score (55, or 35 for two), a missing required credential caps at 60, and role alignment (same / adjacent / transferable / unrelated) and seniority gap adjust it. The same rubric is used by the free check and the full analysis.
- **Research and questions before writing.** Tailoring is now two steps: (1) `/api/tailor` analyzes the fit and researches what employers look for in this role and similar roles beyond the ad (e.g. for HR manager: business partnering, HR metrics/ROI, people management), shows it on a new review page `/app/new/[id]`, and asks the candidate 3-7 targeted questions; (2) `/api/tailor/[id]/generate` writes the resume using the analysis and the candidate's answers. Answers are short, casual notes: the engine owns the wording, turns the facts into polished, job-tailored resume language and never pastes them (checked by the eval); it never inflates scope or adds numbers. Answers are part of the honesty-check source. A credit is used only in step 2, once per analysis. New table `tailor_sessions` (migration `web/supabase/migrations/2026-11-24_tailor_sessions.sql`).
- **Quality evaluation.** `web/eval` holds fictional resumes and jobs with expected score bands and an HR case; `npm run eval` measures separation, stability, band accuracy, role research, use of answers and invented facts against the real API. GitHub workflow "Quality evaluation" runs it (secret `ANTHROPIC_API_KEY`) on a push to `run-eval` or by hand, and saves the report to the `eval-results` branch.
- **Privacy.** Data past its retention is deleted automatically once a day (documents and built resumes 180 days after the last update, tailoring sessions after 7 days, expired login codes, old rate-limit counters). Phone numbers and IPs in the free-scan list and in rate-limit keys are stored as keyed hashes (`PHONE_HASH_SECRET`, falling back to `SESSION_SECRET`); older rows are converted on first use. Privacy policy and accessibility statement updated; PDFs are generated tagged.
- Free fit check limits temporarily turned off at the owner's request (`config.freeScanLimits = false`): anyone can run the free check again, with a safety cap of 10 per user per day. Set it back to `true` to restore one per phone/device and 3 per network a day.
- "Download PDF" now downloads a ready A4 file made on the server (headless Chromium via `@sparticuz/chromium` + `puppeteer-core`), instead of opening the browser print dialog. New routes `/api/builder/[id]/pdf` and `/api/documents/[id]/pdf` (owner only, rate-limited). Resumes up to ~25% too long are shrunk evenly to fit one page (min 80%); longer ones run onto full extra pages with the sidebar color to the bottom. The print page stays available as a fallback, with a note to choose A4 paper.
- Resume layout redesigned to the current Israeli market standard: two columns with a colored sidebar (name, contact, education, skills, tools, certifications, languages) and a main column ("על עצמי", experience, a separate military service section). No job title under the name. Three color themes (classic blue, modern green, light minimal). AI writing rules tightened for short, scannable, one-page resumes (bullet limits per role, 2-3 sentence profile). Word export keeps a single ATS-friendly column with the same sections.
- Fixed AI-400 on resume generation and tailoring: Claude Sonnet 5.5 rejects forced tool use, so calls to it now use tool_choice "auto" with strict tools (additionalProperties: false everywhere), an explicit "answer via the tool" instruction, one retry if it answers in text, and up-front thinking off ("between_tools"). Haiku 5.5 keeps forced tool use. Verified end to end against a mock API that enforces the documented rules.
- Claude API failures now show a short code on screen (AI-401, AI-404, AI-429, AI-CREDIT, AI-SPEND, AI-TIMEOUT…) and log full details; truncated answers are detected; output token budgets lowered to realistic sizes (tailor 8k, builder 7k) so new low-tier API accounts aren't rate-limited up front.
- Resume builder (one-time product, 49 ₪): improve an existing resume or build from scratch through a 6-step interview with AI follow-up questions per role; free interview, payment unlocks generation; 3 single-column ATS-friendly templates (classic, modern, minimal); editing, Word and PDF export; honesty check against the person's own answers; one-click bridge to job tailoring. New `builder_drafts` table.
- Free-scan results redesigned to convert, honestly: second-person coaching tone, strengths first, potential score after rewording (only gaps that are a wording problem count, never missing experience), one real resume line shown before/after (rejected automatically if it adds numbers or isn't copied from the resume), gaps tagged "fixable by wording" vs "missing", stronger call to action.
- Optional `PREVIEW_PASSWORD` site-wide password for private preview deployments.
- AI review warning on every tailored draft in the web editor (per the project AI safety rules). It is shown on screen, not inside the exported file the candidate sends.

### Planned

- Real Israeli payment processor (needs a registered business).
- Israeli SMS gateway.
- Renewal reminders by SMS or email.

---

## [Unreleased]
### Added

- Added optional Claude client loading so the non-AI flow can still work if the Anthropic SDK is missing.
- Added first AI output safety validator.
- Added automatic safety review section to Claude-generated Word output.
- Added AI safety test cases document.
- Added Claude safety test runner with synthetic resume and job inputs.
- Added tests for missing skills, fake metrics, prompt injection, missing certifications, and overstated leadership.
- Added initial Streamlit user interface for resume upload, job input, analysis results, and Word report downloads.
### Planned

* Add AI-powered resume rewrite.
* Add AI semantic match analysis.
* Add `.env` support for API keys.
* Add user consent notice before AI processing.
* Add stronger error handling.
* Add Streamlit user interface.
* Add automated tests.
* Add resume path input instead of hardcoded resume path.
* Add better OCR quality warnings.
* Add better Word formatting for tailored resume output.

---

## [V0.7] — Documentation Foundation

### Documented

Created the core product and project documentation:

* `docs/PRD.md`
* `docs/ROADMAP.md`
* `docs/USER_STORIES.md`
* `docs/TECHNICAL_DESIGN.md`
* `docs/AI_POLICY.md`
* `docs/DATA_PRIVACY.md`
* `docs/TEST_PLAN.md`
* `docs/CHANGELOG.md`

### Purpose

This documentation phase was added to make sure the project is developed like a real AI product, not only as a coding exercise.

The documentation now covers:

* Product requirements
* Product roadmap
* User stories
* Technical architecture
* AI safety rules
* Data privacy rules
* Testing strategy
* Change tracking

### Status

Completed.

---

## [V0.6] — Tailored Resume Draft Export

### Added

* Template-based tailored resume draft generation.
* Tailoring plan based on match analysis.
* Tailored resume export as TXT.
* Tailored resume export as Word document.

### Added Files / Updated Files

* `src/resume_tailor.py`
* `src/output_writer.py`
* `app.py`

### Product Value

The user can now receive a first draft or structured direction for tailoring the resume to the job posting.

### Limitations

* The tailored resume draft is not yet fully AI-generated.
* The draft is template-based.
* The user must manually review and edit the output.
* Missing items must be added only if true.

### Status

Completed as a basic version.

---

## [V0.5] — Report Generation and Word Export

### Added

* Candidate fit report.
* Fit score display.
* Fit level.
* Recommendation.
* Matched concepts.
* Missing or weak concepts.
* Resume improvement tips.
* TXT report export.
* Word report export.

### Added Files / Updated Files

* `src/report_generator.py`
* `src/output_writer.py`
* `app.py`

### Product Value

The system now produces candidate-facing output instead of only terminal/debug information.

### Status

Completed.

---

## [V0.4] — Concept-Based Match Analysis

### Added

* Basic match analysis between resume text and job requirements.
* Keyword extraction.
* Stopword filtering.
* Concept group matching.
* Hebrew-English concept support.

### Concept Groups Added

* Product management
* Project management
* Data and analytics
* AI and automation
* Security and cyber
* Technical systems
* Stakeholder management
* Business operations
* HR and people processes
* Management and leadership

### Added Files / Updated Files

* `src/analyzer.py`

### Product Value

The user can receive a basic fit score and understand which areas match or are missing.

### Limitations

* This is not full semantic AI analysis.
* Matching is still based on keywords and concept groups.
* Future versions should use AI for deeper analysis.

### Status

Completed as a baseline version.

---

## [V0.3] — Job Posting Extraction

### Added

* Job posting reading from URL.
* Job posting reading from image or screenshot.
* OCR support using Tesseract.
* Support for PNG, JPG, JPEG, and WEBP image files.
* Relevant job section extraction.
* Noise filtering for job webpages and screenshots.

### Added Files / Updated Files

* `src/job_reader.py`
* `requirements.txt`

### Product Value

The user can provide a job posting either as a link or as a screenshot.

This makes the product usable for job platforms that block URL reading or require login.

### Limitations

* OCR quality depends on screenshot quality.
* Some websites may block automated reading.
* Some job pages load content dynamically and may not be readable through simple URL extraction.

### Status

Completed partially.

---

## [V0.2] — Resume Reading and Text Cleaning

### Added

* Resume reading from PDF.
* Resume reading from DOCX.
* Improved PDF extraction using PyMuPDF.
* Fallback PDF extraction using pypdf.
* Text cleaning.
* Extra space removal.
* Blank line cleanup.
* Basic character-by-character extraction cleanup.

### Added Files / Updated Files

* `src/resume_reader.py`
* `src/text_cleaner.py`
* `requirements.txt`

### Product Value

The system can read real resume files and prepare their text for analysis.

### Limitations

* Designed PDFs may still extract text in a poor order.
* Multi-column resumes may not preserve structure perfectly.
* Scanned resumes may require OCR in a future version.

### Status

Completed partially.

---

## [V0.1] — Project Setup

### Added

* Python project structure.
* Virtual environment.
* Git repository.
* GitHub connection.
* `.gitignore`.
* `requirements.txt`.
* Local data folders.
* Local output folder.
* Basic `app.py`.

### Project Structure Added

```text
app.py
requirements.txt
.gitignore

data/
  resumes/
  job_posts/

output/

src/
```

### Product Value

No direct user-facing value yet.

This version created the technical foundation for the product.

### Status

Completed.

---

## [V0.0] — Product Idea

### Added

Initial product concept:

JobFit AI Resume Tailor helps candidates compare their resume to a specific job posting and generate safe, honest resume tailoring recommendations.

### Core Product Principle

The product may help the candidate present their real background better.

The product must not invent false experience, skills, education, tools, companies, numbers, or achievements.

### Status

Defined.

---

## Current MVP Status

The current MVP can:

* Read a resume file.
* Read a job posting from URL.
* Read a job posting from screenshot.
* Extract and clean text.
* Analyze basic fit.
* Generate a fit report.
* Generate tailoring recommendations.
* Export reports to TXT and Word.
* Export a basic tailored resume draft to TXT and Word.
* Protect private files using `.gitignore`.

The current MVP cannot yet:

* Use a real AI model.
* Generate a fully AI-written resume rewrite.
* Run through a user interface.
* Run automated tests.
* Deploy to the cloud.
* Preserve the original resume design.
* Guarantee perfect extraction or match accuracy.

---

## Next Recommended Version

## [V0.8] — AI Integration Preparation

### Planned

* Add `.env` support.
* Add AI API key handling.
* Add AI client module.
* Add user notice before AI processing.
* Add prompt template based on `AI_POLICY.md`.
* Add AI output saved to Word.
* Add AI safety checks.

### Required Documents Before Implementation

* `AI_POLICY.md`
* `DATA_PRIVACY.md`
* `TEST_PLAN.md`

### Status

Ready to start after documentation review.

---

## Changelog Maintenance Rules

Before each commit, check whether the changelog should be updated.

The changelog should be updated when:

* A new feature is added.
* A bug is fixed.
* A major file is created.
* A document is added.
* AI behavior changes.
* Privacy behavior changes.
* Output format changes.
* User flow changes.
* A version milestone is completed.

Each entry should explain:

1. What changed.
2. Why it matters.
3. What files were affected when relevant.
4. What limitations remain.
