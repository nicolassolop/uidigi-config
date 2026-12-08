/*
 * Armado del .BIN para grabar, en el navegador.
 *
 * 1. Imagen de partida: firmware/UIDIGI.BIN (UIDG19B3.ZIP de IW3FQG, sin modificar). Se controla su SHA-256.
 * 2. Se ponen en cero los 20 bytes de configuración en los que UIGOLD.BIN (N8DEU) difiere del original:
 *    0x097–0x0A3 (dos primeras entradas de Beacon2Path, "WIDE,WIDE") y 0x0D0–0x0D6 (primera entrada de
 *    Beacon3Path, "TRACE7-7"). El resultado tiene que dar el SHA-256 de UIGOLD.BIN; si no, no se sigue.
 * 3. Se aplica la simulación de UIDGCFG32 (uidgcfg.js) con el .TXT que genera la app.
 * 4. Controles antes de entregar el archivo:
 *    - imagen de partida conocida, tamaño y firma correctos;
 *    - configuración válida, UIDGCFG32 terminaría con código 0, sin casos inciertos ni otros mensajes
 *      que el aviso esperado de SysopPassword;
 *    - ningún byte fuera de la zona de configuración (0x043–0x4C4) cambia;
 *    - leído de nuevo, cada parámetro del BIN tiene el valor pedido (o el de la imagen, si la clave no se escribe).
 * Si algún control falla, no hay BIN. El código del firmware nunca se modifica.
 * Sin dependencias propias; recibe U (app.js), F (firmware.js) y G (uidgcfg.js). Corre en el navegador y en Node.
 */
(function (root) {
  "use strict";

  const BASE_URL = "firmware/UIDIGI.BIN";
  const UIDIGI_SHA = "7303781833caf215b6dfc45121e43924f33091abda4dc8e16b481c74c190c87c";
  const UIGOLD_SHA = "5709cd26e8f334c4779295d1740a549362b20fa3ed6426d5c854431baa467975";
  // Rangos [desde, hasta] inclusive que UIGOLD.BIN tiene en cero.
  const GOLD_ZERO = [[0x097, 0x0A3], [0x0D0, 0x0D6]];
  const EPROM = 32768; // 27C256
  const OK_MSG = /^Error: Reading SysopPassword\. Use default\.$/;

  function deriveGold(uidigi) {
    const out = new Uint8Array(uidigi);
    for (const [a, b] of GOLD_ZERO) out.fill(0, a, b + 1);
    return out;
  }

  // Suma de bytes que muestran los programadores (p. ej. GQ-4x4, TL866): imagen completada con 0xFF hasta 32 KB.
  function programmerSum(img, size) {
    const n = size || EPROM;
    let s = 0;
    for (let i = 0; i < n; i++) s = (s + (i < img.length ? img[i] : 0xFF)) >>> 0;
    return s.toString(16).toUpperCase().padStart(8, "0");
  }

  // Lo que tiene que quedar en el BIN: el valor del .TXT, o el de la imagen si la clave no se escribe.
  function intended(U, f, cfg, before) {
    const n = U.normalize(f, cfg[f.key]);
    return n === "" && U.keepWhenBlank(f) ? before[f.key] : n;
  }

  // Imagen de partida a partir de los bytes de firmware/UIDIGI.BIN.
  async function baseFromUidigi(F, bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const h = await F.sha256(b);
    if (h === null) return { error: "nocrypto" };
    if (h !== UIDIGI_SHA) return { error: "basehash", hash: h };
    const gold = deriveGold(b);
    if ((await F.sha256(gold)) !== UIGOLD_SHA) return { error: "goldhash" };
    return { bytes: gold, hash: UIGOLD_SHA };
  }

  async function loadBase(F, fetchFn) {
    let r;
    try { r = await fetchFn(BASE_URL); } catch (e) { return { error: "fetch" }; }
    if (!r.ok) return { error: "fetch" };
    return baseFromUidigi(F, new Uint8Array(await r.arrayBuffer()));
  }

  async function build({ U, F, G }, base, cfg) {
    const errors = [];
    const fail = (code, detail) => { errors.push(detail ? `${code}: ${detail}` : code); return { ok: false, errors }; };
    if (!base || !base.bytes) return fail("nobase");
    const img = base.bytes;
    if (!F.check(img).ok) return fail("basecheck");
    const h = await F.sha256(img);
    if (h === null) return fail("nocrypto");
    if (!F.KNOWN[h]) return fail("baseunknown");
    if (Object.keys(U.validate(cfg)).length) return fail("cfg");

    const txt = U.generate(cfg);
    const r = G.simulate(img, txt);
    if (r.exitCode !== 0 || !r.written) return fail("exit", String(r.exitCode));
    if (r.uncertain.length) return fail("uncertain", r.uncertain.join("; "));
    const extra = r.console.slice(1).filter((l) => !OK_MSG.test(l));
    if (extra.length) return fail("console", extra.join(" / "));

    const out = r.image;
    if (out.length !== img.length) return fail("size");
    for (let i = 0; i < img.length; i++) {
      if ((i < F.CFG_START || i >= F.CFG_END) && out[i] !== img[i]) return fail("outside", F.toHex(i, 4));
    }
    const before = F.decode(img), after = F.decode(out);
    for (const f of U.FIELDS) {
      const want = intended(U, f, cfg, before);
      if (after[f.key] !== want) errors.push(`readback: ${f.key}`);
    }
    if (errors.length) return { ok: false, errors };

    return {
      ok: true, errors, image: out, txt, result: r,
      size: out.length, sha256: await F.sha256(out), sum: programmerSum(out),
      baseHash: h, baseName: F.KNOWN[h],
    };
  }

  const api = { BASE_URL, UIDIGI_SHA, UIGOLD_SHA, GOLD_ZERO, EPROM, deriveGold, programmerSum, intended, baseFromUidigi, loadBase, build };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.UIDIGI_BIN = api;
})(typeof window !== "undefined" ? window : this);
