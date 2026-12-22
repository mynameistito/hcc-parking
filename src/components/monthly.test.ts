import { describe, expect, it } from "vitest";

import { monthlyTotals } from "./monthly";

describe(monthlyTotals, () => {
  it("excludes partial months on both sides of a leap February", () => {
    const points = Array.from({ length: 31 }, (_, index) => ({
      count: 2,
      date: new Date(Date.UTC(2024, 0, 31 + index)).toISOString().slice(0, 10),
      totalCents: 1250,
    }));

    expect(monthlyTotals(points)).toStrictEqual([
      { count: 58, dollars: 362.5, label: "Feb 24" },
    ]);
  });
});
