import { parseFullDashboardMessageJson } from "@/contracts/dashboard-snapshot.ts";
import type { FullDashboardMessage } from "@/contracts/public-api";
import { parseAucklandInstant } from "@/lib/auckland-time";

/**
 * Parse a dashboard socket message into a full snapshot.
 * @param data - Serialized dashboard message.
 * @returns The resulting `FullDashboardMessage | null` value.
 */
export const parseDashboardMessage = (
  data: string
): FullDashboardMessage | null => parseFullDashboardMessageJson(data);

/**
 * Read the timestamp used to order dashboard snapshots.
 * @param message - Validated dashboard snapshot.
 * @returns The computed numeric value.
 */
export const getDashboardSnapshotTime = (
  message: FullDashboardMessage
): number => {
  const source = message.live.lastSyncedAt ?? message.at;

  try {
    return parseAucklandInstant(source).getTime();
  } catch {
    return 0;
  }
};
