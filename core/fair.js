/* inu.bet Originals: provably fair tools shared by all four games.
   Pure functions, no browser code. SHA-256 and HMAC-SHA256 are the published standards,
   so any outside tool gives the same answers. */

const K = new Uint32Array(64), H0 = new Uint32Array(8);
{ let n = 2, i = 0;
  const frac = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0;
  while (i < 64) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) { if (i < 8) H0[i] = frac(Math.sqrt(n)); K[i++] = frac(Math.cbrt(n)); }
    n++;
  } }

/** SHA-256 of a Uint8Array. Returns a Uint8Array of 32 bytes. */
export function sha256(bytes) {
  const len = bytes.length, total = (((len + 8) >> 6) + 1) << 6;
  const m = new Uint8Array(total); m.set(bytes); m[len] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(total - 8, Math.floor(len / 2 ** 29)); dv.setUint32(total - 4, len << 3);
  const h = Uint32Array.from(H0), w = new Uint32Array(64);
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + w[i - 7] + (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3))
           + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10));
    }
    let [a, b, c, d, e, f, g, x] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (x + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      x = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += x;
  }
  const out = new Uint8Array(32), od = new DataView(out.buffer);
  h.forEach((v, i) => od.setUint32(i * 4, v));
  return out;
}

export function hmac(key, message) {
  if (key.length > 64) key = sha256(key);
  const inner = new Uint8Array(64 + message.length).fill(0x36, 0, 64), outer = new Uint8Array(96).fill(0x5c, 0, 64);
  key.forEach((b, i) => { inner[i] ^= b; outer[i] ^= b; });
  inner.set(message, 64); outer.set(sha256(inner), 64);
  return sha256(outer);
}

export const toHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export const fromHex = (s) => Uint8Array.from(s.match(/../g) ?? [], (x) => parseInt(x, 16));
export const isSeed = (s) => /^[0-9a-f]{64}$/i.test(s);
export const text = (s) => new TextEncoder().encode(s);

/** The locked fingerprint of a seed. Shown before the round, checked after it. */
export const lock = (seedHex) => toHex(sha256(fromHex(seedHex)));

/** A chain of round seeds. Each seed is the lock of the one after it, so publishing the first lock
    fixes every round that follows. Play them in the order returned. */
export function makeChain(lastSeedHex, rounds) {
  const chain = new Array(rounds);
  let s = lastSeedHex;
  for (let i = rounds - 1; i >= 0; i--) { chain[i] = s; s = lock(s); }
  return { firstLock: s, chain };
}

/** Random numbers for the one-player games. Number i is 13 hex digits of
    HMAC-SHA256(key = our seed, message = "your seed:bet number:block"), four numbers to a block. Each is 0 to 2^52 - 1. */
export function drawNumbers(seedHex, playerSeed, bet, count) {
  const out = [];
  for (let block = 0; out.length < count; block++) {
    const h = toHex(hmac(fromHex(seedHex), text(`${playerSeed}:${bet}:${block}`)));
    for (let i = 0; i < 4 && out.length < count; i++) out.push(parseInt(h.slice(i * 16, i * 16 + 13), 16));
  }
  return out;
}

/** A 52-bit number to a whole number from 0 to n - 1. */
export const pick = (number, n) => Number((BigInt(number) * BigInt(n)) >> 52n);
