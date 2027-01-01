import { lock, isSeed, drawNumbers, pick } from "./core/fair.js?v=20";
const $ = id => document.getElementById(id);

/* the ten games */
const G = [["crash","Crash","99% RTP","#7fd4ff","4.2"],["mines","Mines","98.6 to 99.4%","#f0a04b","4.3"],["towers","Towers","99.0 to 99.3%","#ff6b8b","4.4"],["dice","Dice","98.5 to 99.5%","#d4ff3a","4.5"],["walkies","Walkies","98.6 to 99.4%","#ffc53d","4.6"],["blackjack","Blackjack","99.4%, best play","#fbf6e6","4.7"],["plinko","Plinko","98.8 to 99.0%","#b79bff","4.8"],["limbo","Limbo","99% RTP","#7be07b","4.9"],["keno","Keno","98.9 to 99.1%","#ff6b8b","4.10"],["heist","Heist","99% RTP","#f0a04b","4.11"]];
document.querySelectorAll("#originals h3").forEach(h => { const g = G.find(g => h.textContent.startsWith(g[4] + " ")); if (g) h.id = "game-" + g[0]; });
$("nine").innerHTML = G.map(([id, n, r, c]) => `<a href="#game-${id}" style="--c:${c}"><h3>${n}</h3><span>${r}</span><img src="assets/art/${id === "walkies" ? "paws" : "g-" + id}.webp" alt="" loading="lazy"></a>`).join("");

/* a link into a folded section opens it first */
function reveal() {
  const t = location.hash.length > 1 && $(location.hash.slice(1)); if (!t) return;
  const d = t.closest("details"); if (d) { d.open = true; t.scrollIntoView({ behavior: "instant" }); }
}
addEventListener("hashchange", reveal); reveal();
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash) reveal(); });

/* which phase is on screen */
const links = [...document.querySelectorAll(".rail a")];
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = links.find(l => l.hash === "#" + e.target.id);
  if (!e.isIntersecting) return a.removeAttribute("aria-current");
  links.forEach(l => l.removeAttribute("aria-current")); a.setAttribute("aria-current", "true");
  const ol = a.closest("ol"); ol.scrollTo({ left: a.offsetLeft - 40 });
}), { rootMargin: "-45% 0px -50%" });
document.querySelectorAll(".phase").forEach(p => spy.observe(p));

/* check a round: same maths as the games */
const F = ["c-lock", "c-open", "c-you", "c-bet"], first = F.map(i => $(i).value);
function check() {
  const [lk, seed, you, betText] = F.map(i => $(i).value.trim()), bet = Number(betText);
  const bad = !isSeed(seed) ? "A seed is 64 characters, using 0 to 9 and a to f." : !you ? "Enter your seed." : !/^\d{1,15}$/.test(betText) ? "The bet number is a whole number." : "";
  const ok = !bad && lock(seed.toLowerCase()) === lk.toLowerCase();
  $("verdict").classList.toggle("no", !ok);
  $("v-t").textContent = bad ? "Check the boxes" : ok ? "Match." : "No match.";
  $("v-p").textContent = bad || (ok ? "This seed fits the lock. The result was fixed before the bet." : "This seed does not fit the lock. In a real round, that means something was changed.");
  $("res").hidden = !!bad; if (bad) return;
  const n = c => drawNumbers(seed.toLowerCase(), you, bet, c);
  const x = n(1)[0], reach = (99n * 2n ** 52n) / (2n ** 52n - BigInt(x)), limbo = (Number(reach < 100n ? 100n : reach) / 100).toFixed(2);
  const tiles = Array.from({ length: 25 }, (_, i) => i); n(3).forEach((v, i) => { const j = i + pick(v, 25 - i); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; });
  const sq = new Set(tiles.slice(0, 3)), car = n(20).findIndex(v => pick(v, 20) < 1) + 1, way = n(8).map(v => pick(v, 2));
  const left = Array.from({ length: 40 }, (_, i) => i + 1), balls = n(10).map((v, i) => { const m = 40 - i, k = pick(v, m), b = left[k]; left[k] = left[m - 1]; return b; });
  $("res").innerHTML = [
    ["Dice", `<span class="big">${(pick(x, 10000) / 100).toFixed(2)}</span>`],
    ["Limbo", `<span class="big">${limbo}x</span>`],
    ["Mines, 3 squirrels", `<div class="board">${Array.from({ length: 25 }, (_, i) => `<i class="${sq.has(i) ? "s" : ""}">${i + 1}</i>`).join("")}</div>`],
    ["Keno, ten balls", balls.join(", ")],
    ["Towers, Easy: trap doors", n(8).map(v => pick(v, 4) + 1).join(" ")],
    ["Walkies, Easy", car ? `First car in lane ${car}` : "No cars at all"],
    ["Plinko, 8 rows", way.map(w => w ? "R" : "L").join(" ")],
    ["Heist", n(4).map(v => { const reach = (99n * 2n ** 52n) / (2n ** 52n - BigInt(v)); return (Number(reach < 100n ? 100n : reach) / 100).toFixed(2) + "x"; }).join(", ")],
    ["First number", String(x)]
  ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
}
$("f").addEventListener("input", check); $("f").addEventListener("submit", e => e.preventDefault());
$("c-reset").addEventListener("click", () => { F.forEach((i, k) => $(i).value = first[k]); check(); });
check();

$("copy-code").addEventListener("click", async e => {
  try { await navigator.clipboard.writeText($("code").textContent); e.target.textContent = "Copied"; } catch { getSelection().selectAllChildren($("code")); e.target.textContent = "Press copy"; }
  setTimeout(() => e.target.textContent = "Copy the code", 2000);
});
