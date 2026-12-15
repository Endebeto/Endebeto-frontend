import { describe, it, expect } from "vitest";
import type { EarningRow } from "@/services/wallet.service";
import { buildCsv, hostStatementRows, sanitizeCsvCell } from "./csvExport";

describe("csv export", () => {
  it("neutralises spreadsheet formulas", () => {
    expect(sanitizeCsvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(sanitizeCsvCell("+1")).toBe("'+1");
    expect(sanitizeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("quotes commas, quotes and newlines, and keeps '#' intact", () => {
    const csv = buildCsv(["Title", "Amount"], [["Coffee, #1 \"best\"", 12.5], [null, undefined]]);
    expect(csv).toBe("﻿Title,Amount\r\n\"Coffee, #1 \"\"best\"\"\",12.5\r\n,");
  });

  it("builds host statement rows from API amounts, with no assumed fee rate", () => {
    const row: EarningRow = {
      _id: "e1",
      date: "2026-12-14T06:00:00.000Z",
      type: "pending_credit",
      status: "held",
      grossCents: 100000,
      feeCents: 12000,
      netCents: 88000,
      booking: {
        _id: "b1",
        status: "upcoming",
        quantity: 2,
        experience: { title: "=cmd|' /C calc'!A0" },
      },
    };
    const [cells] = hostStatementRows([row]);
    expect(cells.slice(1)).toEqual([
      "Pending credit",
      "Held",
      "=cmd|' /C calc'!A0",
      "1000.00",
      "120.00",
      "880.00",
    ]);
    // The guard is applied when the file is built.
    expect(buildCsv(["Experience"], [[cells[3]]])).toContain("'=cmd");
  });
});
