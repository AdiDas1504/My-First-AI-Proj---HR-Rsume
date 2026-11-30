import type { CSSProperties } from "react";
import { isMilitary, splitSkills } from "@/lib/resume-layout";
import { contactFit, designOf, FONTS, THEMES } from "@/lib/resume-design";
import type { ExperienceItem, ResumeTemplate, TailoredResume } from "@/lib/types";

const LABELS = {
  he: {
    about: "על עצמי",
    experience: "ניסיון תעסוקתי",
    military: "שירות צבאי",
    education: "השכלה",
    skills: "כישורים מקצועיים",
    personal: "כישורים אישיים",
    tools: "כלים",
    unique: "עוד עליי",
    languages: "שפות",
    certifications: "הסמכות",
    present: "היום",
  },
  en: {
    about: "Profile",
    experience: "Experience",
    military: "Military Service",
    education: "Education",
    skills: "Professional Skills",
    personal: "Personal Skills",
    tools: "Tools",
    unique: "Beyond Work",
    languages: "Languages",
    certifications: "Certifications",
    present: "Present",
  },
};

/**
 * Two-column layout, as Israeli resumes are written today: a colored sidebar
 * (name, contact, education, skills, tools, languages) and a main column
 * (profile, experience, military service). Colors and font come from the
 * resume's design (see resume-design.ts), as CSS variables.
 */
const C = {
  side: "bg-[var(--rs-side)] text-[color:var(--rs-side-text)]",
  sideHead: "text-[color:var(--rs-side-head)]",
  sideText: "text-[color:var(--rs-side-text)]",
  sideMuted: "text-[color:var(--rs-side-muted)]",
  sideMarker: "marker:text-[color:var(--rs-side-marker)]",
  mainHead: "text-[color:var(--rs-main-head)]",
  marker: "marker:text-[color:var(--rs-marker)]",
};

const DONE_STATUS = /הושלם|סיימתי|סיום התואר|completed|graduated/i;

function range(start: string, end: string, present: string) {
  return [start, end || (start ? present : "")].filter(Boolean).join(" - ");
}

/** A date range always reads left to right ("2022 - 2025"), also inside Hebrew. */
function Dates({ start, end, present, className = "" }: { start: string; end: string; present: string; className?: string }) {
  const text = range(start, end, present);
  if (!text) return null;
  return (
    <span dir="ltr" className={`whitespace-nowrap ${className}`}>
      {text}
    </span>
  );
}

function SideSection({ title, className, children }: { title: string; className: string; children: React.ReactNode }) {
  return (
    <section className="mt-7 break-inside-avoid">
      <h2 className={`text-[13pt] font-bold leading-tight ${className}`}>{title}</h2>
      <div className="mt-2.5 space-y-1.5">{children}</div>
    </section>
  );
}

/** Skills read as short lines under their sub-heading, not a long list (the guidelines). */
function SideLine({ items, className, lang }: { items: string[]; className: string; lang: "he" | "en" }) {
  // A line of English tools inside a Hebrew resume reads left to right ("SAP, Monday"), still aligned with the sidebar.
  const latin = items.every((x) => !/[\u0590-\u05FF]/.test(x));
  return (
    <p dir={latin ? "ltr" : undefined} style={{ textAlign: lang === "he" ? "right" : "left" }} className={`leading-snug ${className}`}>
      {items.map((s, i) => (
        <span key={i}>
          <bdi>{s}</bdi>
          {i < items.length - 1 ? ", " : ""}
        </span>
      ))}
    </p>
  );
}

function SideList({ items, className }: { items: string[]; className: string }) {
  return (
    <ul className={`list-[square] space-y-1 ps-4 ${className}`}>
      {items.map((s, i) => (
        <li key={i}>
          <bdi>{s}</bdi>
        </li>
      ))}
    </ul>
  );
}

const GENERIC_SERVICE = /^\s*(שירות צבאי|שירות לאומי|צה["״']?ל|military service|national service|idf)\s*$/i;

function Job({ e, present, marker, accent }: { e: ExperienceItem; present: string; marker: string; accent: string }) {
  const org = GENERIC_SERVICE.test(e.organization) ? "" : e.organization;
  const place = [e.companyNote, e.location, e.scope].filter(Boolean).join(" | ");
  return (
    <div className="break-inside-avoid">
      {/* title on one side, dates on the other */}
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[11pt] font-bold leading-snug">{e.title}</p>
        <Dates start={e.start} end={e.end} present={present} className="shrink-0 text-[9pt] text-[#666]" />
      </div>
      {(org || place) && (
        <p className="mt-0.5 text-[9.5pt] leading-snug">
          {org && <span className={`font-semibold ${accent}`}>{org}</span>}
          {org && place && <span className="text-[#666]"> | </span>}
          {place && <span className="text-[#666]">{place}</span>}
        </p>
      )}
      {e.highlights && e.highlights.length > 0 && (
        <ul className="mt-2 grid grid-cols-3 gap-2" aria-label="נתונים מרכזיים">
          {e.highlights.slice(0, 3).map((h, i) => (
            <li key={i} className="rounded-md border border-[#e3e3e3] px-2 py-1.5 text-center">
              <span dir="ltr" className={`block text-[14pt] font-extrabold leading-none ${accent}`}>
                {h.value}
              </span>
              <span className="mt-1 block text-[8.5pt] leading-tight text-[#555]">{h.label}</span>
            </li>
          ))}
        </ul>
      )}
      {e.bullets.length > 0 && (
        <ul className={`mt-1.5 list-[square] space-y-0.5 ps-5 ${marker}`}>
          {e.bullets.map((b, j) => (
            <li key={j}>{b}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MainSection({ title, className, children }: { title: string; className: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className={`text-[15pt] font-bold leading-tight ${className}`}>{title}</h2>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

/** The resume as a printable A4 page. Used in editor previews and the PDF print view. */
export function ResumePreview({ resume, template }: { resume: TailoredResume; template?: ResumeTemplate }) {
  const L = LABELS[resume.language];
  const design = designOf(resume, template);
  const t = THEMES[design.theme];
  const dir = resume.language === "he" ? "rtl" : "ltr";
  const contact = [resume.contact.email, resume.contact.phone, resume.contact.location, ...resume.contact.links].filter(Boolean);
  const jobs = resume.experience.filter((e) => !isMilitary(e));
  const service = resume.experience.filter((e) => isMilitary(e));
  const { skills, tools } = splitSkills(resume.skills, resume.language);
  const sideList = `${C.sideText} ${C.sideMarker}`;
  const vars = {
    "--rs-side": t.side,
    "--rs-side-text": t.sideText,
    "--rs-side-head": t.sideHead,
    "--rs-side-muted": t.sideMuted,
    "--rs-side-marker": t.sideMarker,
    "--rs-main-head": t.mainHead,
    "--rs-marker": t.marker,
    fontFamily: FONTS[design.font].family,
  } as CSSProperties;

  return (
    <article
      data-resume-page
      data-theme={design.theme}
      data-font={design.font}
      dir={dir}
      lang={resume.language}
      className="mx-auto grid min-h-[297mm] w-full min-w-[170mm] max-w-[210mm] grid-cols-[31%_1fr] bg-white text-[10.5pt] leading-[1.45] text-[#1c1f1d] shadow-lift print:max-w-none print:shadow-none"
      style={vars}
    >
      {/* ---------- sidebar ---------- */}
      <aside className={`min-w-0 px-[6mm] py-[11mm] ${C.side}`}>
        <h1 className={`text-[21pt] font-extrabold leading-[1.1] ${C.sideHead}`}>{resume.fullName}</h1>
        {contact.length > 0 && (
          // The list is a size container: each line shrinks to fit on one line.
          <ul className={`mt-4 space-y-1 [container-type:inline-size] ${C.sideText}`}>
            {contact.map((c, i) => {
              const fit = contactFit(c);
              return (
                <li key={i} data-contact-line className={fit.nowrap ? "whitespace-nowrap" : "break-all"} style={{ fontSize: fit.fontSize }}>
                  <bdi>{c}</bdi>
                </li>
              );
            })}
          </ul>
        )}

        {resume.education.length > 0 && (
          <SideSection title={L.education} className={C.sideHead}>
            {resume.education.map((e, i) => (
              <div key={i} className="break-inside-avoid pb-1.5">
                <p className="font-bold leading-snug">{e.degree}</p>
                {e.institution && <p className={C.sideText}>{e.institution}</p>}
                {(e.start || e.end || (e.status && !DONE_STATUS.test(e.status))) && (
                  <p className={`text-[9pt] ${C.sideMuted}`}>
                    <Dates start={e.start} end={e.end} present={L.present} />
                    {e.status && !DONE_STATUS.test(e.status) && <> | {e.status}</>}
                  </p>
                )}
                {e.details && <p className={`mt-0.5 text-[9pt] ${C.sideMuted}`}>{e.details}</p>}
                {e.honors && <p className={`mt-0.5 text-[9.5pt] font-bold ${C.sideHead}`}>{e.honors}</p>}
              </div>
            ))}
          </SideSection>
        )}
        {skills.length > 0 && (
          <SideSection title={L.skills} className={C.sideHead}>
            <SideLine items={skills} className={C.sideText} lang={resume.language} />
          </SideSection>
        )}
        {(resume.personalSkills ?? []).length > 0 && (
          <SideSection title={L.personal} className={C.sideHead}>
            <SideLine items={resume.personalSkills!} className={C.sideText} lang={resume.language} />
          </SideSection>
        )}
        {tools.length > 0 && (
          <SideSection title={L.tools} className={C.sideHead}>
            <SideLine items={tools} className={C.sideText} lang={resume.language} />
          </SideSection>
        )}
        {resume.certifications.length > 0 && (
          <SideSection title={L.certifications} className={C.sideHead}>
            <SideList items={resume.certifications} className={sideList} />
          </SideSection>
        )}
        {resume.languages.length > 0 && (
          <SideSection title={L.languages} className={C.sideHead}>
            <SideList items={resume.languages} className={sideList} />
          </SideSection>
        )}
        {resume.unique && (
          <SideSection title={L.unique} className={C.sideHead}>
            <p className={C.sideText}>{resume.unique}</p>
          </SideSection>
        )}
      </aside>

      {/* ---------- main column ---------- */}
      <div className="min-w-0 px-[9mm] py-[11mm]">
        {resume.summary && (
          <section>
            <h2
              className="text-[18pt] font-extrabold leading-tight text-[#1c1f1d]"
              style={t.rule ? { borderBottom: `${design.theme === "modern" ? 2 : 1}px solid ${t.rule}`, paddingBottom: "0.25rem" } : undefined}
            >
              {L.about}
            </h2>
            <p className="mt-2">{resume.summary}</p>
          </section>
        )}
        {jobs.length > 0 && (
          <MainSection title={L.experience} className={C.mainHead}>
            {jobs.map((e, i) => (
              <Job key={i} e={e} present={L.present} marker={C.marker} accent={C.mainHead} />
            ))}
          </MainSection>
        )}
        {service.length > 0 && (
          <MainSection title={L.military} className={C.mainHead}>
            {service.map((e, i) => (
              <Job key={i} e={e} present={L.present} marker={C.marker} accent={C.mainHead} />
            ))}
          </MainSection>
        )}
      </div>
    </article>
  );
}


