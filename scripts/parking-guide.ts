import { writeFile } from "node:fs/promises";

import {
  endpoints,
  lookup,
  notes,
  origin,
  socketUrl,
  source,
} from "../src/client/guide";

const links = endpoints.map(
  ([name, path, info]) => `- [${name}](${origin}/api/v1/${path}): ${info}`
);

await writeFile(
  "public/llms.txt",
  [
    "# Hamilton parking infringements",
    "> Public parking and traffic infringement statistics for Hamilton, New Zealand.",
    ...notes,
    "## Start here",
    `- [Dashboard](${origin}/)\n- [API documentation](${origin}/docs)\n- [Hamilton City Council data](${source})\n- [Licence](https://creativecommons.org/licenses/by/4.0/)`,
    "## Street lookup",
    lookup,
    "## Public JSON endpoints",
    links.join("\n"),
    "## WebSocket",
    `${socketUrl} sends full snapshots. Send ping every 30 seconds. Ignore non-snapshot messages. Fall back to GET /api/v1/dashboard on disconnect.\n`,
  ].join("\n\n")
);
