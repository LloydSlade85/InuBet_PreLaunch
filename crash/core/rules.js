/* inu.bet Originals: money and limits shared by all four games.
   Pure functions, no browser code. Safe to run on the server.
   Money is a whole number of cents. Multipliers are a whole number of hundredths (184 = 1.84x). */

export const RTP_PERCENT = 99;
export const MIN_BET = 10;          // 0.10 USDT
export const MAX_BET = 100_000;     // 1,000 USDT
export const MAX_WIN = 5_000_000;   // 50,000 USDT per bet, stake included

/** Returns null when the bet is allowed, or the reason it is not. */
export function betProblem(cents, balance = Infinity) {
  if (!Number.isSafeInteger(cents)) return "invalid";
  if (cents < MIN_BET) return "min";
  if (cents > MAX_BET) return "max";
  if (cents > balance) return "balance";
  return null;
}

/** What a winning bet pays, stake included. Rounds down to the cent, never above the biggest win. */
export function payout(betCents, multiplier) {
  return Math.min(MAX_WIN, Math.floor((betCents * multiplier) / 100));
}

/** The first multiplier at which this bet has reached the biggest win. */
export function maxWinMultiplier(betCents) {
  return Math.ceil((MAX_WIN * 100) / betCents);
}
