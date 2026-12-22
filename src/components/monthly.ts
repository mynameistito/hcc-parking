import { Schema } from "effect";
import { Html } from "effect/ui/html";

import type { DailyStatPoint } from "@/contracts/public-api";
import { formatAucklandDateKey } from "@/lib/auckland-time";
import { moneyFmt, numberFmt } from "@/lib/format";

import { activityProps } from "./activity";

/**
 * @param points - Chronological daily buckets through the latest known ticket.
 * @returns Totals for the last twelve complete calendar months.
 */
export const monthlyTotals = (points: readonly DailyStatPoint[]) => {
  const grouped = Map.groupBy(points, (p) => p.date.slice(0, 7));
  const months = [];

  for (const [key, days] of grouped) {
    const [year, month] = key.split("-").map(Number);
    const size = new Date(Date.UTC(year, month, 0)).getUTCDate();

    if (days.length !== size) {
      continue;
    }

    const count = days.reduce((sum, d) => sum + d.count, 0);
    const dollars = days.reduce((sum, d) => sum + d.totalCents, 0) / 100;

    months.push({
      count,
      dollars,
      label: formatAucklandDateKey(`${key}-01`, "MMM yy"),
    });
  }

  return months.slice(-12);
};

export const Monthly = Html.component({
  message: Schema.Boolean,
  model: Schema.Boolean,
  name: "Monthly",
  props: activityProps,
}).make({
  init: () => false,
  update: (_, money) => money,
  view: (h, money) => {
    const months = monthlyTotals(h.props.points);

    if (months.length < 2) {
      return h.div;
    }

    const values = months.map((m) => (money ? m.dollars : m.count));
    const max = Math.max(...values, 1);
    const format = money ? moneyFmt : numberFmt;

    const inset = 50 / values.length;

    const vertices = values
      .map(
        (n, i) => `${((i + 0.5) * 100) / values.length},${100 - (90 * n) / max}`
      )
      .join(" ");

    return h.section.class("monthly").children(
      h.div.class("heading").children(
        h.h2.children("Month by month"),
        h.div.class("switches").children(
          ...[false, true].map((m) =>
            h.button
              .on("click", m)
              .attr("aria-pressed", money === m ? "true" : "false")
              .children(m ? "Fines" : "Tickets")
          )
        )
      ),
      h.p
        .class("caption")
        .children(
          "Complete months only · ",
          money ? "NZD issued" : "Tickets issued"
        ),
      h.div.class("monthly-scroll").children(
        h.div.class("monthly-plot").children(
          h.svg
            .attrs({
              "aria-hidden": "true",
              preserveAspectRatio: "none",
              viewBox: "0 0 100 100",
            })
            .children(
              h.polygon.attrs({
                fill: "var(--teal)",
                opacity: "0.08",
                points: `${inset},100 ${vertices} ${100 - inset},100`,
              }),
              h.polyline.attrs({
                fill: "none",
                points: vertices,
                stroke: "var(--teal)",
                "stroke-width": "2.5",
                "vector-effect": "non-scaling-stroke",
              })
            ),
          ...months.map(({ label }, i) =>
            h.div
              .class("month")
              .children(
                h.b
                  .style({ bottom: `${(90 * values[i]) / max}%` })
                  .children(format.format(values[i])),
                h.span.children(label)
              )
          )
        )
      )
    );
  },
});
