export const origin = "https://hcc-parking.mynameistito.com";

export const endpoints = [
  [
    "Dashboard",
    "dashboard",
    "Full snapshot. Read live.lastSyncedAt for the sync time and live.lastRecordAt for the latest ticket. dailyTrend contains date, count and totalCents. Use streets, chartBreakdowns and recentInfringements for local lookups.",
  ],
  [
    "Totals",
    "stats/live",
    "Read data.allTimeTotal and data.allTimeAmountCents. Rolling totals here end on the sync date. The dashboard chart ends on the last reported ticket.",
  ],
  [
    "Daily totals",
    "stats/daily?days=30",
    "Set days up to 730. Use the returned dates to check coverage. Custom from and to parameters require authentication.",
  ],
  [
    "Top offences",
    "stats/top?groupBy=offence&limit=10",
    "groupBy accepts street or offence. Public limit up to 20. The window parameter requires authentication.",
  ],
  [
    "Ticket archive",
    "infringements/recent?page=1&limit=10",
    "Despite the route name, the seed archive starts in 2006. For the latest 50 tickets use dashboard.recentInfringements. Pages start at 1. Limit up to 1000. Look in data for occurredAt, street, offenceDescription and amountCents.",
  ],
  [
    "Street rankings",
    "locations/streets?limit=10",
    "Ranked streets. Limit up to 50.",
  ],
  [
    "Suburb rankings",
    "locations/suburbs?limit=10",
    "Ranked suburbs. Limit up to 50.",
  ],
  [
    "Map points",
    "locations/map?limit=10",
    "Approximate street locations where coordinates exist. Limit up to 100.",
  ],
  [
    "Vehicle rankings",
    "vehicles/top?limit=10",
    "Vehicle makes and models. Limit up to 50.",
  ],
  [
    "Find a street",
    "browse/streets?q=Victoria&page=1&limit=10",
    "Search with q. Optional suburb. All browse routes accept page, limit up to 100 and sort=count or sort=name.",
  ],
  ["Find a suburb", "browse/suburbs?q=Hamilton", "Search suburb names with q."],
  ["Find a vehicle", "browse/vehicles?q=Toyota", "Search vehicles with q."],
  [
    "Streets in a suburb",
    "explore/suburbs/Hamilton%20Central/streets?limit=10",
    "Replace the suburb with a URL-encoded name. Accepts browse parameters.",
  ],
  [
    "Filtered tickets",
    "explore/infringements?street=Victoria%20St&limit=5",
    "Supply street, suburb or vehicleMake. Optional vehicleModel, page and limit up to 50. Missing required filters return 400.",
  ],
  [
    "Snapshot status",
    "cache",
    "Check stored data freshness and source metadata.",
  ],
  ["Store health", "health", "Read service status and record count."],
  ["Liveness", "health/live", "Check whether the Worker responds."],
] as const;

export const socketUrl = "wss://hcc-parking.mynameistito.com/api/v1/live/ws";

export const source =
  "https://data-waikatolass.opendata.arcgis.com/datasets/hcc::infringement/about";

export const notes = [
  "Public GET requests return JSON and need no API key. Use the dashboard snapshot first. Some browse, map and filtered indexes may be empty even when the snapshot has records. An empty result alone does not establish that no tickets were issued.",
  "Dates use Pacific/Auckland. Divide cents by 100 for NZ dollars. Fines issued are not payments collected. The daily sync starts at 17:00 UTC. Publication can lag, so exclude days after the latest ticket when comparing periods.",
  "The dashboard is a derived snapshot of Hamilton City Council open data, licensed under CC BY 4.0. Attribute Hamilton City Council and identify any changes.",
];

export const lookup = `curl -s '${origin}/api/v1/dashboard' | jq '.streets[] | select(.street == "Victoria St")'`;
