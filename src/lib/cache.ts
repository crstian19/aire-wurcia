const DAY = 86_400_000;

/** Whether a downloaded file can be used again: only when it was fetched after its period was closed. */
export const isFinal = (fetchedAt: number, closedAt: number) => fetchedAt >= closedAt;

/** The regional network corrects a day for about a week. */
export const dayCloses = (day: string) => Date.parse(day) + 8 * DAY;
/** The CAMS model keeps changing for a few days after they pass. */
export const yearCloses = (year: number) => Date.UTC(year + 1, 0, 15);
/** Verified files are replaced once a year, on no fixed date: look again every 30 days. */
export const verifiedCloses = (now: number) => now - 30 * DAY;
