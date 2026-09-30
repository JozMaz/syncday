import { ACTIVITY_PRESETS } from "@scheduler/core";

interface PresetCandidate {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  syncStatus: string;
}

const PRESET_NAMES = new Set(ACTIVITY_PRESETS.map((preset) => preset.name));

/** Local, never-edited default activities the account already has a synced copy of. */
export function pickUnclaimedPresets(
  rows: readonly PresetCandidate[],
): string[] {
  const synced = new Set(
    rows.filter((row) => row.syncStatus === "synced").map((row) => row.name),
  );
  return rows
    .filter(
      (row) =>
        row.syncStatus === "pending" &&
        row.createdAt === row.updatedAt &&
        PRESET_NAMES.has(row.name) &&
        synced.has(row.name),
    )
    .map((row) => row.id);
}
