// @vitest-environment happy-dom
import { Effect } from "effect";
import { BrowserHost } from "effect/ui/html";
import { describe, expect, it, vi } from "vitest";

import type { PublicInfringement } from "@/contracts/public-api";

import { Tickets } from "./tickets";

const ticket = (
  infringementNumber: number,
  occurredAt: string,
  amountCents: number
): PublicInfringement => ({
  amountCents,
  infringementNumber,
  isTowed: false,
  occurredAt,
  offenceDescription: `Ticket ${infringementNumber}`,
  street: "Main Street",
  suburb: null,
  town: null,
  vehicleColour: null,
  vehicleMake: null,
  vehicleModel: null,
  vehicleType: null,
});

const rows = [
  ticket(1, "2025-01-01T00:00:00+13:00", 2000),
  ticket(2, "2025-03-01T00:00:00+13:00", 1000),
  ticket(3, "2025-02-01T00:00:00+13:00", 3000),
];

describe("Effect UI ticket table", () => {
  it("sorts occurrence dates and numeric fines in both directions", async () => {
    const container = document.createElement("div");
    document.body.replaceChildren(container);

    const order = async (expected: string) => {
      await vi.waitFor(() => {
        const names = [...container.querySelectorAll("tbody tr")].map(
          (row) => row.querySelectorAll("td")[2]?.textContent
        );

        expect(names.join(",")).toBe(expected);
      });
    };

    try {
      await Effect.runPromise(
        Effect.scoped(
          Effect.gen(function* checkSorting() {
            yield* BrowserHost.mountEffect(Tickets, { rows }, container);
            yield* Effect.promise(async () => {
              await order("Ticket 2,Ticket 3,Ticket 1");

              const buttons =
                container.querySelectorAll<HTMLButtonElement>("th button");

              expect(buttons).toHaveLength(5);
              buttons[0].click();
              await order("Ticket 1,Ticket 3,Ticket 2");
              buttons[0].click();
              await order("Ticket 2,Ticket 3,Ticket 1");
              buttons[4].click();
              await order("Ticket 3,Ticket 1,Ticket 2");
              buttons[4].click();
              await order("Ticket 2,Ticket 1,Ticket 3");
            });
          })
        )
      );
    } finally {
      container.remove();
    }
  });
});
