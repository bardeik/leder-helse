import { describe, expect, it } from "vitest";
import { isBackupOverdue, shouldShowBackupReminder } from "@/domain/backupReminder";

const now = new Date("2026-06-30T12:00:00.000Z");

describe("isBackupOverdue", () => {
  it("is never overdue without data", () => {
    expect(isBackupOverdue(null, false, now)).toBe(false);
  });

  it("is overdue when there is data and no export has been recorded", () => {
    expect(isBackupOverdue(null, true, now)).toBe(true);
    expect(isBackupOverdue("garbage", true, now)).toBe(true);
  });

  it("is not overdue within 30 days and overdue after", () => {
    expect(isBackupOverdue("2026-06-01T12:00:00.000Z", true, now)).toBe(false);
    expect(isBackupOverdue("2026-05-31T12:00:00.000Z", true, now)).toBe(false);
    expect(isBackupOverdue("2026-05-31T11:59:59.000Z", true, now)).toBe(true);
  });
});

describe("shouldShowBackupReminder", () => {
  it("hides the reminder while snoozed and shows it again after 7 days", () => {
    expect(shouldShowBackupReminder(null, "2026-06-29T12:00:00.000Z", true, now)).toBe(false);
    expect(shouldShowBackupReminder(null, "2026-06-22T11:00:00.000Z", true, now)).toBe(true);
  });

  it("stays hidden when the backup is recent", () => {
    expect(shouldShowBackupReminder("2026-06-29T12:00:00.000Z", null, true, now)).toBe(false);
  });
});
