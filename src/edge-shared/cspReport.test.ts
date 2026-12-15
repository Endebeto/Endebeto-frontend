import { describe, expect, it, vi } from "vitest";
import { handleCspReport, summariseCspReports } from "./cspReport";

describe("cspReport (F-M4)", () => {
  it("summarises legacy report-uri bodies and redacts tokens and query strings", () => {
    const body = JSON.stringify({
      "csp-report": {
        "document-uri": "https://site.example/verify-email/secret-token?x=1",
        "effective-directive": "img-src",
        "blocked-uri": "https://evil.example/pixel.png?id=42",
        disposition: "report",
        "source-file": "https://site.example/assets/index.js",
        "line-number": 12,
      },
    });
    expect(summariseCspReports(body)).toEqual([
      {
        documentUrl: "https://site.example/verify-email/[token]",
        directive: "img-src",
        blocked: "https://evil.example/pixel.png",
        disposition: "report",
        source: "https://site.example/assets/index.js:12",
      },
    ]);
  });

  it("summarises Reporting API batches and ignores other report types", () => {
    const body = JSON.stringify([
      { type: "deprecation", body: {} },
      {
        type: "csp-violation",
        url: "https://site.example/reset-password/abc",
        body: { effectiveDirective: "script-src-elem", blockedURL: "inline", disposition: "report" },
      },
    ]);
    expect(summariseCspReports(body)).toEqual([
      {
        documentUrl: "https://site.example/reset-password/[token]",
        directive: "script-src-elem",
        blocked: "inline",
        disposition: "report",
        source: undefined,
      },
    ]);
  });

  it("returns [] for junk", () => {
    expect(summariseCspReports("not json")).toEqual([]);
    expect(summariseCspReports("{}")).toEqual([]);
  });

  it("only accepts POSTed report bodies", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect((await handleCspReport(new Request("https://s.example/csp-report"))).status).toBe(405);
      const wrongType = new Request("https://s.example/csp-report", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: "x",
      });
      expect((await handleCspReport(wrongType)).status).toBe(415);
      const ok = new Request("https://s.example/csp-report", {
        method: "POST",
        headers: { "Content-Type": "application/csp-report" },
        body: JSON.stringify({ "csp-report": { "effective-directive": "img-src" } }),
      });
      expect((await handleCspReport(ok)).status).toBe(204);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });
});
