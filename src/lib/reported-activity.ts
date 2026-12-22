import type { DailyStatPoint } from "@/contracts/public-api";

/**
 * Use the same calendar cutoff for the graph and both summary totals.
 * @param daily - Chronological daily buckets, including days without tickets.
 * @param through - Auckland date of the latest published ticket.
 * @returns Reported days and ticket counts for the trailing seven and thirty days.
 */
export const reportedActivity = (
  daily: DailyStatPoint[],
  through: string | null
) => {
  const points = daily.filter(
    (point) => through === null || point.date <= through
  );

  const count = (days: number) =>
    points.slice(-days).reduce((sum, point) => sum + point.count, 0);

  return { month: count(30), points, week: count(7) };
};
