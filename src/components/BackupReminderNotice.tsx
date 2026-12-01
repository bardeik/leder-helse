"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getStorageSummary } from "@/data/backup";
import { shouldShowBackupReminder } from "@/domain/backupReminder";
import {
  BACKUP_REMINDER_EVENT,
  dismissBackupReminder,
  getBackupReminderDismissedAt,
  getLastExportAt
} from "@/features/settings/backupReminder";
import { useTranslation } from "@/i18n/LanguageProvider";

export function BackupReminderNotice({ linkToSettings = false }: { linkToSettings?: boolean }) {
  const { translations: t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function evaluate() {
      try {
        const summary = await getStorageSummary();
        const hasData = summary.dailyLogs + summary.weeklyCheckIns + summary.workoutLogs > 0;
        if (!cancelled) {
          setVisible(shouldShowBackupReminder(getLastExportAt(), getBackupReminderDismissedAt(), hasData, new Date()));
        }
      } catch {
        if (!cancelled) {
          setVisible(false);
        }
      }
    }

    void evaluate();
    window.addEventListener(BACKUP_REMINDER_EVENT, evaluate);
    return () => {
      cancelled = true;
      window.removeEventListener(BACKUP_REMINDER_EVENT, evaluate);
    };
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <section className="card appear backup-reminder" role="status" aria-label={t.backupReminder.title}>
      <strong>{t.backupReminder.title}</strong>
      <p>
        {t.backupReminder.body}{" "}
        {linkToSettings ? <Link href="/settings">{t.backupReminder.settingsLink}</Link> : null}
      </p>
      <button className="secondary" type="button" onClick={() => dismissBackupReminder()}>
        {t.backupReminder.dismissButton}
      </button>
    </section>
  );
}
