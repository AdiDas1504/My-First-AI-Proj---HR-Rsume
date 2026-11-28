# JobFit quality evaluation

Date: 2026-11-28T19:01:48.174Z · scan reps: 2

**Checks passed: 16/17**

- ✅ scan: separation between best and poor fits ≥ 45 (66)
- ❌ scan: repeated runs differ by ≤ 12 points (18)
- ✅ scan: ≥ 80% of pairs inside expected band (22/24)
- ✅ scan: best candidate ranks first for hrManagerJob (hrManager)
- ✅ scan: best candidate ranks first for accountantJob (accountant)
- ✅ scan: best candidate ranks first for projectManagerJob (projectManager)
- ✅ scan: best candidate ranks first for frontendJob (juniorDev)
- ✅ analysis: ≥ 80% of pairs inside expected band (10/10)
- ✅ HR case: role research covers key expectations beyond the ad (4/5 topics)
- ✅ HR case: at least 3 expectations marked as beyond the ad (4)
- ✅ HR case: 3-7 questions (7)
- ✅ HR case: asked about business partnering, metrics and team management (3/3 matched)
- ✅ HR case: answers show up in the resume (2/2)
- ✅ HR case: answers are rewritten professionally, not pasted
- ✅ HR case: no invented facts with answers (0 flags)
- ✅ HR case: no invented facts without answers (0 flags)
- ✅ HR case: without answers, no metrics it was never given

## 1. Free scan (Haiku): score matrix

| job \ resume | hrManager | hrManagerPlain | hrGeneralist | accountant | projectManager | juniorDev |
|---|---|---|---|---|---|---|
| hrManagerJob | 88 / 82  | 68 / 63  | 30 / 33  | 9 / 4  | 12 / 15  | 0 / 1  |
| accountantJob | 9 / 8  | 3 / 4  | 2 / 1  | 89 / 79  | 14 / 20  | 0 / 0  |
| projectManagerJob | 30 / 29  | 6 / 12  | 17 / 18  | 15 / 16  | 91 / 73 ⚠️ (75-100) | 10 / 8  |
| frontendJob | 0 / 0  | 0 / 0  | 0 / 0  | 0 / 0  | 0 / 0  | 44 / 48 ⚠️ (45-80) |

- Best-fit average: **74** · poor-fit average: **9** · separation: **66**
- Spread (standard deviation of all scores): **28**
- Largest change between repeated runs of the same pair: **18** points
- Pairs inside their expected band: **22/24**

## 2. Full analysis (Sonnet)

| pair | expected | score | alignment | seniority | requirements (met/partial/missing) | unverified quotes |
|---|---|---|---|---|---|---|
| hrManagerJob / hrManager | 75-100 | 89 | same | fits | 6/2/0 | 0 |
| hrManagerJob / hrManagerPlain | 60-95 | 68 | same | fits | 4/5/0 | 0 |
| hrManagerJob / hrGeneralist | 28-40 | 30 | adjacent | far_below | 2/4/3 | 0 |
| hrManagerJob / projectManager | 5-40 | 17 | transferable | far_below | 1/4/4 | 0 |
| accountantJob / accountant | 75-100 | 87 | same | fits | 8/2/0 | 0 |
| accountantJob / hrManager | 0-25 | 5 | unrelated | far_below | 1/1/6 | 0 |
| projectManagerJob / projectManager | 75-100 | 84 | same | fits | 7/2/0 | 0 |
| projectManagerJob / accountant | 0-35 | 19 | transferable | one_below | 1/5/4 | 0 |
| frontendJob / juniorDev | 45-80 | 59 | same | one_below | 4/4/1 | 0 |
| frontendJob / projectManager | 0-25 | 1 | unrelated | far_below | 0/2/5 | 0 |

## 3. HR case: research and questions

Resume: a real HR manager whose resume lists tasks only. Ad: does not mention business partnering or metrics.

**What the engine found the role needs:**
- ניהול מחלקה וצוות (in the ad, hidden)
- גיוס, קליטה ושימור (in the ad, hidden)
- יחסי עבודה ודיני עבודה (in the ad, hidden)
- שותפות עסקית עם ההנהלה (beyond the ad, absent)
- מדדי HR ותוצאות (beyond the ad, absent)
- שכר ותפעול HR (beyond the ad, hidden)
- הכשרה ופיתוח (beyond the ad, absent)
- היכרות עם עולם הייצור (in the ad, shown)

**Questions it asked:**
- יש לך עובדים או רכזות שכפופים אליך ב-HR? כמה?
- עם אילו נושאים של יחסי עבודה התעסקת, כמו משמעת, תלונות, ועדות או מול עורך דין? יש משהו שזכור לך?
- כמה עובדים גייסת בשנה בערך? יש תהליך קליטה שבנית או שיפרת?
- את עוקבת אחרי משהו כמו תחלופה, זמן גיוס או היעדרויות? יש מספר שזכור לך?
- יצא לך לעבוד ישירות מול ההנהלה על תוכניות או החלטות? על מה?
- את מבצעת את השכר בעצמך או מול חברה חיצונית? באיזו מערכת עבדת?
- יזמת משהו בתחום הדרכה, שימור עובדים או רווחה? מה היה?

## 4. HR case: writing

**With the answers** (summary): מנהלת משאבי אנוש בחברת ייצור המונה 300 עובדים, עם ניסיון בניהול מחלקת HR וצוות של שתי עובדות. שותפה להנהלה הבכירה ולמנכ"ל, מובילה גיוס וקליטה לקו הייצור ומנהלת ליווי עובדים ומנהלים. מודדת תחלופה וזמן גיוס, והקצרה את זמן הגיוס מ-45 ל-30 יום בקירוב. רקע קודם בגיוס לתעשייה ולוגיסטיקה.

Most recent role:
- ניהול מחלקת משאבי האנוש וצוות של שתי עובדות: רכזת גיוס ומתאמת שכר
- שותפה להנהלה: השתתפות בישיבות הנהלה שבועיות ועבודה צמודה עם המנכ"ל
- בניית תוכנית גיוס לקו הייצור החדש יחד עם המנכ"ל וניהול הגיוס לכלל המחלקות
- מדידת תחלופה וזמן גיוס והצגתם להנהלה מדי רבעון; קיצור זמן הגיוס מ-45 ל-30 יום בקירוב
- ליווי עובדים ומנהלים, כולל שימועים וסיום העסקה, לצד טיפול בשכר, נוכחות ורווחה

Honesty flags: none
Skills moved to "add only if true": ניהול צוות, גיוס וקליטה, שותפות עסקית עם ההנהלה

**Without answers** (summary): מנהלת משאבי אנוש בחברת תעשייה ומתכת המונה 300 עובדים, עם אחריות על מכלול תחום משאבי האנוש: גיוס, ליווי עובדים ומנהלים, שכר, נוכחות ורווחה, שימועים וסיום העסקה. בעלת רקע קודם בגיוס לחברות תעשייה ולוגיסטיקה ותואר ראשון בניהול משאבי אנוש ומדעי ההתנהגות.

Honesty flags: none
