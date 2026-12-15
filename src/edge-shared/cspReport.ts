/**
 * F-M4: same-origin collector for Content-Security-Policy violation reports.
 * Used by middleware.ts (Vercel) and netlify/edge-functions/csp-report.ts.
 *
 * Accepts both formats:
 *   - legacy `report-uri`:  {"csp-report": {...}}  (application/csp-report)
 *   - Reporting API `report-to`: [{type: "csp-violation", body: {...}}]  (application/reports+json)
 * and logs one short line per violation to the host's function logs.
 * Nothing is stored. URLs are cut to origin + path and token paths are redacted.
 */

const MAX_BODY_BYTES = 16 * 1024;
const MAX_REPORTS = 10;
const MAX_FIELD = 200;

export type CspViolationSummary = {
  documentUrl?: string;
  directive?: string;
  blocked?: string;
  disposition?: string;
  source?: string;
};

/** Origin + path only; single-use tokens in the path are replaced. */
function cleanUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  let out = value;
  try {
    const u = new URL(value);
    out = `${u.origin}${u.pathname}`;
  } catch {
    // Not a URL: "inline", "eval", "data", "self" etc. Keep as is.
  }
  out = out.replace(/\/(verify-email|reset-password)\/[^/?#]+/gi, "/$1/[token]");
  return out.slice(0, MAX_FIELD);
}

function cleanText(value: unknown): string | undefined {
  return typeof value === "string" && value ? value.slice(0, MAX_FIELD) : undefined;
}

function withLine(file: unknown, line: unknown): string | undefined {
  const f = cleanUrl(file);
  if (!f) return undefined;
  return typeof line === "number" ? `${f}:${line}` : f;
}

/** Parse a report body into short summaries. Returns [] for anything unrecognised. */
export function summariseCspReports(raw: string): CspViolationSummary[] {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return [];
  }

  const out: CspViolationSummary[] = [];

  if (json && typeof json === "object" && !Array.isArray(json) && "csp-report" in json) {
    const r = (json as Record<string, unknown>)["csp-report"];
    if (r && typeof r === "object") {
      const b = r as Record<string, unknown>;
      out.push({
        documentUrl: cleanUrl(b["document-uri"]),
        directive: cleanText(b["effective-directive"] ?? b["violated-directive"]),
        blocked: cleanUrl(b["blocked-uri"]),
        disposition: cleanText(b["disposition"]),
        source: withLine(b["source-file"], b["line-number"]),
      });
    }
  } else if (Array.isArray(json)) {
    for (const item of json.slice(0, MAX_REPORTS)) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      if (rec.type !== "csp-violation" || !rec.body || typeof rec.body !== "object") continue;
      const b = rec.body as Record<string, unknown>;
      out.push({
        documentUrl: cleanUrl(b.documentURL ?? rec.url),
        directive: cleanText(b.effectiveDirective),
        blocked: cleanUrl(b.blockedURL),
        disposition: cleanText(b.disposition),
        source: withLine(b.sourceFile, b.lineNumber),
      });
    }
  }

  return out;
}

const ACCEPTED_TYPES = /^application\/(csp-report|reports\+json|json)\b/i;

export async function handleCspReport(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  if (!ACCEPTED_TYPES.test(request.headers.get("content-type") ?? "")) {
    return new Response(null, { status: 415 });
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  let body: string;
  try {
    body = await request.text();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (body.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  for (const summary of summariseCspReports(body)) {
    console.warn("[csp-report]", JSON.stringify(summary));
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
