export function formatDateWithOffset(date: Date, offsetMinutes: number): string {
  const adjusted = new Date(date.getTime() - offsetMinutes * 60000);
  const year = adjusted.getUTCFullYear();
  const month = String(adjusted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(adjusted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toEpochDay(ymd: string): number {
  const parts = ymd.split('-');
  const y = parseInt(parts[0] || '1970', 10);
  const m = parseInt(parts[1] || '1', 10) - 1;
  const d = parseInt(parts[2] || '1', 10);
  return Math.floor(Date.UTC(y, m, d) / 86400000);
}

export function calculateQualifyingStreaks(
  qualifyingDatesSet: Set<string>,
  todayStr: string,
): {
  currentStreak: number;
  longestStreak: number;
} {
  if (qualifyingDatesSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const sortedDates = Array.from(qualifyingDatesSet).sort();
  let longestStreak = 1;
  let currentRun = 1;

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDay = toEpochDay(sortedDates[i - 1]!);
    const currDay = toEpochDay(sortedDates[i]!);
    if (currDay - prevDay === 1) {
      currentRun++;
      if (currentRun > longestStreak) {
        longestStreak = currentRun;
      }
    } else if (currDay > prevDay) {
      currentRun = 1;
    }
  }

  const todayEpoch = toEpochDay(todayStr);
  const epochSet = new Set(sortedDates.map((d) => toEpochDay(d)));

  let cursorEpoch = epochSet.has(todayEpoch)
    ? todayEpoch
    : epochSet.has(todayEpoch - 1)
      ? todayEpoch - 1
      : -1;

  let currentStreak = 0;
  while (cursorEpoch >= 0 && epochSet.has(cursorEpoch)) {
    currentStreak++;
    cursorEpoch--;
  }

  return { currentStreak, longestStreak };
}
