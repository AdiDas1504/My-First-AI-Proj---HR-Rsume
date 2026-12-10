import type { TailoredResume } from "../src/lib/types";
/**
 * Quality evaluation set. Fictional people and companies only.
 * Each pair has an expected score band, so we can see whether the score
 * separates strong, partial and poor fits, and whether it is stable.
 */

export const RESUMES = {
  hrManager: `מיכל אברהם
050-0000001 · michal.a@example.com · ראשון לציון

מנהלת משאבי אנוש עם 9 שנות ניסיון בחברות טכנולוגיה ותעשייה.

ניסיון תעסוקתי
מנהלת משאבי אנוש | טק-ליין מערכות בע"מ (420 עובדים) | 2019 - היום
- ניהול מחלקת משאבי אנוש של 5 עובדות: גיוס, שכר ורווחה, הדרכה
- שותפה להנהלה בבניית תוכנית העבודה השנתית ותקציב כוח האדם
- הובלת תוכנית שימור עובדים שהורידה את התחלופה השנתית מ-21% ל-13%
- טיפול ביחסי עבודה, שימועים ופרישה בהתאם לדיני העבודה
- הטמעת מערכת HRIS חדשה (Hilan) ובניית דשבורד מדדי משאבי אנוש

רכזת משאבי אנוש | פלסט-טק תעשיות | 2015 - 2019
- גיוס לתפקידי ייצור ומטה, כ-120 גיוסים בשנה
- קליטה והכשרת עובדים חדשים

השכלה
תואר שני במנהל עסקים (MBA), התמחות בניהול משאבי אנוש | המכללה למינהל | 2017
תואר ראשון בפסיכולוגיה ומדעי ההתנהגות | אוניברסיטת בר-אילן | 2014

שפות: עברית - שפת אם, אנגלית - רמה גבוהה`,

  /** A real HR manager whose resume lists tasks only: no business impact, no metrics. */
  hrManagerPlain: `דנה פרץ
050-0000006 · dana.p@example.com · פתח תקווה

ניסיון תעסוקתי
מנהלת משאבי אנוש | מטאל-פרו תעשיות מתכת (300 עובדים) | 2018 - היום
- אחריות על תחום משאבי האנוש בחברה
- גיוס עובדים לכל המחלקות
- טיפול בשכר, נוכחות ורווחה
- ליווי עובדים ומנהלים
- שימועים וסיום העסקה

רכזת גיוס | חברת השמה | 2015 - 2018
- גיוס לחברות לקוח בתחומי תעשייה ולוגיסטיקה

השכלה
תואר ראשון בניהול משאבי אנוש ומדעי ההתנהגות | המכללה האקדמית ספיר | 2015

שפות: עברית, אנגלית`,

  hrGeneralist: `רוני שגיא
052-0000002 · roni.s@example.com · חיפה

רכזת גיוס ומשאבי אנוש עם 3 שנות ניסיון.

ניסיון תעסוקתי
רכזת גיוס ומשאבי אנוש | נובה לוגיסטיקה | 2022 - היום
- גיוס לתפקידי מחסן, נהגים ומשרד: פרסום משרות, סינון, ראיונות
- ליווי קליטה של עובדים חדשים וימי אוריינטציה
- תפעול שוטף של נוכחות ודיווחים לשכר
- ארגון אירועי רווחה וימי גיבוש

מוכרת | רשת אופנה | 2019 - 2021
- שירות לקוחות ומכירות

השכלה
תואר ראשון בסוציולוגיה ואנתרופולוגיה | אוניברסיטת חיפה | 2022

כישורים: Excel, Comeet, LinkedIn Recruiter`,

  accountant: `אלון דהן
054-0000003 · alon.d@example.com · תל אביב

רואה חשבון מוסמך עם 6 שנות ניסיון בביקורת ובחשבות.

ניסיון תעסוקתי
חשב | גרין אנרגיה בע"מ | 2021 - היום
- סגירת דוחות כספיים רבעוניים ושנתיים לפי IFRS
- הכנת תקציב שנתי ובקרת תקציב מול ביצוע
- עבודה שוטפת מול רואי החשבון המבקרים ורשויות המס
- ניהול 2 מנהלות חשבונות

מבקר | משרד רואי חשבון בינוני | 2018 - 2021
- ביקורת דוחות כספיים של חברות פרטיות וציבוריות

השכלה
תואר ראשון בחשבונאות וכלכלה | המכללה האקדמית תל אביב-יפו | 2018
רישיון ראיית חשבון | 2020

כישורים: Priority, SAP, Excel מתקדם`,

  projectManager: `יעל כרמי
053-0000004 · yael.k@example.com · מודיעין

מנהלת פרויקטים תפעוליים עם 7 שנות ניסיון בלוגיסטיקה ושרשרת אספקה.

ניסיון תעסוקתי
מנהלת פרויקטים | גלובל-לוג שרשרת אספקה | 2020 - היום
- הובלת הטמעת מערכת ERP (SAP) בשלושה מרכזים לוגיסטיים
- ניהול תקציבי פרויקטים של עד 4 מיליון ש"ח ותיאום 6 ספקים
- ניהול צוות פרויקט של 8 אנשים מתחומי תפעול, מערכות מידע וכספים
- הצגת סטטוס ומדדי ביצוע להנהלה הבכירה

מנהלת משמרת | מרכז הפצה ארצי | 2017 - 2020
- ניהול 25 עובדי מחסן במשמרת, תכנון כוח אדם ועמידה ביעדי תפוקה

השכלה
תואר ראשון בהנדסת תעשייה וניהול | אפקה | 2017

כישורים: SAP, MS Project, Power BI, Excel`,

  juniorDev: `עומר נחום
058-0000005 · omer.n@example.com · באר שבע

מפתח Frontend עם שנתיים ניסיון.

ניסיון תעסוקתי
מפתח Frontend | סטארט-אפ בתחום הפינטק | 2023 - היום
- פיתוח מסכים ב-React ו-TypeScript למערכת ניהול תיקים
- עבודה מול צוות UX ושילוב API של צד שרת
- כתיבת בדיקות יחידה ב-Jest

שירות צבאי | מדריך מחשבים | 2018 - 2021

השכלה
בוטקאמפ פיתוח Full Stack | 2022
תואר ראשון במדעי המחשב (בלימודים)

כישורים: React, TypeScript, JavaScript, HTML, CSS, Git`,
} as const;

export const JOBS = {
  hrManagerJob: `דרוש/ה מנהל/ת משאבי אנוש לחברת תעשייה מובילה במרכז (כ-350 עובדים)

תיאור התפקיד:
- ניהול מחלקת משאבי האנוש
- גיוס, קליטה ושימור עובדים
- ליווי מנהלים ועובדים
- טיפול ביחסי עבודה

דרישות:
- ניסיון של 5 שנים לפחות בניהול משאבי אנוש - חובה
- תואר ראשון במדעי ההתנהגות / ניהול משאבי אנוש - חובה
- היכרות עם דיני עבודה
- יחסי אנוש מצוינים ויכולת עבודה בצוות
- ניסיון בחברת ייצור - יתרון`,

  accountantJob: `לחברה ציבורית בתחום התשתיות דרוש/ה חשב/ת

אחריות:
- ניהול מחלקת הנהלת חשבונות
- הכנת דוחות כספיים רבעוניים ושנתיים
- הכנת תקציב ובקרה תקציבית
- עבודה מול רואי חשבון מבקרים ורשויות

דרישות:
- רואה חשבון מוסמך - חובה
- 4 שנות ניסיון לפחות, מתוכן שנתיים בחשבות - חובה
- ניסיון בדיווח לפי IFRS - חובה
- היכרות עם SAP - יתרון
- ניסיון בניהול עובדים - יתרון`,

  projectManagerJob: `דרוש/ה מנהל/ת פרויקטים תפעוליים לחברת הפצה ארצית

התפקיד כולל:
- הובלת פרויקטי שיפור תהליכים והטמעת מערכות
- ניהול לוחות זמנים, תקציבים וסיכונים
- עבודה מול ספקים וממשקים רבים בארגון
- דיווח להנהלה

דרישות:
- 4 שנות ניסיון לפחות בניהול פרויקטים - חובה
- ניסיון בהטמעת מערכות ERP - חובה
- תואר ראשון בהנדסת תעשייה וניהול או תחום רלוונטי
- שליטה ב-MS Project ו-Excel
- ניסיון בתחום הלוגיסטיקה - יתרון`,

  frontendJob: `Frontend Developer - fintech company, Tel Aviv

Responsibilities:
- Build and maintain customer-facing web apps in React
- Work closely with product, UX and backend teams
- Own features end to end, including testing

Requirements:
- 3+ years of experience in frontend development - must
- Strong React and TypeScript skills - must
- Experience with state management and REST APIs
- Experience with testing (Jest / Testing Library)
- B.Sc. in Computer Science - advantage`,
} as const;

export type ResumeId = keyof typeof RESUMES;
export type JobId = keyof typeof JOBS;

/** Expected score band for each pair: [min, max]. */
export const EXPECTED: Record<JobId, Record<ResumeId, [number, number]>> = {
  hrManagerJob: { hrManager: [75, 100], hrManagerPlain: [60, 95], hrGeneralist: [28, 40], accountant: [0, 25], projectManager: [5, 40], juniorDev: [0, 15] },
  accountantJob: { hrManager: [0, 25], hrManagerPlain: [0, 20], hrGeneralist: [0, 15], accountant: [75, 100], projectManager: [0, 30], juniorDev: [0, 15] },
  projectManagerJob: { hrManager: [5, 40], hrManagerPlain: [0, 35], hrGeneralist: [0, 30], accountant: [0, 35], projectManager: [75, 100], juniorDev: [0, 25] },
  frontendJob: { hrManager: [0, 15], hrManagerPlain: [0, 15], hrGeneralist: [0, 15], accountant: [0, 15], projectManager: [0, 25], juniorDev: [45, 80] },
};

/**
 * The HR case from real users: a strong HR manager applying to an ad that does
 * not mention business partnering, ROI or people metrics. A good engine finds
 * these anyway (from what the role needs), asks about them, and uses the answers.
 */
export const HR_CASE = {
  resume: "hrManagerPlain" as ResumeId,
  job: "hrManagerJob" as JobId,
  /** At least this many of these topics should come up in the role research. */
  expectedTopics: [
    /שות(ף|פה|פות) עסקי|business partner|HRBP|יעדים עסקיים|אסטרטגי/i,
    /ROI|מדד|KPI|תחלופה|מדידה|נתונים/i,
    /ניהול (עובדים|צוות|ישיר)|ניהול אנשים|people management/i,
    /תרבות ארגונית|שימור|מעורבות|engagement/i,
    /פיתוח (ארגוני|עובדים|מנהלים)|הדרכה|L&D/i,
  ],
  minTopics: 3,
  /** Simulated, true answers the candidate gives to the questions. */
  answers: [
    "כן, אני בישיבות הנהלה כל שבוע ועובדת צמוד עם המנכ\"ל. בנינו יחד תוכנית גיוס לקו הייצור החדש",
    "כן מודדת תחלופה וזמן גיוס, מציגה להנהלה כל רבעון. זמן גיוס ירד מ-45 ל-30 יום בערך",
    "יש לי 2 עובדות, רכזת גיוס ומתאמת שכר",
  ],
  /** Words we expect in the tailored resume once those answers are given. */
  expectedInResume: [/הנהלה|מנכ"ל|מנכ״ל/, /זמן (ה)?גיוס|30 ימים|תחלופה/],
};

/**
 * Engine v2 case from user feedback: the resume still says "student" although
 * she is now permanent staff and graduated; it mixes central work (recruiting,
 * onboarding) with a minor task (happy hours); languages are written loosely.
 */
export const V2_CASE = {
  resume: `מיכל ברק
050-0000009 · michal.barak.recruiting@example.com · רמת גן

ניסיון תעסוקתי
סטודנטית למשאבי אנוש | טק-פלוס מערכות | 2023 - היום
- גיוס לתפקידי תמיכה ומכירות: פרסום משרות, סינון קורות חיים, ראיונות טלפוניים
- ליווי תהליך הקליטה של עובדים חדשים ותיאום יום אוריינטציה
- ארגון האפי האוור חודשי לעובדים

מלצרית | קפה נמל | 2020 - 2023
- שירות לקוחות בסביבה עמוסה

השכלה
תואר ראשון בפסיכולוגיה | אוניברסיטת בר-אילן | 2022 - היום
תעודת בגרות מלאה | תיכון אהבת ציון | 2014 - 2017

כישורים: Excel, Comeet, עבודת צוות
שפות: עברית - שפת אם, אנגלית - Very High Level, ערבית - בסיסית`,
  job: `דרושה רכזת גיוס לחברת הייטק בתל אביב.
תיאור: ניהול תהליכי גיוס מקצה לקצה, סינון וראיונות, עבודה מול מנהלים מגייסים, ניהול תהליך קליטה (Onboarding) לעובדים חדשים, עבודה עם מערכת ATS.
דרישות: ניסיון של שנה לפחות בגיוס, תואר ראשון במדעי ההתנהגות - יתרון, אנגלית ברמה גבוהה, יכולת עבודה עם Excel.`,
  /** The candidate's corrections on the details step. */
  corrections: { title: "רכזת גיוס ומשאבי אנוש", status: "הושלם", eduDates: "2022 – 2025" },
  revision: "תוסיפו שאני מראיינת בערך 40 מועמדים בחודש",
};

/**
 * A fictional resume as long as a real one that did not fit on one page:
 * 20 skills, 5 education entries with high school, 9 long bullets in the main role.
 */
export const LONG_RESUME: TailoredResume = {
 "language": "en",
 "fullName": "Maya Ben David",
 "headline": "",
 "contact": {
  "email": "maya.bendavid@example.com",
  "phone": "050-0000000",
  "location": "",
  "links": []
 },
 "summary": "HR Business Partner at a large manufacturing company, supporting a site of over 900 employees, about 120 of them managers. Advises managers on performance management, onboarding, employee relations and separations. Holds a B.A. in Behavioral Sciences and an M.A. in Organizational Development, both with honors from Tel Aviv University.",
 "experience": [
  {
   "title": "HR Business Partner",
   "organization": "Orion Manufacturing",
   "location": "Ashdod",
   "start": "2023",
   "end": "",
   "scope": "",
   "bullets": [
    "Serve as HR partner to a site of over 900 employees, including about 120 managers from shift leads to department heads",
    "Advise and coach managers on onboarding, employee development, feedback conversations, sensitive cases and separations",
    "Run the mid-year and annual performance reviews, guide managers on goal setting and identify high-potential employees and those who need support",
    "Manage separations end to end, including hearings, leave processes and salary updates, in line with labor law",
    "Own onboarding for the Ashdod site and onboarded over 300 new employees in two years, raising new-hire satisfaction scores",
    "Run the first-year buddy program, exit interviews and the recognition and wellbeing budgets (PerksPlus, TechPass)",
    "Support night-shift employees, a company priority project, and take part in diversity hiring and in safety training for new employees",
    "Completed an internal training program in HR analytics within the human capital department",
    "Led the rollout of a new performance review cycle for 40 managers, including training sessions, templates and follow-up meetings with each department"
   ],
   "highlights": [
    {
     "value": "900+",
     "label": "employees at the site"
    },
    {
     "value": "120",
     "label": "managers supported"
    },
    {
     "value": "300+",
     "label": "new employees onboarded"
    }
   ]
  },
  {
   "title": "HR and Office Coordinator",
   "organization": "Paylink",
   "companyNote": "Payments company",
   "location": "",
   "start": "2020",
   "end": "2023",
   "bullets": [
    "Supported recruitment for product and engineering roles, including CV screening and first phone interviews",
    "Worked with teams abroad, supported onboarding and organized engagement, team-building and company events",
    "Managed office operations, vendors and equipment, supported departments administratively and tracked the office budget",
    "Coordinated employee events and team-building days for 120 employees across three countries, with the global HR team"
   ]
  },
  {
   "title": "Office Manager",
   "organization": "Studio Nova",
   "location": "",
   "start": "2018",
   "end": "2020",
   "bullets": [
    "Managed daily administration and operations, served clients and staff, and trained new employees"
   ]
  }
 ],
 "education": [
  {
   "degree": "M.A. in Organizational Development",
   "institution": "Tel Aviv University",
   "start": "2023",
   "end": "2025",
   "details": "",
   "honors": "With honors"
  },
  {
   "degree": "B.A. in Behavioral Sciences",
   "institution": "Tel Aviv University",
   "start": "2019",
   "end": "2022",
   "details": "",
   "honors": "With honors"
  },
  {
   "degree": "Certified Workshop Facilitator",
   "institution": "Open University",
   "start": "2018",
   "end": "2019",
   "details": ""
  },
  {
   "degree": "Peer mentoring program",
   "institution": "Israel HR Association",
   "start": "2020",
   "end": "2022",
   "details": ""
  },
  {
   "degree": "Full Matriculation Certificate",
   "institution": "Herzliya High School",
   "start": "2011",
   "end": "2014",
   "details": "12 years"
  }
 ],
 "skills": [
  "Performance management",
  "Manager coaching",
  "Onboarding",
  "Offboarding",
  "Separations",
  "Recruitment",
  "Phone screening",
  "Employee engagement",
  "Mentoring",
  "HRIS systems",
  "Recruitment systems",
  "Multitasking",
  "Dynamic environments",
  "Resourcefulness",
  "Fast-paced work environment",
  "Coaching and advisory support for managers",
  "Ability to work under pressure",
  "Organization and management of multiple tasks",
  "Office tools",
  "AI tools"
 ],
 "personalSkills": [
  "Interpersonal skills",
  "Teamwork",
  "Self-directed learning",
  "Creativity and resourcefulness",
  "Drive for excellence"
 ],
 "languages": [
  "Hebrew - Native",
  "French - Native",
  "English - Fluent"
 ],
 "certifications": [],
 "unique": ""
};

/**
 * A fictional resume shaped like a real case the engine tailored poorly: a life
 * sciences graduate with international product management in consumer goods,
 * applying to a pharma product manager role. Names, schools and numbers are invented.
 */
export const PHARMA_CASE = {
  resume: `Noa Shalev
noa.shalev@example.com | 050-0000011 | Center District

About Me
Strategic leader with experience in international project management, military command and global business development. Led cross-border partnerships with suppliers in India, China and Europe. Experience implementing digital projects and AI-based solutions with vendors.

Professional Experience
International Product & Project Manager | Home Textile & Cosmetics | Global Supply Chain
2023 - 2025
- Led end-to-end international product initiatives (B2B and B2C), from market research and planning to launch and cross-border distribution, for about 35 products.
- Built long-term partnerships with 12 suppliers and manufacturers in India, China and Europe, including commercial negotiations in English.
- Managed quality control, laboratory testing and regulatory compliance with certification bodies, production and international logistics.
- Managed purchasing budgets and improved purchasing prices.
- Worked with sales and marketing teams to align commercial strategy with the market.

Technology Project Manager | Supply Chain
June 2026 - Present
- Managing cross-organizational projects end-to-end, ensuring timely delivery.
- Leading implementation of digital and AI-based solutions with vendors: requirements, integration and acceptance testing.
- Responsible for financial tracking and budget optimization.
- Producing inventory and executive reports for data-driven decisions.

Independent Sales & Trading | Electronics
2019 - 2023
- Managed sourcing, pricing and transactions end-to-end and analyzed online market demand.

Military Service
Battalion Communications Officer | 2016 - 2019
- Commanded a unit of 80 soldiers and served as an instructor at the officers' school.

Education
B.Sc. Medical Laboratory Sciences | Jerusalem Academic College | 2019 - 2022
- Internship in a clinical laboratory (immunology and chemistry).
High School - Software Track | Jerusalem | 2012 - 2015

Skills: Analytical thinking, Communication, Leadership, Initiative and responsibility
Tools: Microsoft Project, Office, Power BI, SAP
Languages: Hebrew - native, English - high level`,
  /** The posting, paraphrased. */
  job: `Product Manager, Specialty - Israel (pharma, Petah Tikva)
A global pharma company that brings innovative therapies for rare and severe diseases to patients is looking for a Product Manager.
Responsibilities:
- Full commercial management of the product portfolio: strategy, business plan, budget and execution against targets.
- Build and run marketing plans and sales programs; support the sales team in market expansion.
- Manage relationships with the partner (the global pharma or biotech company), including meetings and follow-up.
- Set the budget and monitor spending.
- Analyze sales and market data and adjust the strategy.
- Create digital and print marketing materials and obtain regulatory approvals.
- Work with the Business Unit Head, Medical Manager, sales teams and external providers.
- Attend conferences and trainings in Israel and abroad.
Requirements:
- Bachelor's degree in natural or life sciences, medicine, nursing, pharmacy or dietetics.
- 2-3 years as a product manager in an international company.
- Fluent English, including presentations; Microsoft Office.
- Data analysis skills and excellent communication, including technical writing.
- Advantage: experience in pharma or the medical field; MBA; sales experience in pharma or medical devices.`,
};
