// `npm test` runs the node project twice: TZ=UTC and TZ=Europe/Helsinki (T-004).
// Jest workers can't change zone at runtime, so zone-specific blocks check the current one.
export const currentZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const inZone = (zone: string) => currentZone === zone || process.env.TZ === zone;
export const describeInZone = (zone: string) => (inZone(zone) ? describe : describe.skip);
