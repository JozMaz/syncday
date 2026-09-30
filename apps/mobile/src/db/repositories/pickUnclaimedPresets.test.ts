import { describe, expect, it } from "vitest";
import { pickUnclaimedPresets } from "./pickUnclaimedPresets";

const row = (id: string, name: string, syncStatus: string, edited = false) => ({
  id,
  name,
  syncStatus,
  createdAt: "2026-09-30T08:00:00.000Z",
  updatedAt: edited ? "2026-09-30T09:00:00.000Z" : "2026-09-30T08:00:00.000Z",
});

describe("pickUnclaimedPresets", () => {
  it("picks a fresh local default the account already has", () => {
    expect(
      pickUnclaimedPresets([
        row("server", "Gym", "synced"),
        row("local", "Gym", "pending"),
      ]),
    ).toEqual(["local"]);
  });

  it("keeps defaults the account does not have yet", () => {
    expect(pickUnclaimedPresets([row("local", "Gym", "pending")])).toEqual([]);
  });

  it("keeps a default the user already edited", () => {
    expect(
      pickUnclaimedPresets([
        row("server", "Gym", "synced"),
        row("local", "Gym", "pending", true),
      ]),
    ).toEqual([]);
  });

  it("keeps activities the user made up", () => {
    expect(
      pickUnclaimedPresets([
        row("server", "Piano", "synced"),
        row("local", "Piano", "pending"),
      ]),
    ).toEqual([]);
  });
});
