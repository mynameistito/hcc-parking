import { Effect, Fiber, Schema } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import { useEffect, useRef } from "react";

import type { DailyStatPoint } from "@/contracts/public-api";
import { formatAucklandDateKey } from "@/lib/auckland-time";

const ranges = [7, 30, 90, 365] as const;

const range = Schema.Literals(ranges);

const metric = Schema.Literals(["Tickets", "Fines"]);

const props = Schema.Struct({
  points: Schema.Array(
    Schema.Struct({
      count: Schema.Number,
      date: Schema.String,
      totalCents: Schema.Number,
    })
  ),
});

const format = (value: number, money: boolean) =>
  (money ? "$" : "") +
  value.toLocaleString("en-NZ", { maximumFractionDigits: 2 });

const shortDate = (date: string) => formatAucklandDateKey(date, "d MMM");

const Activity = Html.component({
  message: Schema.Union([range, metric]),
  model: Schema.Struct({ days: range, metric }),
  name: "ParkingActivity",
  props,
}).make({
  init: () => ({ days: 30, metric: "Tickets" }),
  update: ({ model }, msg) =>
    Schema.is(range)(msg) ? { ...model, days: msg } : { ...model, metric: msg },
  view: (h, { days, metric: selected }) => {
    const money = selected === "Fines";
    const points = h.props.points.slice(-days);
    const stride = days === 365 ? 7 : 1;
    const bars = [];

    for (let i = 0; i < points.length; i += stride) {
      const group = points.slice(i, i + stride);
      const [first] = group;
      const last = group.at(-1);

      if (last !== undefined) {
        const amount = group.reduce(
          (sum, p) => sum + (money ? p.totalCents : p.count),
          0
        );

        bars.push({
          date: first.date,
          end: last.date,
          value: money ? amount / 100 : amount,
        });
      }
    }

    const total = bars.reduce((sum, b) => sum + b.value, 0);
    const peak = Math.max(4, ...bars.map((b) => b.value));
    const unit = 10 ** Math.floor(Math.log10(peak / 4));
    const step = Math.ceil(peak / 4 / unit) * unit;
    const [first] = points;
    const last = points.at(-1);

    if (last === undefined) {
      return h.p.children("No daily records available.");
    }

    return h.section.class("activity").children(
      h.div.class("heading").children(
        h.h2.children("Ticket activity"),
        h.div.class("switches").children(
          ...ranges.map((n) =>
            h.button
              .attr("aria-pressed", days === n ? "true" : "false")
              .on("click", n)
              .children(n === 365 ? "1 year" : `${n}d`)
          )
        )
      ),
      h.div.class("chart-meta").children(
        h.div.children(
          h.strong.children(format(total, money)),
          h.span.children(
            `  ${shortDate(first.date)} – ${formatAucklandDateKey(last.date, "d MMM yyyy")}`
          )
        ),
        h.div.class("metrics").children(
          ...(["Tickets", "Fines"] as const).map((m) =>
            h.button
              .attr("aria-pressed", selected === m ? "true" : "false")
              .on("click", m)
              .children(m)
          )
        )
      ),
      h.div.class("plot").children(
        ...[0, 1, 2, 3, 4].map((n) =>
          h.div
            .class("rule")
            .style({ bottom: `${n * 25}%` })
            .children(h.span.children(format(step * n, money)))
        ),
        h.div.class("bars").children(
          ...bars.map((b, i) => {
            const suffix = b.end === b.date ? "" : ` – ${shortDate(b.end)}`;

            const label = `${shortDate(b.date)}${suffix} · ${format(b.value, money)}`;

            const right = i > bars.length * 0.75 ? "late" : "";

            return h.button
              .class(i < bars.length * 0.25 ? "early" : right)
              .attr("aria-label", label)
              .children(
                h.span
                  .class("bar")
                  .style({ height: `${(100 * b.value) / (4 * step)}%` }),
                h.span.class("tip").children(label)
              );
          })
        )
      ),
      h.div
        .class("dates")
        .children(
          ...[0, 0.25, 0.5, 0.75, 1].map((f) =>
            h.span.children(
              shortDate(
                points[Math.round(f * (points.length - 1))]?.date ?? first.date
              )
            )
          )
        ),
      h.p
        .class("caption")
        .children(
          stride === 1
            ? "Daily totals · New Zealand time"
            : "Seven-day totals · Final bar covers the remaining day"
        )
    );
  },
});

const mountActivity = Effect.fn("mountActivity")(function* mountActivity(
  element: HTMLDivElement,
  latest: { current: typeof props.Type },
  send: { current: ((value: typeof props.Type) => void) | null }
) {
  const root = yield* BrowserHost.mountEffect(
    Activity,
    latest.current,
    element
  );

  send.current = root.setProps;
  root.setProps(latest.current);
  yield* Effect.never;
});

/**
 * Keep chart selections while the live feed replaces its data.
 * @returns The Effect UI mount point.
 */
export const ActivityChart = ({ points }: { points: DailyStatPoint[] }) => {
  const target = useRef<HTMLDivElement>(null);
  const latest = useRef({ points });
  const send = useRef<((value: typeof props.Type) => void) | null>(null);
  useEffect(() => {
    latest.current = { points };
    send.current?.({ points });
  }, [points]);
  useEffect(() => {
    const element = target.current;

    const fiber = Effect.runFork(
      element === null
        ? Effect.void
        : Effect.scoped(mountActivity(element, latest, send))
    );

    return () => {
      send.current = null;
      Effect.runFork(Fiber.interrupt(fiber));
    };
  }, []);

  return <div ref={target} />;
};
