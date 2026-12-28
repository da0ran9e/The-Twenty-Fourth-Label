// A small gunzip (RFC 1951, RFC 1952) for browsers without DecompressionStream. The length is taken from the end of the file.
const order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
/** Canonical Huffman code: how many codes of each length, and the symbols in order. */
const code = len => { const count = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1]; len.forEach((l, i) => { if (l) sym[at[l]++] = i; }); return { count, sym }; };
export function gunzip(b) {
  let p = 10, hold = 0, n = 0; const f = b[3]; if (f & 4) p += 2 + b[10] + (b[11] << 8); if (f & 8) while (b[p++]); if (f & 16) while (b[p++]); if (f & 2) p += 2;
  const e = b.length - 4, out = new Uint8Array((b[e] | b[e + 1] << 8 | b[e + 2] << 16 | b[e + 3] << 24) >>> 0); let o = 0;
  const bits = k => { while (n < k) { hold |= b[p++] << n; n += 8; } const v = hold & (1 << k) - 1; hold >>>= k; n -= k; return v; };
  const next = h => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { if (!n) { hold = b[p++]; n = 8; } c |= hold & 1; hold >>>= 1; n--; const k = h.count[l]; if (c - k < first) return h.sym[i + c - first]; i += k; first = first + k << 1; c <<= 1; } throw Error('bad gzip'); };
  for (let last = 0; !last;) {
    last = bits(1); const kind = bits(2); if (!kind) { hold = n = 0; const l = b[p] | b[p + 1] << 8; p += 4; out.set(b.subarray(p, p + l), o); p += l; o += l; continue; } let L, D;
    if (kind === 1) { L = code(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); D = code(Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, c = Array(19).fill(0); for (let i = 0; i < nc; i++) c[order[i]] = bits(3); const C = code(c), len = []; while (len.length < nl + nd) { const s = next(C); if (s < 16) len.push(s); else { const v = s === 16 ? len.at(-1) : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) len.push(v); } } L = code(len.slice(0, nl)); D = code(len.slice(nl)); }
    for (;;) { let s = next(L); if (s < 256) { out[o++] = s; continue; } if (s === 256) break; s -= 257; const l = LB[s] + bits(LX[s]), d = next(D), far = DB[d] + bits(DX[d]); for (let i = 0; i < l; i++, o++) out[o] = out[o - far]; }
  }
  return out.buffer;
}
