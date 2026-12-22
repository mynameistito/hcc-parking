import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { publicInfringementSchema } from "@/contracts/public-api";
import type { PublicInfringement } from "@/contracts/public-api";
import { formatVehicle, formatOccurrenceInstantShort } from "@/lib/format";
import { resolveOffenceDescription } from "@/lib/offence-catalog";

const columns = ["Date", "Street", "Offence", "Vehicle", "Fine"] as const;
const column = Schema.Literals(columns);

/** Public ticket validated at the Effect UI boundary. */
export const ticketSchema = Schema.declare<PublicInfringement>(
  (value): value is PublicInfringement =>
    publicInfringementSchema.safeParse(value).success
);

const cells = (row: PublicInfringement) => ({
  Date: formatOccurrenceInstantShort(row.occurredAt),
  Fine: `$${(row.amountCents / 100).toLocaleString("en-NZ")}`,
  Offence: resolveOffenceDescription(undefined, row.offenceDescription),
  Street: row.street,
  Vehicle: formatVehicle(row),
});

export const Tickets = Html.component({
  message: column,
  model: Schema.Struct({ desc: Schema.Boolean, key: column }),
  name: "Tickets",
  props: Schema.Struct({ rows: Schema.Array(ticketSchema) }),
}).make({
  init: () => ({ desc: true, key: "Date" }),
  update: ({ model }, key) => ({
    desc: key === model.key ? !model.desc : key === "Date" || key === "Fine",
    key,
  }),
  view: (h, { key, desc }) => {
    const rows = h.props.rows.map((row) => ({ row, text: cells(row) }));

    rows.sort((a, b) => {
      if (key === "Fine") {
        return a.row.amountCents - b.row.amountCents;
      }

      if (key === "Date") {
        return Date.parse(a.row.occurredAt) - Date.parse(b.row.occurredAt);
      }

      return a.text[key].localeCompare(b.text[key], "en-NZ");
    });

    if (desc) {
      rows.reverse();
    }

    const direction = desc ? "descending" : "ascending";
    const arrow = desc ? " ↓" : " ↑";

    return h.div
      .class("table-wrap")
      .children(
        h.table.children(
          h.thead.children(
            h.tr.children(
              ...columns.map((c) =>
                h.th
                  .attr("aria-sort", key === c ? direction : "none")
                  .children(
                    h.button.on("click", c).children(c, key === c ? arrow : "")
                  )
              )
            )
          ),
          h.tbody.children(
            ...rows.map(({ text }) =>
              h.tr.children(
                ...columns.map((c) =>
                  h.td.attr("data-label", c).children(text[c])
                )
              )
            )
          )
        )
      );
  },
});
