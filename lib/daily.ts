export const dailyRoundLimit = 7;

const dayOffsetMilliseconds = 6 * 60 * 60 * 1000;

export function dailyDate(now = new Date()) {
  return new Date(now.getTime() - dayOffsetMilliseconds).toISOString().slice(0, 10);
}

export function dailyOrderSeed(date: string) {
  const day = Number(date.replaceAll("-", ""));
  return (Math.imul(day ^ (day >>> 15), 0x5bd1e995) >>> 0) % 2147483647 || 1;
}
