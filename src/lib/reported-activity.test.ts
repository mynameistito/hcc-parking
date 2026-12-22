import { describe, expect, it } from "vitest";

import { reportedActivity } from "./reported-activity";

describe(reportedActivity, () => {
  it("excludes unreported dates but retains zero-ticket days within both windows", () => {
    const daily = Array.from({ length: 31 }, (_, i) => ({
      count: i === 24 || i >= 28 ? 0 : 2,
      date: `2026-12-${String(i + 1).padStart(2, "0")}`,
      totalCents: 0,
    }));

    const result = reportedActivity(
      [
        { count: 4, date: "2026-11-29", totalCents: 0 },
        { count: 3, date: "2026-11-30", totalCents: 0 },
        ...daily,
      ],
      "2026-12-28"
    );

    expect(result.points.at(-1)?.date).toBe("2026-12-28");
    expect(result.week).toBe(12);
    expect(result.month).toBe(61);
  });
});
