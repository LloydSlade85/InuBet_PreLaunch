/* inu.bet Originals: CRASH, stand-in for the real server. PLAY MONEY ONLY.

   The page only ever talks to this class: placeBet, cancelBet, cashOut and the events below.
   Going live: run this logic (with ./math.js and ../core) on the server and replace this file with a
   socket client that has the same methods and events. The browser must never hold a seed or a round
   end before the round is over. Here it does, inside this class, because there is no server yet.

   Events: state {phase, round, startsAt, startedAt, lock}, bet, cancel, cashout, others, over */

import { lock, makeChain, toHex } from "../core/fair.js";
import { betProblem } from "../core/rules.js";
import { FIRST_CASHOUT, autoExit, msToReach, multiplierAt, roundEnd, settle } from "./math.js";

const CHAIN = 500, FIRST_ROUND = 1001;
const NAMES = ["bonk_enjoyer", "ramen_and_regret", "tax_free_tanuki", "bagholder_ben", "exit_liquidity", "wen_lambo", "sir_barksalot", "gm_no_gn", "paperhandz", "one_more_round", "rugged_twice", "moonpig", "dca_dave", "leash_of_faith", "sniff_test", "pawsitive_ev", "couch_eater", "fomo_sapien", "zoomies_3am", "good_boi_inc", "bark_twain", "treat_yourself", "down_only", "chew_chew", "mailman_h8r", "left_curve"];
const BETS = [50, 100, 100, 200, 200, 500, 500, 1000, 1250, 2000, 2500, 5000, 10000];

export class DemoCrashServer extends EventTarget {
  constructor({ balance = 100_000 } = {}) {
    super();
    this.balance = balance; this.fast = false; this.phase = "idle"; this.round = FIRST_ROUND - 1;
    this.salt = "inu.bet crash preview"; // live: a public value nobody could know when the first lock was published
    this.history = []; this.me = null; this.others = [];
    this.#newChain();
  }
  #chain; #at = 0; #end = 0; #timer = 0; #seed = "";

  #newChain() {
    const { firstLock, chain } = makeChain(toHex(crypto.getRandomValues(new Uint8Array(32))), CHAIN);
    this.#chain = chain; this.#at = 0; this.lock = firstLock;
  }
  #emit(type, detail = {}) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  #state() { this.#emit("state", { phase: this.phase, round: this.round, startsAt: this.startsAt, startedAt: this.startedAt, lock: this.lock }); }

  start() { this.#open(); }
  stop() { clearTimeout(this.#timer); }

  #open() {
    if (this.#at >= CHAIN) this.#newChain();
    this.round++; this.#seed = this.#chain[this.#at++];
    this.#end = roundEnd(this.#seed, this.salt);
    this.phase = "betting"; this.me = null; this.startedAt = 0;
    this.wait = this.fast ? 2000 : 5000; this.startsAt = performance.now() + this.wait;
    this.#seatOthers();
    this.#state();
    this.#timer = setTimeout(() => this.#fly(), this.wait);
  }
  #fly() {
    this.phase = "flying"; this.startedAt = performance.now();
    this.#state(); this.#tick();
  }
  /* Everything is settled from the clock, so a slow or sleeping tab changes nothing. */
  #tick() {
    const ms = performance.now() - this.startedAt, over = ms >= msToReach(this.#end);
    const now = over ? this.#end : Math.min(this.#end, multiplierAt(ms));
    if (this.me?.out === 0 && this.me.auto <= now) this.#leave(this.me.auto, this.me.auto === this.me.target ? "auto" : "max");
    const gone = [];
    for (const p of this.others) if (!p.out && p.target <= now) { p.out = p.target; p.paid = settle(p.bet, p.out, this.#end); gone.push(p); }
    if (gone.length) this.#emit("others", { gone });
    if (over) return this.#over();
    this.#timer = setTimeout(() => this.#tick(), 25);
  }
  #over() {
    this.phase = "over"; this.lastSeed = this.#seed;
    const bet = this.me && { bet: this.me.bet, out: this.me.out, paid: this.me.paid };
    const rec = { round: this.round, end: this.#end, seed: this.#seed, lock: this.lock, salt: this.salt, me: bet };
    this.history.unshift(rec); this.history.length = Math.min(this.history.length, 60);
    this.lock = this.#seed; // the seed just opened is the lock of the next round
    this.#state(); this.#emit("over", rec);
    this.#timer = setTimeout(() => this.#open(), this.fast ? 1500 : 3800);
  }

  /** @returns null when accepted, or the reason: phase, already, invalid, min, max, balance, target */
  placeBet(cents, target = 0) {
    if (this.phase !== "betting") return "phase";
    if (this.me) return "already";
    const why = betProblem(cents, this.balance); if (why) return why;
    if (target && (!Number.isSafeInteger(target) || target < FIRST_CASHOUT)) return "target";
    this.balance -= cents;
    this.me = { bet: cents, target, auto: autoExit(cents, target), out: 0, paid: 0 };
    this.#emit("bet", { bet: cents }); return null;
  }
  cancelBet() {
    if (this.phase !== "betting" || !this.me) return false;
    this.balance += this.me.bet; this.me = null; this.#emit("cancel"); return true;
  }
  /** The server's clock decides the multiplier, not the page. */
  cashOut() {
    if (this.phase !== "flying" || !this.me || this.me.out) return false;
    const ms = performance.now() - this.startedAt;
    if (ms >= msToReach(this.#end)) return false;
    const now = multiplierAt(ms); if (now < FIRST_CASHOUT || now > this.#end) return false;
    const { auto, target } = this.me;
    this.#leave(Math.min(now, auto), now < auto ? "manual" : auto === target ? "auto" : "max"); return true;
  }
  #leave(at, how) {
    const m = this.me; m.out = at; m.paid = settle(m.bet, at, this.#end); this.balance += m.paid;
    this.#emit("cashout", { bet: m.bet, at, paid: m.paid, how });
  }
  topUp(cents) { this.balance += cents; this.#emit("topup"); }

  /* Demo players. They only fill the list and never touch the result. */
  #seatOthers() {
    const pool = [...NAMES].sort(() => Math.random() - .5).slice(0, 14 + Math.floor(Math.random() * 11));
    this.others = pool.map((name) => ({ name, bet: BETS[Math.floor(Math.random() * BETS.length)], out: 0, paid: 0,
      target: Math.max(FIRST_CASHOUT, Math.floor(100 + 25 / Math.pow(Math.random(), .95))) })).sort((a, b) => b.bet - a.bet);
  }
}
