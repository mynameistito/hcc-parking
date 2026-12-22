import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { formatAucklandDateKey } from "@/lib/auckland-time";

import { activityProps } from "./activity";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;

export const Patterns = Html.component({
  message: Schema.Boolean,
  model: Schema.Boolean,
  name: "Patterns",
  props: activityProps,
}).make({
  init: () => false,
  update: (_, value) => value,
  view: (h, money) => {
    const points = h.props.points.slice(-182);
    const [first] = points;
    const last = points.at(-1);

    if (last === undefined) {
      return h.p.children("Waiting for daily records.");
    }

    const values = points.map((p) => (money ? p.totalCents / 100 : p.count));
    const peak = Math.max(1, ...values);

    const means = weekdays.map((_, i) => {
      const days = values.filter(
        (__, j) => (weekday(first.date) + j) % 7 === i
      );

      return days.reduce((sum, n) => sum + n, 0) / Math.max(1, days.length);
    });

    const scale = Math.max(1, ...means);

    const display = (n: number) =>
      `${money ? "$" : ""}${n.toLocaleString("en-NZ", { maximumFractionDigits: 1 })}`;

    return h.section.id("patterns").children(
      h.div.class("heading").children(
        h.h2.children("Patterns by day"),
        h.div.class("switches").children(
          ...[false, true].map((m) =>
            h.button
              .attr("aria-pressed", m === money ? "true" : "false")
              .on("click", m)
              .children(m ? "Fines" : "Tickets")
          )
        )
      ),
      h.p
        .class("caption")
        .children(
          `${formatAucklandDateKey(first.date, "d MMM yyyy")} – ${formatAucklandDateKey(last.date, "d MMM yyyy")}`
        ),
      h.div.class("patterns").children(
        h.div.children(
          h.h3.children("Daily activity"),
          h.div.class("calendar").children(
            h.div
              .class("daynames")
              .children(...weekdays.map((d) => h.span.children(d))),
            h.div.class("heat").children(
              ...points.map((p, i) => {
                const label = `${formatAucklandDateKey(p.date, "EEE d MMM")} · ${display(values[i])}`;

                return h.button
                  .attr("aria-label", label)
                  .style({
                    backgroundColor: `color-mix(in srgb, var(--blue) ${100 * Math.sqrt(values[i] / peak)}%, var(--soft))`,
                    gridRowStart: String(weekday(p.date) + 1),
                  })
                  .children(h.span.children(label));
              })
            )
          ),
          h.div.class("legend").children("0", h.span, display(peak))
        ),
        h.div.children(
          h.h3.children("Average by weekday"),
          ...weekdays.map((day, i) =>
            h.div
              .class("weekday")
              .children(
                day,
                h.div.children(
                  h.span.style({ width: `${(100 * means[i]) / scale}%` })
                ),
                h.b.children(display(means[i]))
              )
          )
        )
      )
    );
  },
});
