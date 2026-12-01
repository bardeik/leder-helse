const LAST_EXPORT_KEY = "leader-health-last-export";
const DISMISSED_KEY = "leader-health-backup-reminder-dismissed";
export const BACKUP_REMINDER_EVENT = "leader-health-backup-reminder-change";

function readItem(key: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable (private mode / quota); the reminder is best-effort.
  }
  window.dispatchEvent(new Event(BACKUP_REMINDER_EVENT));
}

export function getLastExportAt(): string | null {
  return readItem(LAST_EXPORT_KEY);
}

export function getBackupReminderDismissedAt(): string | null {
  return readItem(DISMISSED_KEY);
}

export function recordBackupExport(now = new Date()) {
  writeItem(LAST_EXPORT_KEY, now.toISOString());
}

export function dismissBackupReminder(now = new Date()) {
  writeItem(DISMISSED_KEY, now.toISOString());
}
