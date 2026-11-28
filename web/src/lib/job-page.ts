import * as cheerio from "cheerio";

/**
 * Reading a job posting from a web page. Pure functions (no network), so the
 * parsing is unit-tested; the fetching lives in extract.ts.
 */

/** A regular browser's request headers. Some job sites refuse requests that look like bots. */
export const BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "he-IL,he;q=0.9,en-US;q=0.8,en;q=0.7",
};

/**
 * The job id in a LinkedIn link, in any of its shapes:
 * /jobs/view/4484677701, /jobs/view/hr-recruiter-at-acme-4484677701,
 * /jobs/search/?currentJobId=4484677701, /jobs/collections/...?currentJobId=...
 */
export function linkedinJobId(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) return null;
  const fromParam = url.searchParams.get("currentJobId");
  if (fromParam && /^\d{6,}$/.test(fromParam)) return fromParam;
  const m = url.pathname.match(/\/jobs\/view\/(?:[^/]*?-)?(\d{6,})\/?/);
  return m ? m[1] : null;
}

/** LinkedIn's public job page for logged-out visitors: same content, no login wall. */
export function linkedinGuestUrl(jobId: string): string {
  return `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${jobId}`;
}

const blockText = ($: cheerio.CheerioAPI, el: cheerio.Cheerio<never>) => {
  // Keep line breaks between list items and paragraphs.
  el.find("br").replaceWith("\n");
  el.find("li").each((_, li) => {
    $(li).prepend("- ").append("\n");
  });
  el.find("p, div, h1, h2, h3, h4, ul, ol").each((_, x) => {
    $(x).append("\n");
  });
  return el.text();
};

/** The job text from a LinkedIn guest job page. */
export function linkedinJobText(html: string): string {
  const $ = cheerio.load(html);
  const title = $(".top-card-layout__title, .topcard__title").first().text().trim();
  const company = $(".topcard__org-name-link, .top-card-layout__second-subline a").first().text().trim();
  const place = $(".topcard__flavor--bullet").first().text().trim();
  const desc = blockText($, $(".show-more-less-html__markup, .description__text").first() as cheerio.Cheerio<never>);
  const criteria = $(".description__job-criteria-item")
    .map((_, li) => `${$(li).find("h3").text().trim()}: ${$(li).find("span").text().trim()}`)
    .get()
    .join("\n");
  return [title, [company, place].filter(Boolean).join(" · "), desc, criteria].filter((x) => x && x.trim()).join("\n\n");
}

type LdNode = { "@type"?: string | string[]; "@graph"?: LdNode[]; title?: string; description?: string; hiringOrganization?: { name?: string } };

/** Many job sites embed the posting as structured data (schema.org JobPosting). */
export function jsonLdJobText(html: string): string {
  const $ = cheerio.load(html);
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    let data: unknown;
    try {
      data = JSON.parse($(el).text());
    } catch {
      continue;
    }
    const nodes: LdNode[] = (Array.isArray(data) ? data : [data]).flatMap((n: LdNode) => (n?.["@graph"] ? n["@graph"] : [n]));
    const job = nodes.find((n) => [n?.["@type"]].flat().includes("JobPosting"));
    if (job?.description) {
      const desc = blockText($, cheerio.load(`<div id="d">${job.description}</div>`)("#d") as cheerio.Cheerio<never>);
      return [job.title, job.hiringOrganization?.name, desc].filter(Boolean).join("\n\n");
    }
  }
  return "";
}

/** The readable text of an ordinary page. */
export function pageText(html: string): string {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, nav, footer, header, form, iframe").remove();
  return $("main").text() || $("article").text() || $("body").text();
}

/** Best job text from a fetched page: LinkedIn markup, structured data, then the page text. */
export function jobTextFromHtml(html: string, isLinkedIn: boolean): string {
  const candidates = [isLinkedIn ? linkedinJobText(html) : "", jsonLdJobText(html), pageText(html)];
  return candidates.find((t) => t.replace(/\s+/g, " ").trim().length >= 200) ?? candidates.sort((a, b) => b.length - a.length)[0] ?? "";
}
