{
const C = window.INU, $ = id => document.getElementById(id);
const PREVIEW = !C.api;

/* ---------- content ---------- */
const DOGS = [
  {id:"max",     c:"#d4ff3a", h:1,   name:"Max Bet",    line:"Runs the slots. Cheap suit, zero impulse control, always certain.", quote:"I have a system.", vouch:"He says he has a system."},
  {id:"paws",    c:"#7fd4ff", h:.98, name:"Paper Paws", line:"Runs Crash. Cashes out at 1.01x, then watches it hit 400x.",        quote:"I panicked.", vouch:"He already regrets it."},
  {id:"rug",     c:"#ff6b8b", h:.9,  name:"Uncle Rug",  line:"Runs Towers and the terms. Founder of nine dead tokens.",           quote:"This one is different.", vouch:"He also vouched for nine dead tokens."},
  {id:"buried",  c:"#f0a04b", h:.95, name:"Buried",     line:"Runs the drops. Hid his hardware wallet in the garden. Forgot which garden.", quote:"It was near a tree.", vouch:"He buried the paperwork somewhere."},
  {id:"insider", c:"#ffc53d", h:1,   name:"Insider",    line:"Runs sports. Has a source. The source is always wrong.",            quote:"You did not hear it from me.", vouch:"You did not hear it from him."},
  {id:"moby",    c:"#b79bff", h:.97, name:"Moby",       line:"Runs VIP. Shiba in a bad whale costume. Insists he is a whale.",    quote:"I am a whale.", vouch:"He says he is a whale."},
  {id:"brenda",  c:"#fbf6e6", h:.94, name:"Brenda",     line:"Runs support, limits and checks. The only sober dog in the building.", quote:"Sit. Stay.", vouch:"She wants it noted that she was asked."}
];
const REWARDS = [
  {c:"#ffc53d", img:"bowl",  name:"Rakeback", text:"A share of the house edge back on your bets. It grows with your tier and is double for your first 7 days.",
   how:[["What you get","Part of what the house expects to earn on each bet, back to you. Win or lose."],["First 7 days","Double, on every bet that counts."],["After that","Your share goes up each time you reach a new tier."],["How it is paid","Real cash. No wagering."]]},
  {c:"#ff6b8b", img:"cone",  name:"Bad week cashback", text:"Finish Monday to Sunday down and that week's rakeback is paid to you again on Monday.",
   how:[["The week","Monday to Sunday, UTC."],["If you finish down","The rakeback you earned that week is paid a second time on Monday."],["If you finish up","You keep your win and your normal rakeback."],["The limit","There is a weekly budget. If it runs out, everyone gets the same share."]]},
  {c:"#f0a04b", img:"dig",   name:"Drops", text:"Surprise cash while you play, plus one Telegram code a week.",
   how:[["While you play","Cash can land on any bet that counts. You do not have to do anything."],["Higher tiers","Bigger drops."],["On Telegram","One code a week. The first 100 players get it, and you need one real-money bet that week."],["How it is paid","Real cash. No wagering."]]},
  {c:"#d4ff3a", img:"medal", name:"Tier cash", text:"Cash each time you reach a new tier. Five tiers, from Stray to Alpha.",
   how:[["The tiers","Stray, Mutt, Biter, Menace, Alpha."],["How you move up","By how much you bet. Slots and sports count in full, live and table games count less."],["What you get","Cash when you reach a new tier. Each tier pays more than the last."],["How it is paid","Real cash. No wagering."]]}
];
const GAMES = [
  {c:"#7fd4ff", img:"g-crash",  name:"Crash",  text:"Cash out before it does.",
   how:[["The round","The number starts at 1.00x and climbs. It can stop at any moment."],["You win","If you cash out first. You get your bet times the number."],["You lose","If it stops before you do."],["Nervous?","Set a number and it cashes out for you. Paper Paws sets 1.01x."]]},
  {c:"#f0a04b", img:"g-mines",  name:"Mines",  text:"Find the bones. Avoid the squirrels.",
   how:[["The board","25 tiles. Bones under some, squirrels under the rest."],["You win","Every bone pays more than the last. Cash out when you like."],["You lose","One squirrel ends the round."],["How risky","You pick how many squirrels: 1, 3, 5, 10 or 24."]]},
  {c:"#ff6b8b", img:"g-towers", name:"Towers", text:"Climb on Easy, Medium or Hard.",
   how:[["The climb","Pick one door on each floor."],["You win","Every floor pays more than the last. Cash out when you like."],["You lose","Open the wrong door and you are back on the ground."],["How risky","Easy, Medium or Hard. Hard pays the most and forgives the least."]]},
  {c:"#d4ff3a", img:"g-dice",   name:"Dice",   text:"Pick a number. Roll.",
   how:[["The roll","Pick a number and roll."],["You win","If the roll lands under your number."],["How risky","A lower number pays more and wins less often. You see your chance before you roll."],["Max Bet's system","There is no system."]]},
  {c:"#b79bff", img:"moby",   name:"Plinko", text:"Moby drops through the pegs in his whale suit.",
   how:[["Plinko","Moby drops through the pegs in his whale suit."],["Rows and risk","8 to 16 rows, three risk levels."]]},
  {c:"#7fd4ff", img:"pack",   name:"Limbo",  text:"Inu swings a fairground hammer.",
   how:[["Limbo","Inu swings a fairground hammer."],["The pick","Pick a multiplier and win if the puck passes it."]]},
  {c:"#ffc53d", img:"max",    name:"Keno",   text:"Max Bet and his \"lucky\" numbers.",
   how:[["Keno","Max Bet and his \"lucky\" numbers."],["The draw","Pick up to 10 of 40 numbers, then 10 are drawn."]]},
  {c:"#7be07b", img:"paws",   name:"Walkies", text:"Paper Paws panics across traffic.",
   how:[["Walkies","Paper Paws panics across traffic."],["The lanes","Each lane pays more, cash out any time."]]},
  {c:"#fbf6e6", img:"brenda", name:"Blackjack", text:"Brenda deals.",
   how:[["Blackjack","Brenda deals."],["The play","Hit, stand, double, split."]]}
];

$("rewards").innerHTML = REWARDS.map((r,i) => `<li style="--c:${r.c}"><h3>${r.name}</h3><p>${r.text}</p><button class="more" type="button" data-i="${i}" aria-haspopup="dialog" aria-label="${r.name}: how it works">How it works</button><img src="assets/art/${r.img}.webp" alt="" loading="lazy"></li>`).join("");
const PLAY = {Crash:"crash/", Mines:"mines/", Dice:"dice/", Walkies:"walkies/", Blackjack:"blackjack/", Plinko:"plinko/"};
$("games").innerHTML = GAMES.map((g,i) => `<li style="--c:${g.c}"><h3>${g.name}</h3><p>${g.text}</p><div class="game-go">${PLAY[g.name] ? `<a class="play" href="${PLAY[g.name]}">Play ${g.name}</a>` : `<span class="soon">Coming soon</span>`}<button class="more" type="button" data-i="${i}" aria-haspopup="dialog" aria-label="${g.name}: how it works">How it works</button></div>${g.name === "Crash" ? `<b id="climb" hidden aria-hidden="true">2.47x</b>` : ""}<img src="assets/art/${g.img}.webp" alt="" loading="lazy"></li>`).join("");
$("dogs").innerHTML = DOGS.map((d,i) => `<button class="dog" type="button" data-i="${i}" style="--c:${d.c};--h:${d.h}" aria-pressed="false"><b>${d.name}</b><img src="assets/art/${d.id}.webp" alt="" loading="lazy"></button>`).join("");

/* a reward or a game opens in a dialog */
const box = $("reward");
const opens = (list, items, fine) => $(list).addEventListener("click", e => {
  const b = e.target.closest(".more"); if (!b) return;
  const r = items[+b.dataset.i];
  box.style.setProperty("--c", r.c);
  $("r-img").src = `assets/art/${r.img}.webp`; $("r-name").textContent = r.name; $("r-fine").textContent = fine;
  $("r-how").innerHTML = r.how.map(([t,d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("");
  box.showModal(); box.scrollTop = 0;
});
opens("rewards", REWARDS, "Games with an RTP of 98% or more do not count. Exact rates and full terms are published before we open.");
opens("games", GAMES, "99% RTP. Bets on our own games do not earn rewards or count for tiers. 18+");
box.addEventListener("click", e => { if (e.target === box || e.target.closest("[data-close]")) box.close(); });

/* the Crash number climbs and stops, only while it is on screen */
{ const el = $("climb"); let x = 1, end = 2.47, wait = 0, timer;
  const tick = () => {
    if (wait) { if (--wait) return; x = 1; end = 1 + Math.min(9, .15 / Math.max(.02, Math.random())  + Math.random() * 1.6); el.classList.remove("out"); }
    x *= 1.012; if (x >= end) { x = end; wait = 28; el.classList.add("out"); }
    el.textContent = x.toFixed(2) + "x";
  };
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = setInterval(tick, 60); }).observe(el);
}

function pick(i){
  const d = DOGS[i];
  document.querySelectorAll(".dog").forEach((b,k) => b.setAttribute("aria-pressed", k === i));
  $("w-name").textContent = d.name; $("w-line").textContent = d.line; $("w-quote").textContent = `"${d.quote}"`;
  $("w-name").parentElement.style.setProperty("--c", d.c);
}
$("dogs").addEventListener("click", e => { const b = e.target.closest(".dog"); if (b) pick(+b.dataset.i); });
pick(0);

/* ---------- trailer behind the headline, and the full film ---------- */
const film = $("film"), cinema = $("cinema"), full = $("full"), sound = $("sound");
const small = matchMedia("(max-width:760px)").matches, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
if (still) { film.removeAttribute("autoplay"); film.pause(); }
function syncSound(){
  const on = !film.muted;
  sound.setAttribute("aria-pressed", on);
  sound.setAttribute("aria-label", on ? "Mute" : "Sound on");
  sound.querySelector(".sound-label").textContent = on ? "Mute" : "Sound on";
}
function playFilm(){ if (!still) film.play().catch(() => {}); }
function unmuteFilm(){
  if (still) { film.muted = false; syncSound(); return; }
  film.muted = false;
  const play = film.play();
  if (play && play.catch) play.catch(() => { film.muted = true; film.play().catch(() => {}); syncSound(); });
  syncSound();
}
syncSound();
let heardGesture = false;
sound.addEventListener("click", e => {
  e.stopPropagation();
  heardGesture = true;
  if (film.muted) unmuteFilm();
  else { film.muted = true; syncSound(); }
});
let gestureX = 0, gestureY = 0, gestureMoved = false;
const markGestureStart = (x, y) => { gestureX = x; gestureY = y; gestureMoved = false; };
const markGestureMove = (x, y) => { if (Math.hypot(x - gestureX, y - gestureY) > 12) gestureMoved = true; };
document.addEventListener("pointerdown", e => markGestureStart(e.clientX, e.clientY), {passive:true});
document.addEventListener("pointermove", e => markGestureMove(e.clientX, e.clientY), {passive:true});
document.addEventListener("touchstart", e => { const t = e.changedTouches[0]; if (t) markGestureStart(t.clientX, t.clientY); }, {passive:true});
document.addEventListener("touchmove", e => { const t = e.changedTouches[0]; if (t) markGestureMove(t.clientX, t.clientY); }, {passive:true});
function onFirstGesture(e){
  if (heardGesture) return;
  if ((e.type === "touchend" || e.type === "pointerup") && gestureMoved) return;
  if (e.target.closest("#sound, #watch, #cinema")) return;
  heardGesture = true;
  document.removeEventListener("click", onFirstGesture);
  document.removeEventListener("pointerup", onFirstGesture);
  document.removeEventListener("touchend", onFirstGesture);
  unmuteFilm();
}
document.addEventListener("click", onFirstGesture);
document.addEventListener("pointerup", onFirstGesture);
document.addEventListener("touchend", onFirstGesture);
// Some hosts serve video in a way Safari refuses. If nothing has loaded, fetch the whole file and play that.
async function rescue(v, url){
  if (v.dataset.rescued) return; v.dataset.rescued = 1;
  try { const r = await fetch(url); if (!r.ok) return; v.src = URL.createObjectURL(await r.blob()); if (v === film || cinema.open) await v.play(); } catch {}
}
const filmFile = `assets/video/film${small ? "-phone" : ""}.mp4`, loopFile = `assets/video/trailer${small ? "-mobile-16x9" : ""}.mp4`;
if (!still) setTimeout(() => { if (film.readyState === 0) rescue(film, loopFile); }, 4000);
full.addEventListener("error", () => rescue(full, filmFile));
$("watch").addEventListener("click", () => {
  if (!full.src) { full.src = filmFile; setTimeout(() => { if (full.readyState === 0) rescue(full, filmFile); }, 5000); } // loaded only when asked for
  film.pause(); full.currentTime = 0; full.muted = false;
  cinema.showModal();
  full.play().catch(() => {});
});
cinema.addEventListener("click", e => { if (e.target === cinema || e.target.closest("[data-close]")) cinema.close(); });
cinema.addEventListener("close", () => { full.pause(); playFilm(); });

/* ---------- mugshot card (1080 x 1350) ---------- */
const cv = $("card"), g = cv.getContext("2d"), INK = "#0c0d0a";
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pics = {}; const pic = id => pics[id] ||= load(`assets/art/${id}.webp`);
let turn = 0;

function fit(text, max, size, font){ do { g.font = `${size}px ${font}`; size -= 4; } while (g.measureText(text).width > max && size > 20); }

async function draw(o){ // {dog, number, name}
  const me = ++turn;
  await document.fonts.load("80px Anton").catch(() => {});
  await document.fonts.load("700 30px 'JetBrains Mono'").catch(() => {});
  const known = !!o.dog, art = await pic(known ? o.dog.id : "max"), logo = await (pics.logo ||= load("assets/art/logo.svg"));
  if (me !== turn) return;
  g.fillStyle = known ? o.dog.c : "#f6edd8"; g.fillRect(0,0,1080,1350);
  // height lines
  g.textBaseline = "alphabetic"; g.textAlign = "left";
  for (let y = 110, n = 120; y < 860; y += 82, n -= 10) {
    g.fillStyle = "rgba(12,13,10,.26)"; g.fillRect(0,y,1080,n % 20 ? 3 : 7);
    if (n % 20 === 0) { g.font = "700 30px 'JetBrains Mono'"; g.fillStyle = INK; g.fillText(n + " cm", 36, y - 14); g.textAlign = "right"; g.fillText(n + " cm", 1044, y - 14); g.textAlign = "left"; }
  }
  // dog
  const H = 1010, W = H * art.width / art.height, s = Math.min(1, 760 / W), w = W*s, h = H*s, x = 540 - w/2, y = 1060 - h;
  if (known) g.drawImage(art, x, y, w, h);
  else {
    const t = document.createElement("canvas"); t.width = art.width; t.height = art.height; const q = t.getContext("2d");
    q.drawImage(art,0,0); q.globalCompositeOperation = "source-in"; q.fillStyle = INK; q.fillRect(0,0,t.width,t.height);
    g.drawImage(t, x, y, w, h);
    g.fillStyle = "#d4ff3a"; g.textAlign = "center"; g.font = "300px Anton"; g.fillText("?", 540, y + h*.36 + 60);
  }
  // board
  g.fillStyle = INK; g.fillRect(0,900,1080,450);
  g.fillStyle = "#d4ff3a"; g.textAlign = "center";
  const title = known ? `Bad dog ${o.number}`.toUpperCase() : "BAD DOG ????";
  fit(title, 960, 170, "Anton"); g.fillText(title, 540, 1072);
  g.fillStyle = "#fbf6e6";
  const sub = o.name || (known ? "" : "Your name here");
  const vouch = known ? `${o.dog.name} vouches for ${o.name || "this one"}.` : (o.name ? `Nobody vouches for ${o.name} yet.` : "Nobody vouches for you yet.");
  fit(vouch, 960, 50, "'Inter'"); g.font = "800 " + g.font; g.fillText(vouch, 540, 1150);
  if (known) { fit(o.dog.vouch, 960, 38, "'Inter'"); g.font = "600 " + g.font; g.fillStyle = "#a5a78f"; g.fillText(o.dog.vouch, 540, 1205); }
  g.drawImage(logo, 60, 1258, 119, 50);
  g.textAlign = "right"; g.fillStyle = "#fbf6e6"; g.font = "700 28px 'JetBrains Mono'"; g.fillText(`Opening ${C.launch}  18+`, 1020, 1302);
}

/* ---------- form ---------- */
const form = $("form"), names = new Intl.DisplayNames(["en"], {type:"region"});
const CODES = "AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GG GH GI GL GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MS MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VN VU WS XK YE ZA ZM ZW".split(" ");
$("f-country").append(...CODES.map(c => [names.of(c), c]).sort((a,b) => a[0].localeCompare(b[0])).map(([n,c]) => new Option(n, c)));
$("preview-note").hidden = !PREVIEW;

const clean = s => s.replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
function err(field, msg){ const e = $("e-" + field); e.textContent = msg; e.hidden = !msg; const i = $("f-" + field); if (i) msg ? i.setAttribute("aria-invalid","true") : i.removeAttribute("aria-invalid"); }

function check(){
  const mail = $("f-email").value.trim(), cc = $("f-country").value;
  err("email", !mail ? "Enter your email." : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) ? "" : "Check the email address. It should look like name@example.com.");
  err("country", !cc ? "Choose the country you live in." : C.blocked.includes(cc) ? `inu.bet will not be open in ${names.of(cc)}, so we can't add you to the list.` : "");
  err("adult", $("f-adult").checked ? "" : "You must be 18 or older to join.");
  const bad = ["email","country","adult"].find(f => !$("e-" + f).hidden);
  if (bad) $("f-" + bad).focus();
  return !bad;
}
// Clear a message while typing, not on leaving the field: a late clear moves the page under the next tap.
["email","country","adult"].forEach(f => $("f-" + f).addEventListener("input", () => {
  const cc = $("f-country").value;
  err(f, f === "country" && C.blocked.includes(cc) ? `inu.bet will not be open in ${names.of(cc)}, so we can't add you to the list.` : "");
}));
$("f-name").addEventListener("input", () => draw({name: clean($("f-name").value)}));

const ref = (new URLSearchParams(location.search).get("ref") || "").replace(/[^\w-]/g, "").slice(0, 32);

async function join(body){
  if (PREVIEW) { await new Promise(r => setTimeout(r, 500)); return {number: 412, code: "preview", dog: DOGS[Math.floor(Math.random()*DOGS.length)].id}; }
  const r = await fetch(C.api + "/join", {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(body)});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("join"), {code: d.error || r.status});
  return d;
}

form.addEventListener("submit", async e => {
  e.preventDefault(); err("form", "");
  if (!check() || form.website.value) return;
  const send = $("send"); send.disabled = true; send.textContent = "Joining";
  const name = clean($("f-name").value), email = $("f-email").value.trim();
  try {
    const d = await join({email, name, country: $("f-country").value, adult: true, ref});
    const me = {number: String(d.number).padStart(4, "0"), code: String(d.code), dog: d.dog, name};
    if (!PREVIEW) try { localStorage.setItem("inu-me", JSON.stringify(me)); } catch {}
    form.reset();
    await show(me, email, true);
  } catch (x) {
    if (x.code === "country") err("country", "inu.bet will not be open where you are, so we can't add you to the list.");
    else if (x.code === "exists") err("email", "This email is already on the list. We sent your card link to it.");
    else if (x.code === "email") err("email", "That email address was not accepted. Try another one.");
    else err("form", "You are not on the list yet. The connection failed. Try again in a minute.");
  } finally { send.disabled = false; send.textContent = "Join the list"; }
});

/* ---------- after joining ---------- */
async function show(me, email, fresh){
  const dog = DOGS.find(d => d.id === me.dog) || DOGS[0], card = document.querySelector(".card");
  await draw({dog, number: me.number, name: me.name});
  const link = `${C.site}/?ref=${encodeURIComponent(me.code)}`;
  const text = `Bad dog ${me.number}. ${dog.name} vouches for me. ${dog.vouch} 18+`;
  $("d-title").textContent = `You're in, bad dog ${me.number}.`;
  $("d-line").textContent = `${dog.name} vouches for you. ${dog.vouch}`;
  $("d-mail").hidden = PREVIEW || !email; if (email) $("d-mail").textContent = `We sent a link to ${email}. Tap it to keep your place.`;
  $("d-link").value = link;
  $("s-x").href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;
  $("s-tg").href = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
  if (C.telegram) $("channel").href = C.telegram; else if (!PREVIEW) document.querySelector(".tele").hidden = true;
  const img = $("card-img"); img.src = cv.toDataURL("image/png"); img.alt = `Mugshot card. ${text}`; img.hidden = false; cv.hidden = true;
  form.hidden = true; $("done").hidden = false;
  if (fresh) { card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash"); $("done").focus({preventScroll:true}); $("join").scrollIntoView(); }
}
$("channel").addEventListener("click", e => { if (!C.telegram) { e.preventDefault(); $("channel-note").textContent = "The channel link is not set yet. Add it in config.js."; } });
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("d-link").value); $("copy").textContent = "Copied"; }
  catch { $("d-link").select(); $("copy").textContent = "Press copy"; }
  setTimeout(() => $("copy").textContent = "Copy link", 2000);
});
$("save").addEventListener("click", () => { const a = document.createElement("a"); a.href = $("card-img").src; a.download = "inu-bet-mugshot.png"; document.body.append(a); a.click(); a.remove(); });
$("again").addEventListener("click", () => {
  try { localStorage.removeItem("inu-me"); } catch {}
  $("done").hidden = true; form.hidden = false; $("card-img").hidden = true; cv.hidden = false;
  draw({}); $("f-name").focus();
});

let saved = null; if (!PREVIEW) try { saved = JSON.parse(localStorage.getItem("inu-me")); } catch {}
saved && saved.number ? show(saved) : draw({});

/* embedded Crash / Mines / Dice player: one iframe, switched from the top bar */
{ const frame = $("play-frame"), full = $("play-full"), tabs = document.querySelectorAll(".play-tabs [data-game]");
  const games = {crash:["crash/","Play Crash — Inu Originals"], mines:["mines/","Play Mines — Inu Originals"], dice:["dice/","Play Dice — Inu Originals"], walkies:["walkies/","Play Walkies — Inu Originals"], blackjack:["blackjack/","Play Blackjack — Inu Originals"], plinko:["plinko/","Play Plinko — Inu Originals"]};
  const showGame = game => {
    const [src, title] = games[game] || games.crash;
    frame.src = src;
    frame.title = title;
    full.href = src;
    tabs.forEach(b => b.setAttribute("aria-selected", b.dataset.game === game));
  };
  tabs.forEach(b => b.addEventListener("click", () => showGame(b.dataset.game)));
}
}

// The header is see-through over the first screen and solid below it, so text never runs under the logo.
{ const top = document.querySelector(".top"), paint = () => top.classList.toggle("solid", scrollY > 60); addEventListener("scroll", paint, {passive:true}); paint(); }
