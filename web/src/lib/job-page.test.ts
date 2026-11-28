import { describe, expect, it } from "vitest";
import { jobTextFromHtml, jsonLdJobText, linkedinJobId, linkedinJobText } from "./job-page";

describe("LinkedIn links", () => {
  it("finds the job id in every link shape", () => {
    expect(linkedinJobId("https://www.linkedin.com/jobs/view/4484677701/")).toBe("4484677701");
    expect(linkedinJobId("https://il.linkedin.com/jobs/view/hr-recruiter-at-acme-4484677701?trk=abc")).toBe("4484677701");
    expect(linkedinJobId("https://www.linkedin.com/jobs/search/?currentJobId=4484677701&keywords=hr")).toBe("4484677701");
    expect(linkedinJobId("https://www.linkedin.com/jobs/collections/recommended/?currentJobId=4484677701")).toBe("4484677701");
    expect(linkedinJobId("https://www.alljobs.co.il/job/4484677701")).toBeNull();
    expect(linkedinJobId("not a url")).toBeNull();
  });

  it("reads the guest job page", () => {
    const html = `<section><h2 class="top-card-layout__title">רכזת גיוס</h2>
      <a class="topcard__org-name-link">אקמה</a><span class="topcard__flavor--bullet">תל אביב</span>
      <div class="show-more-less-html__markup"><p>דרושה רכזת גיוס לחברה צומחת.</p><ul><li>ניסיון של שנה בגיוס</li><li>אנגלית ברמה גבוהה</li></ul></div>
      <ul><li class="description__job-criteria-item"><h3>Employment type</h3><span>Full-time</span></li></ul></section>`;
    const text = linkedinJobText(html);
    expect(text).toContain("רכזת גיוס");
    expect(text).toContain("אקמה · תל אביב");
    expect(text).toContain("- ניסיון של שנה בגיוס");
    expect(text).toContain("Employment type: Full-time");
  });
});

describe("other job sites", () => {
  it("reads schema.org JobPosting data", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"Data Analyst","hiringOrganization":{"name":"Acme"},"description":"<p>We need SQL.</p><ul><li>Python</li></ul>"}</script>`;
    expect(jsonLdJobText(html)).toContain("Data Analyst");
    expect(jsonLdJobText(html)).toContain("- Python");
  });
  it("falls back to the page text", () => {
    const body = "תיאור המשרה ".repeat(30);
    expect(jobTextFromHtml(`<html><body><nav>תפריט</nav><main>${body}</main></body></html>`, false)).toContain("תיאור המשרה");
  });
});
