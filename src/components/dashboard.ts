import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { source } from "@/client/guide";
import { fullDashboardMessageSchema } from "@/contracts/public-api";
import type { FullDashboardMessage } from "@/contracts/public-api";
import {
  formatAucklandDateKey,
  formatAucklandInstant,
} from "@/lib/auckland-time";
import {
  resolveChartBreakdowns,
  resolveChartStreetItems,
} from "@/lib/chart-breakdowns";
import { moneyFmt, numberFmt } from "@/lib/format";
import { reportedActivity } from "@/lib/reported-activity";

import { Activity } from "./activity";
import { Monthly } from "./monthly";
import { Patterns } from "./patterns";
import { Tickets, ticketSchema } from "./tickets";

const categories = {
  offenceCategories: "Categories",
  offences: "Offences",
  streets: "Streets",
  suburbs: "Suburbs",
  towed: "Towing",
  vehicleMakes: "Vehicle makes",
  vehicleTypes: "Vehicle types",
};

const category = Schema.Literals([
  "streets",
  "suburbs",
  "offences",
  "offenceCategories",
  "vehicleMakes",
  "vehicleTypes",
  "towed",
]);

const action = Schema.Literals(["theme", "more"]);

const snapshot = Schema.declare<FullDashboardMessage>(
  (value): value is FullDashboardMessage =>
    fullDashboardMessageSchema.safeParse(value).success
);

export const dashboardProps = Schema.Struct({
  cached: Schema.Boolean,
  error: Schema.String,
  hasMore: Schema.Boolean,
  light: Schema.Boolean,
  loading: Schema.Boolean,
  rows: Schema.Array(ticketSchema),
  snapshot: Schema.NullOr(snapshot),
});

const syncLabel = (date: string | null) =>
  date === null
    ? "Waiting for sync"
    : formatAucklandInstant(date, "d MMM yyyy, h:mm a");

const number = (n: number) => numberFmt.format(n);
const datePattern = "d MMM yyyy";

export const Dashboard = Html.component({
  events: action,
  message: Schema.Union([action, category, Schema.Literal("expand")]),
  model: Schema.Struct({ choice: category, expanded: Schema.Boolean }),
  name: "Dashboard",
  props: dashboardProps,
}).make({
  init: () => ({ choice: "streets", expanded: false }),
  update: ($, message) => {
    if (Schema.is(action)(message)) {
      return $.emit(message);
    }

    if (message === "expand") {
      return { ...$.model, expanded: !$.model.expanded };
    }

    return { choice: message, expanded: false };
  },
  view: (h, { choice, expanded }) => {
    const {
      snapshot: data,
      light,
      cached,
      error,
      rows,
      loading,
      hasMore,
    } = h.props;

    const header = h.header.children(
      h.a
        .attr("href", "/")
        .attr("data-slot", "identity")
        .children(h.span.children("P"), "Hamilton parking"),
      h.nav.children(
        h.a.attr("href", "#activity").children("Activity"),
        h.a.attr("href", "#patterns").children("Patterns"),
        h.a.attr("href", "#tickets").children("Tickets"),
        h.a.attr("href", "/docs").children("API docs ↗")
      ),
      h.button
        .class("theme")
        .on("click", "theme")
        .children(light ? "◐ Dark" : "◑ Light")
    );

    const notice =
      error.length > 0 ? h.p.attr("role", "alert").children(error) : "";

    if (data === null) {
      return h.div
        .attr("data-slot", "report")
        .children(
          header,
          notice,
          h.output.children("Loading parking records…")
        );
    }

    const { live } = data;

    const end =
      live.lastRecordAt === null
        ? null
        : formatAucklandInstant(live.lastRecordAt, "yyyy-MM-dd");

    const { points, month, week } = reportedActivity(
      data.dailyTrend ?? [],
      end
    );

    const [first] = points;

    const through =
      end === null ? "—" : formatAucklandDateKey(end, datePattern);

    const period =
      points.length > 0
        ? `${formatAucklandDateKey(first.date, datePattern)} – ${through}`
        : "Available records";

    const stats = [
      ["Tickets issued", number(live.allTimeTotal), "All time"],
      [
        "Fines issued",
        moneyFmt.format(live.allTimeAmountCents / 100),
        "All time · NZD",
      ],
      ["Last 30 days", number(month), "Tickets"],
      ["Last 7 days", number(week), "Tickets"],
    ];

    const list = {
      ...resolveChartBreakdowns(data),
      streets: resolveChartStreetItems(data),
    }[choice].toSorted((a, b) => b.count - a.count);

    const peak = Math.max(1, list[0]?.count ?? 0);
    const busy = loading ? "true" : "false";
    const loadLabel = loading ? "Loading…" : "Load archive records";
    const expandedState = expanded ? "true" : "false";
    const moreLabel = expanded ? "Show fewer" : `View all ${list.length}`;

    const sync = syncLabel(live.lastSyncedAt);

    return h.div.attr("data-slot", "report").children(
      h.a
        .class("skip-link")
        .attr("href", "#dashboard")
        .children("Skip to dashboard"),
      header,
      h.main.id("dashboard").children(
        h.div.attr("data-slot", "mast").children(
          h.div.children(
            h.p.attr("data-slot", "eyebrow").children("Hamilton, New Zealand"),
            h.h1.children("Parking infringements")
          ),
          h.div
            .attr("data-slot", "stamp")
            .attr("aria-live", "polite")
            .children(
              h.strong.children(`Records through ${through}`),
              h.p.children(
                cached ? "Saved copy · " : "",
                `Synced ${sync} NZ time`
              )
            )
        ),
        notice,
        h.dl
          .attr("data-slot", "totals")
          .children(
            ...stats.map(([label, value, hint]) =>
              h.div.children(
                h.dt.children(label),
                h.dd.children(value),
                h.dd.children(hint)
              )
            )
          ),
        h.div
          .attr("data-slot", "analysis")
          .id("activity")
          .children(
            Activity(h, { props: { points } }),
            h.section.id("rankings").children(
              h.div.class("heading").children(
                h.h2.children("Rankings"),
                h.select
                  .attr("aria-label", "Rank tickets by")
                  .value(choice)
                  .on("change", ({ value }) =>
                    Schema.is(category)(value) ? value : choice
                  )
                  .children(
                    ...Object.entries(categories).map(([key, name]) =>
                      h.option.attr("value", key).children(name)
                    )
                  )
              ),
              h.p.class("caption").children(period),
              list.length === 0 ? "No records available." : "",
              h.ol.children(
                ...list
                  .slice(0, expanded ? list.length : 6)
                  .map(({ label, count }, i) =>
                    h.li.children(
                      h.span
                        .attr("data-slot", "ordinal")
                        .children(String(i + 1).padStart(2, "0")),
                      h.div.children(
                        h.div
                          .attr("data-slot", "rank-name")
                          .children(label, h.b.children(number(count))),
                        h.div
                          .class("rank-line")
                          .children(
                            h.span.style({ width: `${(count * 100) / peak}%` })
                          )
                      )
                    )
                  )
              ),
              list.length > 6
                ? h.button
                    .attr("data-slot", "expand")
                    .attr("aria-expanded", expandedState)
                    .on("click", "expand")
                    .children(moreLabel)
                : ""
            )
          ),
        Patterns(h, { props: { points } }),
        Monthly(h, { props: { points } }),
        h.section.id("tickets").children(
          h.div
            .class("heading")
            .children(
              h.h2.children("Recent tickets"),
              h.span
                .class("caption")
                .children(`${data.recentInfringements.length} records`)
            ),
          Tickets(h, {
            key: "recent",
            props: { rows: data.recentInfringements },
          }),
          h.h3.class("archive-title").children("Ticket archive"),
          h.p
            .class("caption")
            .children(
              "Historical records in storage order, starting in 2006. Sort columns to compare loaded tickets."
            ),
          rows.length > 0
            ? Tickets(h, { key: "archive", props: { rows } })
            : "",
          hasMore
            ? h.button
                .class("load")
                .attr("aria-disabled", busy)
                .on("click", "more")
                .children(loadLabel)
            : ""
        )
      ),
      h.footer.children(
        h.a.attr("href", source).children("Hamilton City Council Open Data ↗"),
        h.a.attr("href", "/docs").children("API documentation"),
        h.a
          .attr("href", "https://creativecommons.org/licenses/by/4.0/")
          .children("CC BY 4.0")
      )
    );
  },
});
