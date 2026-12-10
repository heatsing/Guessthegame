export const dailyRoundLimit = 7;

const hour = 60 * 60 * 1000;

export function dailyDate(now = new Date(), gameSlug = "guess-the-color") {
  // Size and plant keep their existing UTC−6 schedule.
  const offsetHours = gameSlug === "guess-the-size" || gameSlug === "guess-the-plant" ? -6 : 8;
  return new Date(now.getTime() + offsetHours * hour).toISOString().slice(0, 10);
}

export function dailyOrderSeed(date: string) {
  const day = Number(date.replaceAll("-", ""));
  return (Math.imul(day ^ (day >>> 15), 0x5bd1e995) >>> 0) % 2147483647 || 1;
}
