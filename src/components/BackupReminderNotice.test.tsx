import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackupReminderNotice } from "@/components/BackupReminderNotice";
import { getStorageSummary } from "@/data/backup";
import { BACKUP_REMINDER_EVENT, recordBackupExport } from "@/features/settings/backupReminder";
import { getTranslation } from "@/i18n/locales";

vi.mock("@/data/backup", () => ({
  getStorageSummary: vi.fn()
}));

const summary = vi.mocked(getStorageSummary);
const t = getTranslation("no").backupReminder;

describe("BackupReminderNotice", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    window.localStorage.clear();
    summary.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("does not show a reminder when there is no data", async () => {
    summary.mockResolvedValue({ dailyLogs: 0, weeklyCheckIns: 0, workoutLogs: 0 });

    await act(async () => {
      render(<BackupReminderNotice />);
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows overdue data, links to settings, and dismisses on request", async () => {
    summary.mockResolvedValue({ dailyLogs: 1, weeklyCheckIns: 0, workoutLogs: 0 });

    await act(async () => {
      render(<BackupReminderNotice linkToSettings />);
    });

    expect(screen.getByRole("status", { name: t.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: t.settingsLink })).toHaveAttribute("href", "/settings");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: t.dismissButton }));
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("re-evaluates the reminder after a backup export", async () => {
    summary.mockResolvedValue({ dailyLogs: 0, weeklyCheckIns: 1, workoutLogs: 0 });

    await act(async () => {
      render(<BackupReminderNotice />);
    });
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await act(async () => {
      recordBackupExport();
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("hides the reminder if reading the storage summary fails", async () => {
    summary.mockResolvedValueOnce({ dailyLogs: 0, weeklyCheckIns: 0, workoutLogs: 1 });
    summary.mockRejectedValueOnce(new Error("storage unavailable"));

    await act(async () => {
      render(<BackupReminderNotice />);
    });
    expect(screen.getByRole("status")).toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new Event(BACKUP_REMINDER_EVENT));
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("removes its event listener when unmounted", async () => {
    summary.mockResolvedValue({ dailyLogs: 1, weeklyCheckIns: 0, workoutLogs: 0 });
    let unmount: () => void = () => undefined;

    await act(async () => {
      ({ unmount } = render(<BackupReminderNotice />));
    });
    unmount();
    window.dispatchEvent(new Event(BACKUP_REMINDER_EVENT));

    expect(summary).toHaveBeenCalledOnce();
  });
});
