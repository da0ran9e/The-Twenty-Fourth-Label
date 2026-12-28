// Shapes are kept as text ({"gz":"..."}: gzip, then base64), because the page's host serves only text, pictures, sound and fonts.
/** Fetches such a file and gives back the bytes that went into it (build/wrap.py puts them in). */
export async function bytes(url, opt) {
  const r = await fetch(url, opt); if (!r.ok) throw Error(`${url} ${r.status}`); const { gz } = await r.json(), s = atob(gz), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
  if (window.DecompressionStream) try { return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch { /* fall through */ }
  return (await import('./lib/inflate.js')).gunzip(b); // Safari before 16.4
}
