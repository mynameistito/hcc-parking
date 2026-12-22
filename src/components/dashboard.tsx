import { Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";

import { ActivityChart } from "@/components/activity";
import { LatestInstances } from "@/components/latest-instances";
import { Button } from "@/components/ui/button";
import type {
  ChartBreakdowns,
  DailyStatPoint,
  PublicLiveStats,
  PublicInfringement,
  TopItem,
} from "@/contracts/public-api";
import { EMPTY_CHART_BREAKDOWNS } from "@/contracts/public-api";
import {
  formatAucklandInstant,
  formatAucklandDateKey,
} from "@/lib/auckland-time";
import { reportedActivity } from "@/lib/reported-activity";
import type { PaceTrends } from "@/lib/trend-window";

/**
 * Live transport availability and cached fallback state.
 */
export type DashboardConnectionStatus = "live" | "cached" | "connecting";

/**
 * Dashboard data readiness and refresh state.
 */
export type DashboardDataStatus = "loading" | "ready" | "updating";

interface DashboardProps {
  live: PublicLiveStats;
  dailyTrend: DailyStatPoint[];
  paceTrends?: PaceTrends;
  chartBreakdowns?: ChartBreakdowns;
  streets: TopItem[];
  recentInfringements: PublicInfringement[];
  recentInfringementsTotal?: number;
  connectionStatus?: DashboardConnectionStatus;
  dataStatus?: DashboardDataStatus;
  error?: string | null;
}

type ThemeMode = "dark" | "light";

const getInitialTheme = (): ThemeMode => {
  if (typeof window === "undefined") {
    return "dark";
  }

  return window.localStorage.getItem("hcc-theme") === "dark" ? "dark" : "light";
};

const ThemeToggle = () => {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme !== "dark");
    window.localStorage.setItem("hcc-theme", theme);
  }, [theme]);

  const isLight = theme !== "dark";

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        setTheme(isLight ? "dark" : "light");
      }}
      aria-label={`Switch to ${isLight ? "dark" : "light"} mode`}
    >
      {isLight ? (
        <Moon data-icon="inline-start" aria-hidden="true" />
      ) : (
        <Sun data-icon="inline-start" aria-hidden="true" />
      )}
      {isLight ? "Dark" : "Light"}
    </Button>
  );
};

const datePattern = "d MMM yyyy";

const number = (v: number) => v.toLocaleString("en-NZ");

const categories = [
  ["Streets", "streets"],
  ["Suburbs", "suburbs"],
  ["Offences", "offences"],
  ["Categories", "offenceCategories"],
  ["Vehicle makes", "vehicleMakes"],
  ["Vehicle types", "vehicleTypes"],
  ["Towing", "towed"],
] as const;

const Rankings = ({
  items,
  period,
}: {
  items: ChartBreakdowns & { streets: TopItem[] };
  period: string;
}) => {
  const [choice, setChoice] =
    useState<(typeof categories)[number][1]>("streets");

  const [expanded, setExpanded] = useState(false);
  const list = items[choice].toSorted((a, b) => b.count - a.count);
  const max = list[0]?.count ?? 0;

  return (
    <section id="rankings">
      <div data-slot="heading">
        <h2>Rankings</h2>
        <select
          aria-label="Rank tickets by"
          value={choice}
          onChange={(event) => {
            const next = categories.find(
              ([, key]) => key === event.target.value
            );

            if (next) {
              setChoice(next[1]);
              setExpanded(false);
            }
          }}
        >
          {categories.map(([name, key]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <p data-slot="caption">{period}</p>
      <ol>
        {list
          .slice(0, expanded ? list.length : 6)
          .map(({ label, count }, i) => (
            <li key={label}>
              <span data-slot="ordinal">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <div data-slot="rank-name">
                  {label}
                  <b>{number(count)}</b>
                </div>
                <meter
                  data-slot="track"
                  aria-label={label}
                  min={0}
                  max={Math.max(1, max)}
                  value={count}
                />
              </div>
            </li>
          ))}
      </ol>
      {list.length === 0 ? <p>No records available.</p> : null}
      {list.length > 6 ? (
        <button
          data-slot="expand"
          type="button"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded);
          }}
        >
          {expanded ? "Show fewer" : `View all ${list.length}`}
        </button>
      ) : null}
    </section>
  );
};

/**
 * @returns The latest published Hamilton parking snapshot.
 */
export const Dashboard = ({
  live,
  dailyTrend,
  chartBreakdowns = EMPTY_CHART_BREAKDOWNS,
  streets,
  recentInfringements,
  recentInfringementsTotal,
  connectionStatus,
  dataStatus,
  error,
}: DashboardProps) => {
  const loading = dataStatus === "loading";

  const end =
    live.lastRecordAt === null
      ? null
      : formatAucklandInstant(live.lastRecordAt, "yyyy-MM-dd");

  const { points, week, month } = reportedActivity(dailyTrend, end);
  const start = dailyTrend[0]?.date;

  const period =
    start !== undefined && end !== null
      ? `${formatAucklandDateKey(start, datePattern)} – ${formatAucklandDateKey(end, datePattern)}`
      : "Available records";

  const stats = [
    ["Tickets issued", number(live.allTimeTotal), "All time"],
    [
      "Fines issued",
      `$${number(Math.round(live.allTimeAmountCents / 100))}`,
      "All time · NZD",
    ],
    ["Last 30 days", number(month), "Tickets"],
    ["Last 7 days", number(week), "Tickets"],
  ];

  return (
    <div data-slot="report">
      <a href="#dashboard" className="skip-link">
        Skip to dashboard
      </a>
      <header>
        <a href="#dashboard" data-slot="identity">
          <span>P</span>Hamilton parking
        </a>
        <nav>
          <a href="#activity">Activity</a>
          <a href="#rankings">Rankings</a>
          <a href="#tickets">Recent tickets</a>
        </nav>
        <ThemeToggle />
      </header>
      <main id="dashboard">
        <div data-slot="mast">
          <div>
            <p data-slot="eyebrow">Hamilton, New Zealand</p>
            <h1>Parking infringements</h1>
          </div>
          <div data-slot="stamp" aria-live="polite">
            <strong>
              {end === null
                ? "Waiting for records"
                : `Records through ${formatAucklandDateKey(end, datePattern)}`}
            </strong>
            <p>
              {connectionStatus === "cached" ? "Saved copy · " : ""}
              {live.lastSyncedAt === null
                ? "Connecting…"
                : `Synced ${formatAucklandInstant(live.lastSyncedAt, "d MMM yyyy, h:mm a")} NZ time`}
            </p>
          </div>
        </div>
        {error !== undefined && error !== null && error.length > 0 ? (
          <p role="alert">{error}</p>
        ) : null}
        <dl data-slot="totals">
          {stats.map(([label, value, hint]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{loading ? "—" : value}</dd>
              <dd>{hint}</dd>
            </div>
          ))}
        </dl>
        <div data-slot="analysis" id="activity">
          {loading ? (
            <output>Loading activity…</output>
          ) : (
            <ActivityChart points={points} />
          )}
          <Rankings items={{ ...chartBreakdowns, streets }} period={period} />
        </div>
        <section id="tickets">
          <h2>Recent tickets</h2>
          <LatestInstances
            recentInfringements={recentInfringements}
            total={recentInfringementsTotal}
            isLoading={loading}
          />
        </section>
      </main>
      <footer>
        <a href="https://data-waikatolass.opendata.arcgis.com/datasets/hcc::infringement/about">
          Hamilton City Council Open Data ↗
        </a>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </footer>
    </div>
  );
};
