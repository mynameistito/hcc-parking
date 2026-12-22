import { Schema } from "effect";
import { Html } from "effect/ui/html";

import {
  endpoints,
  lookup,
  notes,
  origin,
  socketUrl,
  source,
} from "@/client/guide";

export const Docs = Html.component({
  message: Schema.String,
  model: Schema.String,
  name: "ApiGuide",
}).make({
  init: () => "",
  update: (_, search) => search,
  view: (h, search) => {
    const matches = endpoints.filter((row) =>
      row.join(" ").toLowerCase().includes(search.toLowerCase().trim())
    );

    return h.main
      .id("dashboard")
      .class("docs")
      .children(
        h.p.attr("data-slot", "eyebrow").children("Developers / v1"),
        h.h1.children("Public API"),
        h.p.children(
          h.a.attr("href", "/").children("Dashboard"),
          "  /  ",
          h.a.attr("href", "/llms.txt").children("llms.txt"),
          "  /  ",
          h.a.attr("href", source).children("Council dataset ↗")
        ),
        ...notes.map((note) => h.p.children(note)),
        h.h2.children("Look up Victoria St"),
        h.pre.children(h.code.children(lookup)),
        h.p.children(
          "For individual tickets, open ",
          h.a
            .attr(
              "href",
              "/api/v1/explore/infringements?street=Victoria%20St&limit=5"
            )
            .children("five matching records"),
          "."
        ),
        h.h2.children("HTTP endpoints"),
        h.p.children(
          "Open a request to see its JSON response. Base URL ",
          h.code.children(`${origin}/api/v1`)
        ),
        h.input
          .attr("type", "search")
          .attr("aria-label", "Filter endpoints")
          .attr("placeholder", "Filter by path or topic")
          .value(search)
          .on("input", ({ value }) => value),
        ...matches.map(([name, path, info]) =>
          h.article.children(
            h.h3.children(name),
            h.a.attr("href", `/api/v1/${path}`).children(`GET /api/v1/${path}`),
            h.p.children(info)
          )
        ),
        matches.length === 0 ? "No matching endpoints." : "",
        h.h2.children("WebSocket"),
        h.pre.children(socketUrl),
        h.p.children(
          "Listen for full JSON snapshots. Send ping every 30 seconds and ignore non-snapshot replies. Fall back to GET /dashboard if disconnected."
        )
      );
  },
});
