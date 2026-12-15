/**
 * Single source for the security headers and SPA rewrites served by BOTH
 * hosts (F-M4). It writes:
 *   - vercel.json (the whole file)
 *   - the block between the "BEGIN/END generated headers" markers in netlify.toml
 *
 *   node scripts/deploy-config.mjs          # regenerate both files
 *   node scripts/deploy-config.mjs --check  # CI: fail if either file is stale
 *
 * Edit the constants below, never the generated files.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Origins the browser calls the API on directly. With the same-origin proxy
 * (VITE_API_URL=/api/v1 + SPA_PROXY_API_ORIGIN) only 'self' is needed.
 * When the API moves off Render or to a custom domain, put its exact origin
 * here and run this script.
 */
export const API_ORIGINS = ["https://*.onrender.com"];

/** Same-origin collector, answered by the edge handler in src/edge-shared/cspReport.ts. */
export const CSP_REPORT_PATH = "/csp-report";

/**
 * Report-Only until the reports from staging are clean. Then set this to true
 * and regenerate: the header becomes the enforcing Content-Security-Policy.
 */
export const CSP_ENFORCE = false;

const CSP_DIRECTIVES = [
  ["default-src", "'self'"],
  ["script-src", "'self'"],
  ["style-src", "'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  ["font-src", "'self'", "data:", "https://fonts.gstatic.com"],
  [
    "img-src",
    "'self'",
    "data:",
    "blob:",
    "https://res.cloudinary.com",
    "https://api.cloudinary.com",
    "https://*.googleusercontent.com",
    "https://*.tile.openstreetmap.org",
    "https://staticmap.openstreetmap.de",
  ],
  ["connect-src", "'self'", ...API_ORIGINS, "https://nominatim.openstreetmap.org"],
  ["frame-src", "https://maps.google.com", "https://www.google.com"],
  ["frame-ancestors", "'none'"],
  ["base-uri", "'self'"],
  ["form-action", "'self'", "https://checkout.chapa.co"],
  ["object-src", "'none'"],
  // report-uri: Firefox and Safari. report-to: Chromium (uses Reporting-Endpoints).
  ["report-uri", CSP_REPORT_PATH],
  ["report-to", "csp-endpoint"],
];

export const CSP = CSP_DIRECTIVES.map((d) => d.join(" ")).join("; ");

/** @type {Array<[string, string]>} */
export const SECURITY_HEADERS = [
  ["X-Frame-Options", "DENY"],
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "camera=(), microphone=(), payment=(), usb=(), geolocation=(self)"],
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["Reporting-Endpoints", `csp-endpoint="${CSP_REPORT_PATH}"`],
  [CSP_ENFORCE ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", CSP],
];

/**
 * SPA fallback for everything except /assets/* and /api/*: a missing chunk or
 * an unproxied API call must 404, not get index.html with a 200.
 * (Netlify's equivalent rules are written by write-netlify-redirects.mjs.)
 */
export const VERCEL_SPA_REWRITE_SOURCE = "/((?!assets/|api/).*)";

export function renderVercelJson() {
  const config = {
    rewrites: [{ source: VERCEL_SPA_REWRITE_SOURCE, destination: "/index.html" }],
    headers: [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS.map(([key, value]) => ({ key, value })),
      },
    ],
  };
  return `${JSON.stringify(config, null, 2)}\n`;
}

const BEGIN = "# BEGIN generated headers (scripts/deploy-config.mjs; do not edit by hand)";
const END = "# END generated headers";

export function renderNetlifyHeadersBlock() {
  // JSON string escaping is valid TOML basic-string escaping for this ASCII content.
  const values = SECURITY_HEADERS.map(([k, v]) => `    ${k} = ${JSON.stringify(v)}`);
  return [BEGIN, "[[headers]]", '  for = "/*"', "  [headers.values]", ...values, END].join("\n");
}

export function renderNetlifyToml(current) {
  const text = current.replace(/\r\n/g, "\n");
  const start = text.indexOf(BEGIN);
  const end = text.indexOf(END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`netlify.toml is missing the "${BEGIN}" / "${END}" markers`);
  }
  return text.slice(0, start) + renderNetlifyHeadersBlock() + text.slice(end + END.length);
}

const normalise = (s) => s.replace(/\r\n/g, "\n");

function main() {
  const check = process.argv.includes("--check");
  const vercelPath = path.join(root, "vercel.json");
  const netlifyPath = path.join(root, "netlify.toml");

  const netlifyCurrent = fs.readFileSync(netlifyPath, "utf8");
  const vercelCurrent = fs.existsSync(vercelPath) ? fs.readFileSync(vercelPath, "utf8") : "";
  const outputs = [
    [vercelPath, vercelCurrent, renderVercelJson()],
    [netlifyPath, netlifyCurrent, renderNetlifyToml(netlifyCurrent)],
  ];

  let stale = 0;
  for (const [file, current, next] of outputs) {
    if (normalise(current) === normalise(next)) continue;
    stale++;
    if (check) {
      console.error(`[deploy-config] ${path.basename(file)} is out of date. Run: node scripts/deploy-config.mjs`);
    } else {
      // Keep the file's existing line endings.
      const eol = current.includes("\r\n") ? "\r\n" : "\n";
      fs.writeFileSync(file, normalise(next).replace(/\n/g, eol), "utf8");
      console.log(`[deploy-config] wrote ${path.basename(file)}`);
    }
  }
  if (check && stale) process.exit(1);
  if (check) console.log("[deploy-config] vercel.json and netlify.toml match scripts/deploy-config.mjs");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
