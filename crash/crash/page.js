/* inu.bet Originals: CRASH, the buttons and words. Talks to the server class, tells the scene what to show. */

import { GameAudio } from "../core/audio.js";
import { isSeed, lock } from "../core/fair.js";
import { MAX_BET, MIN_BET, payout } from "../core/rules.js";
import { FIRST_CASHOUT, ROUND_LIMIT, autoExit, multiplierAt, roundEnd, roundNumber } from "./math.js";
import { CrashScene } from "./scene.js";
import { DemoCrashServer } from "./server.js";

const $ = (id) => document.getElementById(id);
const money = (c) => (c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const times = (m) => money(m) + "x";
const read = (s) => { const n = Number(String(s).replace(/[,\s x]/gi, "")); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };
const START = 100_000, KEY = "inu-crash-1";

const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const opt = { bet: 200, target: 0, music: true, effects: true, muted: false, fast: false, count: 10, stop: 2000, ...saved.opt };
const server = new DemoCrashServer({ balance: Number.isSafeInteger(saved.balance) && saved.balance >= 0 ? saved.balance : START });
server.fast = opt.fast;
const audio = new GameAudio(); for (const k of ["music", "effects", "muted"]) audio.set(k, opt[k]);
const scene = new CrashScene($("sky"), (n) => audio.play(n));
const buzz = (p) => { if (opt.effects && !opt.muted && !scene.calm && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(p); } catch {} };
let auto = null, queued = false, mode = "manual", shownBalance = server.balance, lastMark = 0, lastCount = 0, note = 0;

function save() {
  const open = server.me && !server.me.out && server.phase !== "over" ? server.me.bet : 0; // a bet still in the air comes back after a reload
  try { localStorage.setItem(KEY, JSON.stringify({ balance: server.balance + open, opt })); } catch {}
}
function say(s) { $("say").textContent = s; }
function tell(s) { $("note").textContent = s; clearTimeout(note); if (s) note = setTimeout(() => $("note").textContent = "", 3500); }

/* ---- big number ---- */
let bigText = "";
function big(s) {
  if (s === bigText) return; const b = $("big");
  if (s.length !== bigText.length) b.replaceChildren(...[...s].map((c) => { const i = document.createElement("i"); i.textContent = c === " " ? "\u00a0" : c; if (!/\d/.test(c)) i.className = "n"; return i; }));
  else [...s].forEach((c, i) => { if (c !== bigText[i]) { b.children[i].textContent = c === " " ? "\u00a0" : c; b.children[i].className = /\d/.test(c) ? "" : "n"; } });
  bigText = s;
}
function head(kind, text, sub) { $("head").className = "head " + kind; big(text); $("sub").textContent = sub; }
function nudge() { const h = $("head"); h.classList.remove("tick"); void h.offsetWidth; h.classList.add("tick"); }

/* ---- fields ---- */
function setBet(c, quiet) {
  if (!Number.isFinite(c)) c = opt.bet;
  if (c < MIN_BET) { c = MIN_BET; if (!quiet) tell("Smallest bet is 0.10"); }
  if (c > MAX_BET) { c = MAX_BET; if (!quiet) tell("Biggest bet is 1,000"); }
  opt.bet = c; $("bet").value = money(c); save(); button();
}
function setTarget(m) {
  if (!Number.isFinite(m) || m <= 0) m = mode === "auto" ? 200 : 0;
  else m = Math.min(ROUND_LIMIT, Math.max(FIRST_CASHOUT, m));
  opt.target = m; $("target").value = m ? times(m) : ""; $("clear").hidden = !m || mode === "auto"; save();
}
$("bet").addEventListener("input", () => { const c = read($("bet").value); if (c >= MIN_BET && c <= MAX_BET) { opt.bet = c; button(); } });
$("bet").addEventListener("change", () => setBet(read($("bet").value)));
$("target").addEventListener("input", () => { const m = read($("target").value || "0"); if (m === 0 || m >= FIRST_CASHOUT) opt.target = Math.min(ROUND_LIMIT, m); });
$("target").addEventListener("change", () => setTarget(read($("target").value || "0")));
$("count").addEventListener("change", () => { const n = Math.round(Number($("count").value)); opt.count = Math.min(1000, Math.max(1, Number.isFinite(n) ? n : 10)); $("count").value = opt.count; save(); button(); });
$("stop").addEventListener("change", () => { const c = read($("stop").value); opt.stop = Math.max(MIN_BET, Number.isFinite(c) ? c : 2000); $("stop").value = money(opt.stop); save(); });
$("half").onclick = () => { audio.play("tap"); setBet(Math.floor(opt.bet / 2)); };
$("double").onclick = () => { audio.play("tap"); setBet(opt.bet * 2); };
$("max").onclick = () => { audio.play("tap"); setBet(Math.min(MAX_BET, server.balance)); };
$("clear").onclick = () => { audio.play("tap"); setTarget(0); };
for (const i of document.querySelectorAll(".box input")) { i.addEventListener("focus", () => i.select()); i.addEventListener("keydown", (e) => { if (e.key === "Enter") i.blur(); }); }
function setMode(m) {
  if (auto || m === mode) return; mode = m; document.querySelector(".panel").classList.toggle("is-auto", m === "auto");
  $("tab-manual").setAttribute("aria-selected", m === "manual"); $("tab-auto").setAttribute("aria-selected", m === "auto");
  $("l-target").textContent = m === "auto" ? "Cash out at" : "Cash out by itself at (optional)"; if (m === "auto") { queued = false; if (!opt.target) setTarget(200); } setTarget(opt.target); button();
}
$("tab-manual").onclick = () => setMode("manual"); $("tab-auto").onclick = () => setMode("auto");

/* ---- the main button ---- */
const inAir = () => server.phase === "flying" && server.me && !server.me.out;
function button(m = 0) {
  const b = $("go"), me = server.me; let label, soft = false, off = false, cash = false;
  if (inAir()) { cash = true; const at = Math.max(m || multiplierAt(performance.now() - server.startedAt), 100); label = `Cash out ${money(payout(me.bet, at))} USDT`; off = at < FIRST_CASHOUT; }
  else if (auto) { label = me && server.phase === "betting" ? `Bet placed, ${money(me.bet)} USDT` : `Auto play, ${auto.left} to go`; soft = true; off = true; }
  else if (mode === "auto") label = `Start ${opt.count} ${opt.count === 1 ? "bet" : "bets"}`;
  else if (server.phase === "betting") { label = me ? "Bet placed. Tap to cancel" : `Bet ${money(opt.bet)} USDT`; soft = !!me; }
  else { label = queued ? "In for the next round. Tap to cancel" : "Bet on the next round"; soft = queued; }
  if (b.textContent !== label) b.textContent = label;
  b.disabled = off; b.classList.toggle("soft", soft); b.classList.toggle("cash", cash);
  const locked = !!auto || queued || (server.phase === "betting" && !!me) || inAir(); if ($("fields").disabled !== locked) $("fields").disabled = locked;
  $("halt").hidden = !auto; $("halt").textContent = auto ? `Stop auto play, ${auto.left} to go` : "";
}
function press() {
  if (server.phase === "idle") return;
  audio.unlock(); if (document.activeElement?.closest?.(".box")) document.activeElement.blur();
  if (inAir()) { server.cashOut(); return; }
  if (auto) return;
  if (mode === "auto") {
    if (opt.bet > server.balance) return open("short"); if (opt.bet > opt.stop) return tell("The loss stop is below one bet");
    auto = { left: opt.count, net: 0 }; audio.play("bet"); if (server.phase === "betting") nextAuto(); return button();
  }
  if (server.phase === "betting") { if (server.me) { server.cancelBet(); return; } return place(); }
  if (!queued && opt.bet > server.balance) return open("short");
  queued = !queued; audio.play(queued ? "bet" : "cancel"); button();
}
function place() { const why = server.placeBet(opt.bet, opt.target); if (why === "balance") { if (!auto) open("short"); } return why; }
function nextAuto() {
  if (!auto || server.me) return;
  if (auto.left < 1) return endAuto("Auto play finished");
  if (-auto.net + opt.bet > opt.stop) return endAuto("Auto play stopped at your loss limit");
  if (place()) return endAuto("Auto play stopped. Not enough balance"); auto.left--; button();
}
function endAuto(why) { auto = null; if (why) { tell(why); say(why); } button(); }
$("go").onclick = press; $("halt").onclick = () => { audio.play("cancel"); endAuto(); };
addEventListener("keydown", (e) => { if (e.code !== "Space" || e.repeat || document.querySelector("dialog[open]") || (/INPUT|SELECT|BUTTON/.test(document.activeElement?.tagName) && document.activeElement.id !== "go")) return; e.preventDefault(); press(); });

/* ---- the server speaks ---- */
server.addEventListener("state", ({ detail: d }) => {
  if (d.phase === "betting") {
    lastCount = 0; $("live").hidden = true; scene.betting(d.startsAt, server.wait); audio.intensity(0); audio.setWind(0); $("c-lock").textContent = d.lock;
    if (queued) { queued = false; place(); } else nextAuto();
    seats();
  } else if (d.phase === "flying") { lastMark = 0; scene.fly(d.startedAt); audio.play("takeoff"); audio.intensity(1); head("fly", "1.00x", "Going up"); seats(); }
  button();
});
server.addEventListener("bet", () => { if (!auto) audio.play("bet"); bank(); seats(); button(); });
server.addEventListener("cancel", () => { audio.play("cancel"); bank(); seats(); button(); });
server.addEventListener("topup", () => { bank(); button(); });
server.addEventListener("others", ({ detail }) => { scene.others(detail.gone); audio.play("others"); seats(); });
server.addEventListener("cashout", ({ detail: d }) => {
  if (auto) auto.net += d.paid - d.bet;
  const s = d.how === "max" ? "Biggest win. We cashed you out" : `Paid. You got out at ${times(d.at)}`;
  head("win", `${money(d.paid)} USDT`, s); say(`${money(d.paid)} USDT paid at ${times(d.at)}`); scene.jumpOff(d.paid, d.at); buzz([18, 40, 18]); audio.play("win", d.at); audio.setWind(.1); audio.intensity(1);
  $("live").hidden = false; bank(true); seats(); button();
});
server.addEventListener("over", ({ detail: d }) => {
  scene.over(d.end); audio.stopMusic(.55); audio.setWind(0); audio.play("rip");
  if (d.me?.paid || d.me?.out) { $("sub").textContent = `You got out at ${times(d.me.out)}. The round ended at ${times(d.end)}`; $("live").hidden = true; }
  else if (d.me) { if (auto) auto.net -= d.me.bet; const s = `The rug was pulled. Your ${money(d.me.bet)} USDT bet is lost.`; head("lost", times(d.end), s); say(s); buzz(70); }
  else head("over", times(d.end), "The rug was pulled");
  if (auto && auto.left < 1) endAuto("Auto play finished");
  history(); seats(); bank(); button(); if ($("check").open) rounds();
});

function bank(up) { save(); if (up) { $("money").classList.add("up"); setTimeout(() => $("money").classList.remove("up"), 900); } }
function seats() {
  const list = server.others.map((p) => ({ ...p })), me = server.me; if (me) list.unshift({ name: "You", me: true, bet: me.bet, out: me.out, paid: me.paid });
  $("seats").textContent = `${server.others.length} demo players`;
  $("players").replaceChildren(...list.map((p) => { const li = document.createElement("li"), n = document.createElement("span"), a = document.createElement("i"), b = document.createElement("b"); n.textContent = p.name; a.textContent = p.out ? times(p.out) : ""; b.textContent = p.out ? "+" + money(p.paid) : money(p.bet); li.className = (p.out ? "out " : "") + (p.me ? "me" : ""); li.append(n, a, b); return li; }));
}
function history() {
  $("last").replaceChildren(...server.history.slice(0, 16).map((r) => { const b = document.createElement("button"); b.type = "button"; b.textContent = times(r.end); b.className = r.end >= 200 ? "hi" : ""; b.setAttribute("aria-label", `Round ${r.round} ended at ${times(r.end)}. Check it`); b.onclick = () => open("check", r.round); return b; }));
}

/* ---- sheets ---- */
function open(id, round) { audio.unlock(); audio.play("tap"); document.querySelectorAll("dialog[open]").forEach((d) => d.close()); if (id === "check") rounds(round); if (id === "mine") mine(); $(id).showModal(); }
document.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => open(b.dataset.open)));
$("open-menu").onclick = () => open("menu");
document.querySelectorAll("dialog").forEach((d) => { d.querySelector(".x").innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; d.querySelector(".x").onclick = () => d.close(); d.addEventListener("click", (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close(); } }); });
function mine() {
  const all = server.history.filter((r) => r.me), net = all.reduce((n, r) => n + r.me.paid - r.me.bet, 0), best = Math.max(0, ...all.map((r) => r.me.out));
  $("totals").hidden = !all.length; $("totals").replaceChildren(...[["Bets", all.length], ["Up or down", (net > 0 ? "+" : "") + money(net)], ["Best exit", best ? times(best) : "None"]].map(([a, b]) => { const d = document.createElement("div"), t = document.createElement("dt"), v = document.createElement("dd"); t.textContent = a; v.textContent = b; d.append(t, v); return d; }));
  const l = server.history.filter((r) => r.me); if (!l.length) { const p = document.createElement("p"); p.textContent = "No bets yet. Your bets since you opened this page show here."; return $("mybets").replaceChildren(p); }
  $("mybets").replaceChildren(...l.map((r) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.className = r.me.paid ? "out" : ""; const n = document.createElement("span"), s = document.createElement("small"), a = document.createElement("b"), v = document.createElement("i"); n.textContent = `Bet ${money(r.me.bet)}`; s.textContent = `Round ${r.round}, ended at ${times(r.end)}`; n.append(s); a.textContent = r.me.out ? times(r.me.out) : "Lost"; v.textContent = r.me.out ? "+" + money(r.me.paid) : "-" + money(r.me.bet); b.append(n, a, v); b.onclick = () => open("check", r.round); li.append(b); return li; }));
}
function rounds(pick) {
  const s = $("c-round"), keep = pick ?? Number(s.value); s.replaceChildren(...server.history.map((r) => new Option(`Round ${r.round}, ended at ${times(r.end)}`, r.round)));
  if (!server.history.length) { s.replaceChildren(new Option("No round has ended yet")); $("c-out").replaceChildren(); $("c-salt").value = server.salt; return; }
  if (server.history.some((r) => r.round === keep)) { s.value = keep; if (pick === undefined && $("c-seed").value) return; } fill();
}
function fill() { const r = server.history.find((x) => x.round === Number($("c-round").value)); if (!r) return; $("c-before").value = r.lock; $("c-seed").value = r.seed; $("c-salt").value = r.salt; verify(r.end); }
function verify(end) {
  const seed = $("c-seed").value.trim().toLowerCase(), before = $("c-before").value.trim().toLowerCase(), salt = $("c-salt").value, out = $("c-out");
  const line = (ok, t, d) => { const p = document.createElement("p"), b = document.createElement("b"), c = document.createElement("code"); p.className = ok ? "ok" : "no"; b.textContent = t; c.textContent = d; p.append(b, c); return p; };
  if (!isSeed(seed)) return out.replaceChildren(line(false, "This is not a full seed", "A seed has 64 characters, 0 to 9 and a to f"));
  const l = lock(seed), n = roundNumber(seed, salt), e = roundEnd(seed, salt), shown = server.history.find((r) => r.round === Number($("c-round").value))?.end;
  out.replaceChildren(
    line(l === before, l === before ? "The seed opens the lock" : "The seed does not open this lock", `SHA-256 of the seed = ${l}`),
    line(e === (end ?? shown), e === (end ?? shown) ? `The round had to end at ${times(e)}` : `This seed gives ${times(e)}, not ${times(shown)}`, `First 13 characters of the result: ${n.hex} = ${n.number}. 99 × 2^52 ÷ (2^52 − ${n.number}), rounded down = ${e}, so ${times(e)}`));
}
$("c-round").onchange = fill; for (const i of ["c-before", "c-seed", "c-salt"]) $(i).addEventListener("input", () => verify());
function refill() { server.topUp(START - server.balance); document.querySelectorAll("dialog[open]").forEach((d) => d.close()); audio.play("bet"); }
$("refill").onclick = refill; $("short-refill").onclick = refill; $("short-less").onclick = () => { $("short").close(); setBet(Math.min(opt.bet, Math.max(MIN_BET, server.balance)), true); $("bet").focus(); };

/* ---- sound switches ---- */
const SPEAKER = { true: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>', false: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>' };
function sound(k, v) { opt[k] = v; audio.set(k, v); $("mute").innerHTML = SPEAKER[opt.muted]; $("mute").setAttribute("aria-pressed", opt.muted); $("s-music").checked = opt.music; $("s-effects").checked = opt.effects; save(); }
$("mute").onclick = () => { audio.unlock(); sound("muted", !opt.muted); };
$("s-music").onchange = (e) => sound("music", e.target.checked); $("s-effects").onchange = (e) => sound("effects", e.target.checked);
$("s-fast").checked = opt.fast; $("s-fast").onchange = (e) => { opt.fast = server.fast = e.target.checked; save(); };
addEventListener("pointerdown", () => audio.unlock(), { once: true, capture: true }); addEventListener("keydown", () => audio.unlock(), { once: true });
document.addEventListener("visibilitychange", () => audio.pause(document.hidden));
addEventListener("pagehide", save);
if (document.fullscreenEnabled) { $("full").hidden = false; $("full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { $("full").hidden = true; }); }

/* ---- every frame ---- */
const MARKS = [200, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
let before = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = (now - before) / 1000; before = now;
  if (server.phase === "betting") {
    const left = Math.max(0, server.startsAt - performance.now()), s = Math.ceil(left / 1000); head($("head").classList.contains("tick") ? "tick" : "", `${s}s`, server.me ? "You are in" : "Next round starts soon");
    if (s !== lastCount) { if (lastCount && s <= 3 && s > 0) { audio.play("count", s); nudge(); } lastCount = s; }
  } else if (server.phase === "flying") {
    const m = multiplierAt(performance.now() - server.startedAt);
    if (server.me?.out) $("live").textContent = `Still flying ${times(m)}`; else { big(times(m)); if (inAir()) button(m); audio.setWind(Math.min(1, .15 + Math.log(m / 100) / 4)); audio.intensity(m >= 1000 ? 4 : m >= 400 ? 3 : m >= 180 ? 2 : 1); }
    const k = MARKS.findLast((x) => x <= m) || 0; if (k > lastMark) { lastMark = k; if (!server.me?.out) { audio.play("milestone"); scene.milestone(); nudge(); } }
  }
  if (shownBalance !== server.balance) { const d = server.balance - shownBalance; shownBalance = Math.abs(d) < 2 || scene.calm ? server.balance : shownBalance + Math.round(d * Math.min(1, dt * 9)) || server.balance; if (Math.abs(server.balance - shownBalance) < 2) shownBalance = server.balance; $("balance").textContent = money(shownBalance); }
  scene.frame(dt);
}

$("balance").textContent = money(server.balance); $("count").value = opt.count; $("stop").value = money(opt.stop); setBet(opt.bet, true); setTarget(opt.target); sound("muted", opt.muted);
head("", "5s", "Next round starts soon"); scene.betting(performance.now() + 9e9, 5000); requestAnimationFrame(frame);
/* the title screen: loads the art, then one tap starts the sound and the first round */
const begin = () => { if (server.phase !== "idle") return; audio.unlock(); $("title").classList.add("gone"); server.start(); $("go").focus({ preventScroll: true }); };
button(); $("go").disabled = true;
Promise.all([scene.load("assets/art/"), document.fonts.ready]).then(() => { $("start").textContent = "Play"; $("start").disabled = false; $("start").onclick = begin; },
  () => { $("start").textContent = "The art did not load. Tap to try again"; $("start").disabled = false; $("start").onclick = () => location.reload(); });
