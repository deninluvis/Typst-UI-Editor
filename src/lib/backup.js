// When to remind about a backup: documents live only in this browser, so a lost browser loses them.
export const BACKUP_EVERY = 7 * 864e5

export const backupDue = ({ now, lastBackup, firstSeen, snoozedUntil, hasWork }) =>
  hasWork && now >= snoozedUntil && now - (lastBackup || firstSeen) >= BACKUP_EVERY
