/*
 * Imagen UIDIGI 1.9 beta 3 (.BIN): verificación y lectura de la configuración.
 * La escritura (qué haría UIDGCFG32 con un .TXT) está en uidgcfg.js.
 * El .BIN para grabar lo arma binbuild.js. La simulación coincide byte a byte con UIDGCFG32 real en los 18
 * casos de la matriz (2026-12-03), y el firmware se probó en el aire en un TNC-2 (2026-12-08).
 *
 * Mapa de la configuración: obtenido por análisis estático de UIDGCFG32.EXE (2005-06-20,
 * paquete WA8LMF) y comprobado decodificando UIDIGI.BIN (UIDG19B3.ZIP) y UIGOLD.BIN.
 * Cada clave se lee y se escribe en  dirección = 0x40B6A5 + offset del BIN.
 *  - indicativo: 6 caracteres en mayúsculas rellenos con espacios + byte SSID = 0x60 | ssid << 1;
 *  - alias del digi: 6 caracteres, sin SSID;
 *  - ruta/lista: 8 indicativos de 7 bytes + 1 byte; la lista termina en la primera entrada
 *    cuyo primer byte es 0 (así la recorre UIDGCFG32, rutina 0x401BC0);
 *  - texto: hasta el NUL;
 *  - TxDelay y FullDuplex: 1 byte; el resto de los números: 2 bytes little-endian.
 * Sin dependencias; corre en el navegador y en Node.
 */
(function (root) {
  "use strict";

  const SIZE = 32039; // 0x7D27
  const SIGNATURE = "UIDIGI19";
  const SIG_OFFSET = 0x03B;
  const CFG_START = 0x043; // primer byte que puede escribir el configurador
  const CFG_END = 0x4C5;   // primer byte después de la configuración

  // Imágenes conocidas (SHA-256 calculado sobre los archivos de las fuentes citadas).
  const KNOWN = {
    "7303781833caf215b6dfc45121e43924f33091abda4dc8e16b481c74c190c87c": "UIDIGI.BIN 1.9b3 (UIDG19B3.ZIP)",
    "5709cd26e8f334c4779295d1740a549362b20fa3ed6426d5c854431baa467975": "UIGOLD.BIN (N8DEU / WA8LMF)",
  };

  // [clave, offset, longitud, tipo]
  const LAYOUT = [
    ["DigipeaterCallsign", 0x043, 7, "call"],
    ["DigipeaterAlias", 0x04A, 6, "alias"],
    ["BeaconDestination", 0x050, 7, "call"],
    ["AuxDestination", 0x057, 7, "call"],
    ["Beacon1Path", 0x05E, 57, "path"],
    ["Beacon2Path", 0x097, 57, "path"],
    ["Beacon3Path", 0x0D0, 57, "path"],
    ["AuxPath", 0x109, 57, "path"],
    ["NorthPath", 0x142, 57, "path"],
    ["SouthPath", 0x17B, 57, "path"],
    ["EastPath", 0x1B4, 57, "path"],
    ["WestPath", 0x1ED, 57, "path"],
    ["UIDigiCall", 0x226, 57, "path"],
    ["BudList", 0x25F, 57, "path"],
    ["UIFloodCall", 0x298, 7, "call"],
    ["UITraceCall", 0x29F, 7, "call"],
    ["PreemptCalls", 0x2A6, 57, "path"],
    ["PreemptAdd", 0x2DF, 57, "path"],
    ["TxDelay", 0x318, 1, "u8"],
    ["FullDuplex", 0x319, 1, "u8"],
  ];
  ["PPersistance", "SlotTime", "Frack", "Maxframe", "Retry", "RespTime", "LinkCheck", "DigipeaterEnable",
    "LoopSuppression", "DuplicateSuppression", "HandleUISSID", "UIOnly", "UIMessage",
    "Beacon1Interval", "Beacon2Interval", "Beacon3Interval", "Beacon1Offset", "Beacon2Offset", "Beacon3Offset",
    "AuxRate", "ReplyToQuery", "UIFLOODOptions", "UITRACEOptions", "UIDIGICallSubstitution", "UIPID", "PreemptedDigipeat",
  ].forEach((k, i) => LAYOUT.push([k, 0x31A + 2 * i, 2, "u16"]));
  LAYOUT.push(
    ["SysopPassword", 0x34E, 81, "text"],
    ["InfoText", 0x39F, 81, "text"],
    ["Beacon1Text", 0x3F0, 71, "text"],
    ["Beacon2Text", 0x437, 71, "text"],
    ["Beacon3Text", 0x47E, 71, "text"],
  );

  const toHex = (n, w) => "0x" + n.toString(16).toUpperCase().padStart(w || 3, "0");
  const ascii = (b) => String.fromCharCode(...b);

  // ---- Verificación -----------------------------------------------------------
  function check(bytes) {
    const sizeOk = bytes.length === SIZE;
    const sigOk = bytes.length >= SIG_OFFSET + 8 && ascii(bytes.subarray(SIG_OFFSET, SIG_OFFSET + 8)) === SIGNATURE;
    return { size: bytes.length, sizeOk, sigOk, ok: sizeOk && sigOk };
  }

  async function sha256(bytes) {
    const c = (typeof globalThis !== "undefined" && globalThis.crypto) || null;
    if (!c || !c.subtle) return null;
    const h = new Uint8Array(await c.subtle.digest("SHA-256", bytes));
    return Array.from(h, (x) => x.toString(16).padStart(2, "0")).join("");
  }

  // ---- Lectura ----------------------------------------------------------------
  function decodeCall(b) {
    if (b[0] === 0) return "";
    const base = ascii(b.subarray(0, 6)).replace(/[\x00 ]+$/, "");
    if (b.length < 7) return base;
    const ssid = (b[6] >> 1) & 15;
    return ssid ? `${base}-${ssid}` : base;
  }

  function decodeField(bytes, [, off, len, type]) {
    const b = bytes.subarray(off, off + len);
    switch (type) {
      case "u8": return b[0];
      case "u16": return b[0] | (b[1] << 8);
      case "call": case "alias": return decodeCall(b);
      case "path": {
        const out = [];
        for (let i = 0; i < 56 && b[i] !== 0; i += 7) out.push(decodeCall(b.subarray(i, i + 7)));
        return out.join(",");
      }
      case "text": {
        const z = b.indexOf(0);
        return ascii(z < 0 ? b : b.subarray(0, z));
      }
    }
    return null;
  }

  function decode(bytes) {
    const v = {};
    for (const e of LAYOUT) v[e[0]] = decodeField(bytes, e);
    return v;
  }

  // Indicativo en el formato del .TXT (para mostrar y para las pruebas).
  function encodeCall(s, n) {
    const m = /^([A-Z0-9]{1,6})(?:-(\d{1,2}))?$/.exec(String(s).toUpperCase().trim());
    if (!m || Number(m[2] || 0) > 15) throw new Error("bad callsign: " + s);
    const out = new Uint8Array(n);
    const name = m[1].padEnd(6, " ");
    for (let i = 0; i < 6; i++) out[i] = name.charCodeAt(i);
    if (n > 6) out[6] = 0x60 | (Number(m[2] || 0) << 1);
    return out;
  }

  const api = { SIZE, SIGNATURE, SIG_OFFSET, CFG_START, CFG_END, KNOWN, LAYOUT, check, sha256, decode, decodeField, decodeCall, encodeCall, toHex };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.UIDIGI_FW = api;
})(typeof window !== "undefined" ? window : this);
