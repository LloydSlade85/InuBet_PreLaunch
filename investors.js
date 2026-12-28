// The investor text is stored encrypted (AES-GCM, key from the password). Without the password there is nothing to read.
const el = id => document.getElementById(id), L = JSON.parse(el("locked").textContent);
const bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keep = { get(){ try { return sessionStorage.getItem("inv"); } catch { return null; } }, set(v){ try { sessionStorage.setItem("inv", v); } catch {} } };

async function open_(pass){
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass.trim().toLowerCase().replace(/[\s_-]+/g, "-")), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", salt:bin(L.salt), iterations:L.it}, raw, {name:"AES-GCM", length:256}, false, ["decrypt"]);
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM", iv:bin(L.iv)}, key, bin(L.data)));
}
function fail(text){ const e = el("pw-err"); e.textContent = text; e.hidden = false; el("pw").setAttribute("aria-invalid", "true"); }
async function unlock(pass, quiet){
  const go = el("go"); go.disabled = true; go.textContent = "Opening";
  try {
    if (!window.crypto?.subtle) throw new Error("insecure");
    const html = await open_(pass);
    keep.set(pass); el("main").innerHTML = html; document.body.classList.add("open"); scrollTo(0, 0);
    const h = document.querySelector("main h1"); h.tabIndex = -1; h.focus({preventScroll:true});
  } catch (e) {
    go.disabled = false; go.textContent = "Open";
    if (!quiet) fail(e.message === "insecure" ? "This page needs a secure (https) address to open." : "That password does not open this page. Check it and try again.");
  }
}
el("gate-form").addEventListener("submit", e => { e.preventDefault(); el("pw-err").hidden = true; el("pw").removeAttribute("aria-invalid"); if (el("pw").value.trim()) unlock(el("pw").value); else fail("Enter the password."); });
if (keep.get()) unlock(keep.get(), true);

// The header is see-through over the first screen and solid below it, so text never runs under the logo.
{ const top = document.querySelector(".top"), paint = () => top.classList.toggle("solid", scrollY > 60); addEventListener("scroll", paint, {passive:true}); paint(); }
