export const BACKUP_OVERDUE_DAYS = 30;
export const BACKUP_REMINDER_SNOOZE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

/**
 * A backup is overdue when the user has data and no export happened within the last 30 days.
 * Missing, invalid or future-dated timestamps count as "never exported" / "not overdue" respectively.
 */
export function isBackupOverdue(lastExportAt: string | null | undefined, hasData: boolean, now: Date): boolean {
  if (!hasData) {
    return false;
  }

  const last = parseTimestamp(lastExportAt);
  if (last === null) {
    return true;
  }

  return now.getTime() - last > BACKUP_OVERDUE_DAYS * DAY_MS;
}

/** The reminder is shown when the backup is overdue and it was not dismissed within the snooze window. */
export function shouldShowBackupReminder(
  lastExportAt: string | null | undefined,
  dismissedAt: string | null | undefined,
  hasData: boolean,
  now: Date
): boolean {
  if (!isBackupOverdue(lastExportAt, hasData, now)) {
    return false;
  }

  const dismissed = parseTimestamp(dismissedAt);
  if (dismissed === null) {
    return true;
  }

  return now.getTime() - dismissed > BACKUP_REMINDER_SNOOZE_DAYS * DAY_MS;
}
