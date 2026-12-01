import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { LeaderHealthDb } from "./db";

const DB_NAME = "leader-health-loop";

describe("LeaderHealthDb migration", () => {
  afterEach(async () => {
    await Dexie.delete(DB_NAME);
  });

  it("opens a version 2 database created earlier without losing data", async () => {
    const legacy = new Dexie(DB_NAME);
    legacy.version(2).stores({
      dailyLogs: "&date",
      weeklyCheckIns: "&weekStartDate",
      workoutLogs: "++id,date,dateTime,type"
    });
    await legacy.table("dailyLogs").add({ date: "2026-01-05", energy: 4, sleepOk: true });
    await legacy.table("weeklyCheckIns").add({ weekStartDate: "2026-01-05", weightKg: 80 });
    await legacy
      .table("workoutLogs")
      .add({ date: "2026-01-05", dateTime: "2026-01-05T12:00:00.000Z", type: "walk" });
    legacy.close();

    const current = new LeaderHealthDb();
    await current.open();

    expect(await current.dailyLogs.get("2026-01-05")).toMatchObject({ energy: 4, sleepOk: true });
    expect(await current.weeklyCheckIns.get("2026-01-05")).toMatchObject({ weightKg: 80 });
    expect(await current.workoutLogs.where("date").equals("2026-01-05").count()).toBe(1);
    current.close();
  });
});
