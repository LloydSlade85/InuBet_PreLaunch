/* inu.bet Originals: CRASH, the maths. No visuals, no browser code. Move this file to the server.

   Why it is 99%:
   h is a random whole number from 0 to 2^52 - 1. The round ends at
       floor(99 * 2^52 / (2^52 - h)) hundredths, never below 1.00x.
   So the chance that a round reaches any multiplier m is 99% / m, and a bet that cashes out at m
   returns m * 99% / m = 99%, whatever m the player picks. */

import { hmac, fromHex, text, toHex } from "../core/fair.js";
import { MAX_WIN, MIN_BET, RTP_PERCENT, maxWinMultiplier, payout } from "../core/rules.js";

export const FIRST_CASHOUT = 101;                            // 1.01x is the earliest cash out
export const ROUND_LIMIT = (MAX_WIN * 100) / MIN_BET;        // 500,000x: every bet has hit the biggest win by then
const SPEED = 0.08;                                          // growth per second: 2x at 8.7 s, 10x at 28.8 s
const TWO52 = 1n << 52n;

/** 52 random bits, 0 to 2^52 - 1, to where the round ends (hundredths). */
export function endFromNumber(h) {
  const x = (BigInt(RTP_PERCENT) * TWO52) / (TWO52 - BigInt(h));
  return x < 100n ? 100 : x > BigInt(ROUND_LIMIT) ? ROUND_LIMIT : Number(x);
}

/** The random number of a round: the first 13 hex digits of HMAC-SHA256(key = seed, message = salt). */
export function roundNumber(seedHex, salt) {
  const hex = toHex(hmac(fromHex(seedHex), text(salt))).slice(0, 13);
  return { hex, number: parseInt(hex, 16) };
}

/** Where a round ends, in hundredths. This is the only place a result is decided. */
export const roundEnd = (seedHex, salt) => endFromNumber(roundNumber(seedHex, salt).number);

/** Chance, 0 to 1, that a round reaches this multiplier. */
export const chanceToReach = (multiplier) => Math.min(1, RTP_PERCENT / multiplier);

/** The curve. Speed changes how a round looks, never what it pays. */
export const exactAt = (ms) => Math.exp((SPEED * Math.max(0, ms)) / 1000);
export const multiplierAt = (ms) => Math.min(ROUND_LIMIT, Math.floor(exactAt(ms) * 100 + 1e-7));
export const msToReach = (multiplier) => (Math.log(multiplier / 100) / SPEED) * 1000;

/** Where a bet leaves by itself: the player's own number or the biggest win, whichever comes first. */
export function autoExit(betCents, target) {
  const cap = Math.min(ROUND_LIMIT, maxWinMultiplier(betCents));
  return target ? Math.min(target, cap) : cap;
}

/** Settle one bet. exit is the multiplier the player left at. Returns cents paid, 0 for a loss. */
export function settle(betCents, exit, end) {
  if (!Number.isSafeInteger(exit) || exit < FIRST_CASHOUT || exit > end) return 0;
  return payout(betCents, Math.min(exit, autoExit(betCents)));
}
