/*
 * Simulación de UIDGCFG32.EXE (UIDGCFG32 1.9, "Jun 20 2005", paquete WA8LMF) a partir del texto del .TXT.
 *
 * Reproduce, instrucción por instrucción, lo que hace el programa según el análisis estático
 * de su código (desensamblado). Cada regla indica la dirección de la rutina de la que sale.
 * Comparada byte a byte con el programa real en Windows: 18 de 18 casos idénticos (2026-12-03,
 * docs/verificacion/). Ver docs/UIDGCFG32.md.
 *
 * simulate(bin, txt) -> {
 *   exitCode,   // 0 escribió el BIN; 1 firma; 3 error en una ruta (no escribe nada)
 *   written,    // true si UIDGCFG32 habría escrito el archivo
 *   image,      // Uint8Array con el BIN resultante (copia; null si no escribe)
 *   console,    // líneas que imprimiría el programa (sin el carácter BEL 0x07)
 *   fields,     // [{ key, offset, length, outcome, raw, before, after, changed }]
 *   uncertain,  // motivos por los que el resultado no está determinado por el análisis
 * }
 * outcome: "set" (valor leído), "empty" (clave con valor vacío), "missing" (clave ausente o línea
 *          no reconocida), "toolong" (valor más largo que el máximo), "nokey".
 *
 * Nunca modifica bytes fuera de 0x03B-0x4C4: UIDGCFG32 lee y escribe solo ese bloque
 * (fseek 0x3B, fread/fwrite 0x48A bytes; rutinas 0x401A00 y 0x401A50).
 * Sin dependencias salvo firmware.js (LAYOUT y decode). Corre en el navegador y en Node.
 */
(function (root) {
  "use strict";
  const F = (typeof module !== "undefined" && module.exports) ? require("./firmware.js") : root.UIDIGI_FW;

  const SEG_START = 0x03B, SEG_LEN = 0x48A;     // 0x401A00: fseek(0x3B); fread(0x48A)
  const VERSION = "1.9", BUILD = "Jun 20 2005";
  const LINE_MAX = 255;                         // fgets(buf, 256, f)

  // ---- Funciones de la biblioteca C de MSVC, sobre cadenas de bytes (0-255) -------------
  // Locale "C" (el programa no llama a setlocale).
  //  - isspace (0x402B46) recibe el carácter con signo (movsx): un byte >= 0x80 indexa fuera de la
  //    tabla de tipos, así que el resultado queda marcado como incierto.
  //  - toupper (0x402A6F) con locale "C" solo convierte a-z: con cualquier otro valor es determinista.
  //  - atoi (0x402A12) lee los bytes sin signo (movzx), acumula sin control de desborde (32 bits).
  function makeC(st) {
    const sp = (c) => c === 0x20 || (c >= 0x09 && c <= 0x0D);
    const isspace = (c) => { if (c >= 0x80) st.uncertain.add("byte >= 0x80 en el .TXT: isspace con valor negativo"); return sp(c); };
    const toupper = (c) => (c >= 0x61 && c <= 0x7A ? c - 0x20 : c);
    const tolower = (c) => (c >= 0x41 && c <= 0x5A ? c + 0x20 : c);
    const at = (s, i) => (i < s.length ? s.charCodeAt(i) : 0);
    // _strnicmp(a + i, b, n)
    const strnicmp = (a, i, b, n) => {
      for (let k = 0; k < n; k++) {
        const x = tolower(at(a, i + k)), y = tolower(at(b, k));
        if (x !== y) return x - y;
        if (x === 0) return 0;
      }
      return 0;
    };
    // 0x401170: búsqueda sin distinguir mayúsculas. Tiene un error propio: si coincide el primer
    // carácter pero no el resto, salta tantos caracteres como mide la aguja (puede saltear una
    // coincidencia real) y se rinde si ya no quedan tantos caracteres.
    const stristr = (h, from, needle) => {
      if (needle.length === 0) return from;
      if (at(h, from) === 0) return -1;
      const hayLen = h.length - from, n = needle.length;
      let i = from, pos = n;
      const first = toupper(at(needle, 0));
      while (at(h, i) !== 0) {
        if (toupper(at(h, i)) === first) {
          if (strnicmp(h, i, needle, n) === 0) return i;
          if (pos >= hayLen) return -1;
          i += n; pos += n;
        } else { i++; pos++; }
      }
      return -1;
    };
    // 0x401210
    const skipws = (s, i) => { while (isspace(at(s, i)) && at(s, i) !== 0) i++; return i; };
    const atoi = (s) => {
      let i = 0;
      while (sp(at(s, i))) i++;
      let c = at(s, i++); const sign = c;
      if (c === 0x2D || c === 0x2B) c = at(s, i++);
      let total = 0;
      while (c >= 0x30 && c <= 0x39) { total = (Math.imul(total, 10) + (c - 0x30)) | 0; c = at(s, i++); }
      return sign === 0x2D ? (-total | 0) : total;
    };
    return { isspace, toupper, at, strnicmp, stristr, skipws, atoi };
  }

  // ---- Lectura del .TXT: fopen(..., "r") en modo texto + fgets(256) ----------------------
  function toText(txt) {
    if (typeof txt === "string") return txt;
    let s = ""; for (const b of txt) s += String.fromCharCode(b); return s;
  }
  function textMode(raw, st) {
    let s = raw;
    const z = s.indexOf("\x1A");                 // Ctrl-Z = fin de archivo en modo texto
    if (z >= 0) { s = s.slice(0, z); st.notes.add("Ctrl-Z (0x1A): el resto del archivo se ignora"); }
    s = s.replace(/\r\n/g, "\n");                // CR LF -> LF
    if (s.indexOf("\0") >= 0) st.uncertain.add("byte NUL en el .TXT");
    return s;
  }
  function reader(text) {
    let pos = 0;
    return {
      // fgets: hasta 255 bytes o hasta el '\n' inclusive. Devuelve la cadena C (hasta el primer NUL).
      fgets() {
        if (pos >= text.length) return null;
        let end = text.indexOf("\n", pos);
        end = end < 0 ? text.length : end + 1;
        if (end - pos > LINE_MAX) end = pos + LINE_MAX;
        const line = text.slice(pos, end); pos = end;
        const z = line.indexOf("\0");
        return z >= 0 ? line.slice(0, z) : line;
      },
    };
  }
  // Quita UN carácter final si es '\n' o '\r' (0x4016FD, 0x4017BD, 0x4013BD).
  const strip = (s, st) => {
    if (s.length === 0) { st.uncertain.add("línea vacía tras un NUL: se lee el byte anterior al búfer"); return s; }
    const c = s.charCodeAt(s.length - 1);
    return c === 0x0A || c === 0x0D ? s.slice(0, -1) : s;
  };

  // ---- Reconocimiento de la línea de una clave ------------------------------------------
  // 0x401250: compara el principio de la línea (sin espacios iniciales) con la clave.
  //   n0 > 0: hay comentario en la posición n0 -> compara n0 caracteres.
  //   sin '=': compara strlen(clave) caracteres.
  //   con '=': nombre = texto antes del '=' sin espacios finales, pero el cálculo queda un
  //            carácter corto; compara max(largo - 1, strlen(clave)) caracteres.
  function matchLine(C, s, p, key, n0) {
    if (n0 > 0) return C.strnicmp(s, p, key, n0) === 0;
    const eq = s.indexOf("=", p);
    let n;
    if (eq < 0) n = key.length;
    else {
      let e = eq;
      while (e > p) { const c = C.at(s, e - 1); e--; if (!C.isspace(c)) break; }
      const nl = e - p;
      n = nl > key.length ? nl : key.length;
    }
    return C.strnicmp(s, p, key, n) === 0;
  }

  // 0x401300: decide si la línea es la de la clave. Maneja "//" y bloques "/* ... */".
  function lineIsKey(C, st, rd, s, key) {
    const p = C.skipws(s, 0);
    const slash = s.indexOf("/", p);                       // strchr(p, '/')
    if (slash >= 0 && C.at(s, slash + 1) === 0x2F) return matchLine(C, s, p, key, slash - p);
    const open = C.stristr(s, p, "/*");
    if (open >= 0) {
      if (matchLine(C, s, p, key, open - p)) return true;
      // Bloque de comentario: descarta líneas hasta una que contenga "*/" (esa también se descarta).
      // No mira si el "*/" está en la misma línea que el "/*".
      for (let t = rd.fgets(); t !== null; t = rd.fgets()) {
        if (C.stristr(strip(t, st), 0, "*/") >= 0) break;
      }
      return false;
    }
    if (C.stristr(s, p, "*/") >= 0) return false;
    return matchLine(C, s, p, key, 0);
  }

  // 0x401490: extrae el valor de la línea. El bucle que debía cortar comentarios dentro del
  // valor nunca se ejecuta (compara contra strlen(clave)), así que el valor es el resto de la
  // línea, con los espacios finales incluidos.
  function valueOf(C, s, key, max) {
    const k = C.stristr(s, 0, key);
    if (k < 0) return { ret: 0, why: "nokey" };
    let v = C.skipws(s, k + key.length);
    if (C.at(s, v) === 0x3D) v++;
    v = C.skipws(s, v);
    if (C.at(s, v) === 0) return { ret: -1 };
    const value = s.slice(v);
    if (value.length > max) return { ret: 0, why: "toolong" };
    return { ret: 1, value };
  }

  // 0x401600 ReadString(sección "", clave, ..., máximo). Vuelve a abrir y leer el archivo desde
  // el principio en cada llamada: gana la primera línea que coincide.
  function readString(st, key, max) {
    const C = st.C, rd = reader(st.text);
    for (let s = rd.fgets(); s !== null; s = rd.fgets()) {
      s = strip(s, st);
      if (lineIsKey(C, st, rd, s, key)) {
        const r = valueOf(C, s, key, max);
        return Object.assign({ line: s }, r);
      }
    }
    return { ret: 0, why: "missing" };
  }

  // ---- Conversión de indicativos (0x4010D0, 0x401000, 0x401030, 0x401AE0) -------------------
  // 0x4010D0: hasta 6 caracteres (para en '-', espacio o fin; en mayúsculas; relleno con espacios).
  // Si sigue '-', SSID = atoi(resto); > 15 -> devuelve 0 sin tocar el byte 6. Sin '-', SSID 0.
  // Un 7.º carácter que no sea '-' se descarta sin error.
  function parseCall(C, s, tmp) {
    if (C.at(s, 0) === 0) return false;
    const len = s.length;
    let q = 0;
    for (let i = 0; i < 6; i++) {
      const c = C.at(s, q);
      if (c === 0 || c === 0x2D || C.isspace(c) || i >= len) tmp[i] = 0x20;
      else { tmp[i] = C.toupper(c) & 0xFF; q++; }
    }
    if (C.at(s, q) === 0x2D) {
      const v = C.atoi(s.slice(q + 1)) >>> 0;
      if (v > 15) return false;
      tmp[6] = ((v | 0x30) << 1) & 0xFF;
    } else tmp[6] = 0x60;
    return true;
  }
  // 0x401000: copia el indicativo del BIN a un temporal y deja en el byte 6 solo el SSID (& 0x1E).
  const loadCall = (img, off) => { const t = img.slice(off, off + 7); t[6] &= 0x1E; return t; };

  // 0x401AE0: lista separada por comas (strtok). Pone en cero los bytes 0-5 de las 8 entradas
  // (el byte 6 de cada entrada no se toca). Hasta 8 indicativos; el resto se ignora.
  // Devuelve false si no hay ningún elemento.
  function parsePath(C, st, key, s, img, off) {
    for (let e = 0; e < 8; e++) img.fill(0, off + 7 * e, off + 7 * e + 6);
    const toks = s.split(",").filter((x) => x.length > 0);
    if (toks.length === 0) return false;
    const tmp = new Uint8Array(7); // [esp+0x10]: bytes 0 y 6 en cero; 1-5 sin inicializar
    let fresh = true;
    toks.slice(0, 8).forEach((tok, e) => {
      const t = tok.slice(C.skipws(tok, 0));
      if (C.at(t, 0) === 0) {
        if (fresh) st.uncertain.add(`${key}: elemento vacío al principio (se copian bytes sin inicializar)`);
        else st.notes.add(`${key}: un elemento en blanco repite el anterior`);
      }
      if (!parseCall(C, t, tmp) && C.at(t, 0) !== 0) st.notes.add(`${key}: "${t}" tiene SSID > 15; se conserva el byte de SSID anterior`);
      if (C.at(t, 0) !== 0) fresh = false;
      img.set(tmp, off + 7 * e);
    });
    if (toks.length > 8) st.notes.add(`${key}: más de 8 elementos; se ignoran ${toks.length - 8}`);
    img[off + 0x38] = 0;
    return true;
  }

  // ---- Programa ---------------------------------------------------------------------
  const L = Object.fromEntries(F.LAYOUT.map((e) => [e[0], e]));
  const CALLS = ["DigipeaterCallsign", "DigipeaterAlias", "BeaconDestination", "AuxDestination"];
  const PATHS = ["Beacon1Path", "Beacon2Path", "Beacon3Path", "AuxPath", "NorthPath", "SouthPath",
    "EastPath", "WestPath", "BudList", "UIDigiCall"];
  const SINGLE = ["UIFloodCall", "UITraceCall"];
  const PATHS2 = ["PreemptCalls", "PreemptAdd"];
  const INTS = ["TxDelay", "FullDuplex", "PPersistance", "SlotTime", "Frack", "Maxframe", "Retry", "RespTime",
    "LinkCheck", "DigipeaterEnable", "LoopSuppression", "HandleUISSID", "UIOnly", "UIMessage",
    "Beacon1Interval", "Beacon2Interval", "Beacon3Interval", "Beacon1Offset", "Beacon2Offset", "Beacon3Offset",
    "AuxRate", "DuplicateSuppression", "ReplyToQuery", "UIFLOODOptions", "UITRACEOptions",
    "UIDIGICallSubstitution", "UIPID", "PreemptedDigipeat"];
  const TEXTS = [["SysopPassword", 0x50], ["InfoText", 0x50], ["Beacon1Text", 0x46], ["Beacon2Text", 0x46], ["Beacon3Text", 0x46]];

  function simulate(bin, txt, opts) {
    const txtName = (opts && opts.txtName) || "UIDIGI.TXT";
    const bytes = bin instanceof Uint8Array ? bin : new Uint8Array(bin);
    const st = { uncertain: new Set(), notes: new Set() };
    st.C = makeC(st);
    st.text = textMode(toText(txt), st);
    const C = st.C;
    const out = [`UIDGCFG32 ${VERSION} - (c) 1999~2005 Marco Savegnago ${BUILD}`];
    const res = (exitCode, image, fields) => ({
      exitCode, written: !!image, image, console: out, fields: fields || [],
      uncertain: [...st.uncertain], notes: [...st.notes],
    });

    // 0x401970: solo compara los 8 bytes de la firma; no mira el tamaño del archivo.
    const sig = String.fromCharCode(...bytes.subarray(SEG_START, SEG_START + 8));
    if (sig !== F.SIGNATURE) { out.push(`Error: File signature doesn't match!`, `Version ${VERSION} expected.`); return res(1, null); }

    const img = new Uint8Array(bytes);
    const info = {};
    const note = (key, r) => { info[key] = { outcome: r.ret === 1 ? "set" : r.ret === -1 ? "empty" : r.why, raw: r.ret === 1 ? r.value : r.ret === -1 ? "" : null }; };

    // Indicativos sueltos (0x401CD0). El alias usa el temporal del indicativo del digi:
    // con valor vacío, el alias queda igual a los 6 caracteres del indicativo.
    let tmp = null;
    for (const key of CALLS) {
      const [, off] = L[key];
      if (key !== "DigipeaterAlias") tmp = loadCall(img, off);
      const r = readString(st, key, 0x100); note(key, r);
      if (r.ret !== 0) {
        if (r.ret === 1 && !parseCall(C, r.value, tmp)) st.notes.add(`${key}: SSID > 15; se conserva el byte de SSID del BIN (sin los bits 0x60)`);
        img.set(tmp.subarray(0, key === "DigipeaterAlias" ? 6 : 7), off);
      }
    }
    const path = (key) => {
      const [, off] = L[key];
      const r = readString(st, key, 0x100); note(key, r);
      if (r.ret !== 0 && !parsePath(C, st, key, r.ret === 1 ? r.value : "", img, off) && r.ret === 1) {
        out.push(`Error: Reading path ${r.value}`, `Error: Reading file ${txtName}.`);
        return false;
      }
      return true;
    };
    for (const key of PATHS) if (!path(key)) return res(3, null);
    for (const key of SINGLE) {
      const [, off] = L[key];
      tmp = loadCall(img, off);
      const r = readString(st, key, 0x100); note(key, r);
      if (r.ret !== 0) {
        if (r.ret === 1 && !parseCall(C, r.value, tmp)) st.notes.add(`${key}: SSID > 15; se conserva el byte de SSID del BIN (sin los bits 0x60)`);
        img.set(tmp, off);
      }
    }
    for (const key of PATHS2) if (!path(key)) return res(3, null);

    // 0x401910 ReadInt: valor vacío -> atoi("") = 0; ausente o > 80 caracteres -> valor del BIN.
    for (const key of INTS) {
      const [, off, len] = L[key];
      const r = readString(st, key, 0x50); note(key, r);
      if (r.ret === 0) continue;
      const n = C.atoi(r.ret === 1 ? r.value : "");
      if (len === 1) img[off] = n & 0xFF;
      else { img[off] = n & 0xFF; img[off + 1] = (n >>> 8) & 0xFF; }
    }
    // Textos: se copian tal cual (strcpy, sin agregar CR, sin filtrar bytes). Vacío -> solo el
    // primer byte en 0. Ausente o demasiado largo -> se conserva y se imprime un error.
    for (const [key, max] of TEXTS) {
      const [, off] = L[key];
      const r = readString(st, key, max); note(key, r);
      if (r.ret === 1) { for (let i = 0; i < r.value.length; i++) img[off + i] = r.value.charCodeAt(i) & 0xFF; img[off + r.value.length] = 0; }
      else if (r.ret === -1) img[off] = 0;
      else out.push(`Error: Reading ${key}. Use default.`);
    }
    // 0x401AA0: aviso si los 6 caracteres del indicativo y del alias son iguales.
    let same = true;
    for (let i = 0; i < 6; i++) if (img[0x043 + i] !== img[0x04A + i]) same = false;
    if (same) out.push("Warning: Digipeater Callsign and Alias are equal!");

    for (let i = 0; i < img.length; i++) {
      if ((i < SEG_START || i >= SEG_START + SEG_LEN) && img[i] !== bytes[i]) throw new Error("internal: write outside segment");
    }
    const fields = F.LAYOUT.map((e) => {
      const [key, off, len] = e;
      let changed = 0;
      for (let i = off; i < off + len; i++) if (img[i] !== bytes[i]) changed++;
      const before = F.decodeField(bytes, e), after = F.decodeField(img, e);
      return Object.assign({ key, offset: off, length: len, before, after, changed }, info[key]);
    });
    return res(0, img, fields);
  }

  // Comparación byte a byte entre dos imágenes, agrupada por campo.
  function diff(a, b) {
    const n = Math.max(a.length, b.length), out = [];
    for (let i = 0; i < n; i++) {
      if (a[i] === b[i]) continue;
      const e = F.LAYOUT.find(([, off, len]) => i >= off && i < off + len);
      out.push({ offset: i, a: a[i], b: b[i], field: e ? e[0] : (i >= 0x03B && i < 0x043 ? "signature" : "outside config") });
    }
    return out;
  }

  const api = { simulate, diff, SEG_START, SEG_LEN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.UIDGCFG32_SIM = api;
})(typeof window !== "undefined" ? window : this);
