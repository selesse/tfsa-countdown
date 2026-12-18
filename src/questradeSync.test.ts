import { describe, expect, test } from "bun:test";
import {
  type QuestradeDeposit,
  contributionDate,
  pendingContributions,
  sentIds,
} from "./questradeSync";

function deposit(overrides: Partial<QuestradeDeposit> = {}): QuestradeDeposit {
  return {
    id: 2197,
    tradeDate: "2026-12-07",
    description: "CONT 5264763813",
    amount: 500,
    currency: "CAD",
    ...overrides,
  };
}

describe("contributionDate", () => {
  test("is the trade date", () => {
    expect(contributionDate(deposit())).toBe("2026-12-07");
  });

  test("is the as-of date for a late-processed deposit", () => {
    const late = deposit({
      tradeDate: "2026-12-02",
      description: "AS OF 11/28/26 CONT 1",
    });
    expect(contributionDate(late)).toBe("2026-11-28");
  });
});

describe("sentIds", () => {
  test("reads the marker from notes and ignores everything else", () => {
    const notes = [
      "questrade:12",
      null,
      "Prior contributions (pre-dashboard)",
      "questrade:7x",
    ];
    expect([...sentIds(notes)]).toEqual([12]);
  });
});

describe("pendingContributions", () => {
  test("sends a new deposit, noting which activity it came from", () => {
    expect(pendingContributions([deposit()], [], "2026-12-08")).toEqual([]);
    expect(pendingContributions([deposit()], [], "2026-12-01")).toEqual([
      { amount: 500, date: "2026-12-07", note: "questrade:2197" },
    ]);
  });

  test("skips what was already sent", () => {
    expect(
      pendingContributions([deposit()], ["questrade:2197"], "2026-12-01"),
    ).toEqual([]);
  });

  test("starts from the as-of date, not the booking date", () => {
    const late = deposit({
      tradeDate: "2026-12-02",
      description: "AS OF 11/28/26 CONT 1",
    });
    expect(pendingContributions([late], [], "2026-12-01")).toEqual([]);
  });

  test("leaves out other currencies, and says so", () => {
    const warnings: string[] = [];
    const usd = deposit({ currency: "USD" });
    expect(
      pendingContributions([usd], [], "2026-12-01", (m) => warnings.push(m)),
    ).toEqual([]);
    expect(warnings).toEqual(["skipped USD deposit 2197"]);
  });

  test("sends oldest first", () => {
    const later = deposit({ id: 2200, tradeDate: "2026-12-14" });
    const result = pendingContributions([later, deposit()], [], "2026-12-01");
    expect(result.map((c) => c.note)).toEqual([
      "questrade:2197",
      "questrade:2200",
    ]);
  });
});
