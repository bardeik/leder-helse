import { beforeEach, describe, expect, it } from "vitest";
import {
  dismissBackupReminder,
  getBackupReminderDismissedAt,
  getLastExportAt,
  recordBackupExport
} from "@/features/settings/backupReminder";

describe("backup reminder storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("stores last export and dismissal timestamps", () => {
    expect(getLastExportAt()).toBeNull();
    recordBackupExport(new Date("2026-06-01T10:00:00.000Z"));
    dismissBackupReminder(new Date("2026-06-02T10:00:00.000Z"));
    expect(getLastExportAt()).toBe("2026-06-01T10:00:00.000Z");
    expect(getBackupReminderDismissedAt()).toBe("2026-06-02T10:00:00.000Z");
  });
});
