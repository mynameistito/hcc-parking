import "@fontsource-variable/geist";
import "./globals.css";
import "./report.css";
import { Effect, Schedule } from "effect";
import { BrowserHost } from "effect/ui/html";

import { Dashboard } from "@/components/dashboard";
import type { dashboardProps } from "@/components/dashboard";
import { Docs } from "@/components/docs";
import type { FullDashboardMessage } from "@/contracts/public-api";

import { fetchRecentInfringements } from "./api";
import {
  getDashboardSnapshotTime,
  parseDashboardMessage,
} from "./dashboard-snapshot";
import {
  getDashboardSnapshotWeight,
  persistDashboardSnapshot,
  readPersistedDashboardSnapshot,
  readPersistedDashboardSnapshotSync,
} from "./dashboard-snapshot-storage";
import { fetchDashboardSnapshot } from "./fetch-dashboard-snapshot";

const root = document.querySelector("#root");

if (root === null) {
  throw new Error("Missing dashboard root");
}

const mountDashboard = Effect.fn("mountDashboard")(function* mountDashboard(
  element: Element
) {
  const saved = readPersistedDashboardSnapshotSync();

  let state: typeof dashboardProps.Type = {
    cached: saved !== null,
    error: "",
    hasMore: true,
    light: document.documentElement.classList.contains("light"),
    loading: false,
    rows: [],
    snapshot: saved,
  };

  let page = 1;
  let socket: WebSocket | null = null;
  let live = false;

  let update = (next: typeof state) => {
    state = next;
  };

  const controller = new AbortController();
  const { signal } = controller;

  const accept = (data: FullDashboardMessage, cached: boolean) => {
    const previous = state.snapshot;

    if (previous !== null) {
      const delta =
        getDashboardSnapshotTime(data) - getDashboardSnapshotTime(previous);

      const emptyRegression =
        getDashboardSnapshotWeight(data) === 0 &&
        getDashboardSnapshotWeight(previous) > 0;

      if (delta < 0 || (cached && delta === 0) || emptyRegression) {
        return;
      }

      if (delta === 0) {
        update({ ...state, cached, error: "" });

        return;
      }
    }

    page = 1;
    update({
      ...state,
      cached,
      error: "",
      hasMore: data.live.allTimeTotal > data.recentInfringements.length,
      loading: false,
      rows: [],
      snapshot: data,
    });

    if (!cached) {
      persistDashboardSnapshot(data);
    }
  };

  const load = async () => {
    if (state.loading || !state.hasMore) {
      return;
    }

    const current = state.snapshot;
    update({ ...state, error: "", loading: true });

    try {
      const result = await fetchRecentInfringements({
        limit: 100,
        page,
        signal,
      });

      if (current !== state.snapshot || signal.aborted) {
        return;
      }

      const records = new Map(
        state.rows.map((row) => [row.infringementNumber, row])
      );

      for (const row of result.data) {
        records.set(row.infringementNumber, row);
      }

      page += 1;
      update({
        ...state,
        hasMore: result.data.length > 0 && records.size < result.total,
        loading: false,
        rows: [...records.values()],
      });
    } catch {
      if (current === state.snapshot && !signal.aborted) {
        update({
          ...state,
          error: "Unable to load more tickets. Try again.",
          loading: false,
        });
      }
    }
  };

  const host = yield* BrowserHost.mountEffect(Dashboard, state, element, {
    onEmit: (event) => {
      if (event === "more") {
        void load();

        return;
      }

      const light = !state.light;
      document.documentElement.classList.toggle("light", light);
      update({ ...state, light });

      try {
        window.localStorage.setItem("hcc-theme", light ? "light" : "dark");
      } catch {
        console.warn("Theme preference could not be saved.");
      }
    },
  });

  update = (next) => {
    state = next;
    host.setProps(state);
  };

  const connect = () => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";

    const ws = new WebSocket(
      `${protocol}://${window.location.host}/api/v1/live/ws`
    );

    socket = ws;
    ws.addEventListener(
      "message",
      (event) => {
        const data = parseDashboardMessage(String(event.data));

        if (data !== null) {
          accept(data, false);
          live = !state.cached;
        }
      },
      { signal }
    );
    ws.addEventListener(
      "error",
      () => {
        ws.close();
      },
      { signal }
    );
    ws.addEventListener(
      "close",
      () => {
        live = false;
        update({ ...state, cached: state.snapshot !== null });
        window.setTimeout(() => {
          if (!signal.aborted) {
            connect();
          }
        }, 3000);
      },
      { signal }
    );
  };

  const refresh = async () => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send("ping");
    }

    if (live) {
      return;
    }

    const result = await fetchDashboardSnapshot(
      "/api/v1/dashboard",
      AbortSignal.any([signal, AbortSignal.timeout(15_000)])
    );

    if (signal.aborted || live) {
      return;
    }

    if (result.ok) {
      accept(result.value, false);
    } else {
      update({
        ...state,
        error: "Unable to refresh records. Retrying automatically.",
      });
    }
  };

  yield* Effect.addFinalizer(() =>
    Effect.sync(() => {
      controller.abort();
      socket?.close();
    })
  );
  yield* Effect.forkScoped(
    Effect.promise(readPersistedDashboardSnapshot).pipe(
      Effect.tap((data) =>
        Effect.sync(() => {
          if (data !== null) {
            accept(data, true);
          }
        })
      )
    )
  );
  connect();
  yield* Effect.promise(refresh).pipe(
    Effect.repeat(Schedule.spaced("30 seconds"))
  );
});

const docs = window.location.pathname.replace(/\/$/u, "") === "/docs";

if (docs) {
  document.title = "Public API · Hamilton parking";
}

const program = docs
  ? BrowserHost.mountEffect(Docs, {}, root).pipe(Effect.andThen(Effect.never))
  : mountDashboard(root);

Effect.runFork(Effect.scoped(program));
