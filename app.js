/*
 * Generador de archivo de configuración UIDIGI (APRS, TNC-2)
 * Lógica pura: parámetros, validación, generación, importación y asistente.
 * Sin dependencias. Los textos visibles se traducen con setTranslator().
 */
(function (root) {
  "use strict";

  // Traductor de mensajes (lo reemplaza i18n.js). Por defecto devuelve la clave.
  let T = (key, p) => key + (p ? " " + JSON.stringify(p) : "");
  function setTranslator(fn) { T = fn; }

  // ---- Expresiones de validación ---------------------------------------
  // Indicativo AX.25: 1-6 letras/números, SSID opcional 0-15.
  const CALL_RE = /^[A-Z0-9]{1,6}(-([0-9]|1[0-5]))?$/;
  // Alias UIFLOOD / UITRACE: 1-5 letras/números sin SSID (el firmware agrega n-N).
  const ALIAS_RE = /^[A-Z0-9]{1,5}$/;
  // Alias del digipeater: "Up to 6 characters (NO SSID)" (UIDIGI.TXT). En el BIN ocupa 6 bytes sin SSID.
  const DIGI_ALIAS_RE = /^[A-Z0-9]{1,6}$/;

  // ---- Definición de parámetros ------------------------------------------
  // type: call | calllist | alias | digialias | text | int | bool | select
  // since: "x.y" => solo se escribe si la versión es x.y
  // orig: valor que trae el UIDIGI.BIN / UIDIGI.TXT original 1.9b3 (si difiere de la recomendación)
  // aliases: otras grafías aceptadas al importar
  // file: título del grupo en el archivo generado (ASCII, en inglés)
  const GROUPS = [
    { id: "ident", file: "Identification", fields: [
      { key: "DigipeaterCallsign", type: "call", required: true, def: "" },
      { key: "DigipeaterAlias", type: "digialias", def: "" },
      { key: "BeaconDestination", type: "call", def: "APNU3B", orig: "APNU19" },
      { key: "AuxDestination", type: "call", def: "AUX" },
    ] },
    { id: "paths", file: "Paths", fields: [
      { key: "Beacon1Path", type: "calllist", max: 8, def: "" },
      { key: "Beacon2Path", type: "calllist", max: 8, def: "" },
      { key: "Beacon3Path", type: "calllist", max: 8, def: "" },
      { key: "AuxPath", type: "calllist", max: 8, def: "" },
      { key: "NorthPath", type: "calllist", max: 8, def: "" },
      { key: "SouthPath", type: "calllist", max: 8, def: "" },
      { key: "EastPath", type: "calllist", max: 8, def: "" },
      { key: "WestPath", type: "calllist", max: 8, def: "" },
    ] },
    { id: "digi", file: "Digipeating", fields: [
      // No figura en UIDIGI.TXT, pero UIDGCFG32 la lee y la guarda en 0x328 del BIN (1 en el original).
      { key: "DigipeaterEnable", type: "bool", def: 1, orig: 1 },
      { key: "UIDigiCall", type: "calllist", max: 8, def: "WIDE1-1", orig: "RELAY,WIDE,TRACE" },
      { key: "UIFloodCall", type: "alias", def: "NOFLD", orig: "WIDE" },
      { key: "UITraceCall", type: "alias", def: "NOTRC", orig: "TRACE" },
      { key: "UIFLOODOptions", type: "int", min: 0, max: 15, def: 6, orig: 0 },
      { key: "UITRACEOptions", type: "int", min: 0, max: 7, def: 2, orig: 0 },
      { key: "UIDIGICallSubstitution", type: "bool", def: 1 },
      { key: "BudList", type: "calllist", max: 8, def: "", wildcard: true },
      { key: "PreemptCalls", type: "calllist", max: 8, def: "" },
      { key: "PreemptAdd", type: "calllist", max: 8, def: "" },
      // UIDGCFG32 busca "PreemptedDigipeat"; el UIDIGI.TXT original la escribe "PreeemptedDigipeat" (no coincide). Se aceptan las dos al importar.
      { key: "PreemptedDigipeat", type: "int", min: 0, max: 3, def: 0, aliases: ["PreeemptedDigipeat"] },
      { key: "DuplicateSuppression", type: "int", min: 0, max: 180, def: 30, orig: "28 (UIDIGI.BIN) / 25 (UIDIGI.TXT)" },
      { key: "LoopSuppression", type: "int", min: 0, max: 3, def: 3 },
      { key: "HandleUISSID", type: "bool", def: 0, orig: 0 },
      { key: "ReplyToQuery", type: "bool", def: 1 },
      { key: "UIPID", type: "select", options: [240, 0], def: 240 },
    ] },
    { id: "radio", file: "Radio / AX.25", fields: [
      { key: "TxDelay", type: "int", min: 1, max: 255, def: 30, orig: 30 },
      { key: "FullDuplex", type: "bool", def: 0 },
      { key: "PPersistance", type: "int", min: 1, max: 255, def: 255, orig: 64 },
      { key: "SlotTime", type: "int", min: 1, max: 255, def: 1, orig: 10 },
      { key: "Frack", type: "int", min: 1, max: 15, def: 5, orig: 5 },
      { key: "Maxframe", type: "int", min: 1, max: 7, def: 4, orig: 4 },
      { key: "Retry", type: "int", min: 0, max: 127, def: 10, orig: 10 },
      { key: "RespTime", type: "int", min: 0, max: 6000, def: 100, orig: 100 },
      { key: "LinkCheck", type: "int", min: 0, max: 65535, def: 18000, orig: 18000 },
    ] },
    { id: "beacons", file: "Beacons", fields: [
      { key: "Beacon1Interval", type: "int", min: 0, max: 65535, def: 600 },
      { key: "Beacon2Interval", type: "int", min: 0, max: 65535, def: 1790 },
      { key: "Beacon3Interval", type: "int", min: 0, max: 65535, def: 0 },
      { key: "Beacon1Offset", type: "int", min: 0, max: 65535, def: 0 },
      { key: "Beacon2Offset", type: "int", min: 0, max: 65535, def: 0 },
      { key: "Beacon3Offset", type: "int", min: 0, max: 65535, def: 0 },
      { key: "AuxRate", type: "int", min: 0, max: 65535, def: 0 },
      { key: "Beacon1Text", type: "text", max: 70, def: "" },
      { key: "Beacon2Text", type: "text", max: 70, def: "" },
      { key: "Beacon3Text", type: "text", max: 70, def: "" },
      { key: "InfoText", type: "text", max: 80, def: "" },
    ] },
    { id: "system", file: "System", fields: [
      { key: "SysopPassword", type: "text", max: 80, def: "", secret: true },
      // Existen desde 1.8 beta 7 (CHANGES.TXT). Original: 1 y 1.
      { key: "UIMessage", type: "bool", def: 1, orig: 1 },
      { key: "UIOnly", type: "bool", def: 1, orig: 1 },
    ] },
  ];

  const FIELDS = GROUPS.flatMap((g) => g.fields);
  const FIELD_BY_KEY = Object.fromEntries(FIELDS.flatMap((f) => [f.key, ...(f.aliases || [])].map((k) => [k.toLowerCase(), f])));
  const field = (k) => FIELD_BY_KEY[k.toLowerCase()];

  function defaults() {
    const v = { _version: "1.9" };
    for (const f of FIELDS) v[f.key] = f.def;
    return v;
  }

  // ---- Normalización -----------------------------------------------------
  function normalize(f, raw) {
    if (raw === undefined || raw === null) raw = "";
    if (f.type === "int" || f.type === "bool" || f.type === "select") {
      const s = String(raw).trim();
      return s === "" ? "" : Number(s);
    }
    // Texto: sin saltos de línea ni espacios en los extremos. UIDGCFG32 descarta los espacios
    // iniciales y copia los finales; el .TXT generado no los lleva para que el resultado sea exacto.
    if (f.type === "text") return String(raw).replace(/[\r\n]+/g, " ").trim();
    if (f.type === "calllist") {
      return String(raw).toUpperCase().split(",").map((s) => s.trim()).filter(Boolean).join(",");
    }
    return String(raw).toUpperCase().trim();
  }

  // ---- Validación (devuelve mensaje traducido o null) --------------------
  function validateField(f, value) {
    const v = normalize(f, value);
    if (v === "") return f.required ? T("v.required") : null;
    switch (f.type) {
      case "call": return CALL_RE.test(v) ? null : T("v.badCall");
      case "alias": return ALIAS_RE.test(v) ? null : T("v.badAlias");
      case "digialias": return DIGI_ALIAS_RE.test(v) ? null : T("v.badDigiAlias");
      case "calllist": {
        const items = v.split(",");
        if (items.length > f.max) return T("v.maxItems", { max: f.max, n: items.length });
        const re = f.wildcard ? /^[A-Z0-9*]{1,6}(-([0-9]|1[0-5]))?$/ : CALL_RE;
        const bad = items.filter((c) => !re.test(c));
        return bad.length ? T("v.badItems", { list: bad.join(", ") }) : null;
      }
      case "text":
        if (v.length > f.max) return T("v.maxChars", { max: f.max, n: v.length });
        if (/[^\x20-\x7E]/.test(v)) return T("v.ascii");
        // UIDGCFG32 (0x401300) ignora la línea si tiene "*/" o si el primer "/" inicia "//", y con
        // "/*" además descarta las líneas siguientes hasta un "*/". Ver docs/UIDGCFG32.md.
        if (/\/\/|\/\*|\*\//.test(v)) return T("v.comment");
        return null;
      case "int":
      case "bool": {
        const min = f.type === "bool" ? 0 : f.min;
        const max = f.type === "bool" ? 1 : f.max;
        if (!Number.isInteger(v)) return T("v.integer");
        return v < min || v > max ? T("v.range", { min, max }) : null;
      }
      case "select":
        return f.options.includes(v) ? null : T("v.options", { list: f.options.join(", ") });
    }
    return null;
  }

  function validate(values) {
    const errors = {};
    for (const f of FIELDS) {
      if (f.since && f.since !== values._version) continue;
      const e = validateField(f, values[f.key]);
      if (e) errors[f.key] = e;
    }
    return errors;
  }

  // ---- Generación --------------------------------------------------------
  // Qué hace UIDGCFG32 con una clave escrita SIN valor ("Clave ="), según el análisis de su código:
  //   número          -> 0 (atoi de una cadena vacía)
  //   indicativo      -> conserva los caracteres, pero el byte de SSID pierde los bits 0x60
  //   DigipeaterAlias -> copia los 6 caracteres del indicativo del digi
  //   ruta / lista    -> la vacía (ceros)
  //   texto           -> lo vacía (primer byte en 0)
  // Con la clave AUSENTE conserva siempre el valor del .BIN. Para que "vacío" signifique
  // "conservar", esas claves no se escriben. Las rutas y los textos vacíos sí se escriben (vaciar es
  // lo que se busca), salvo la contraseña: no se sabe qué hace el firmware con una contraseña vacía.
  function keepWhenBlank(f) {
    return f.type !== "calllist" && (f.type !== "text" || f.key === "SysopPassword");
  }

  function generate(values, opts) {
    opts = opts || {};
    const eol = opts.eol || "\r\n"; // CRLF: el configurador es una herramienta DOS/Windows
    const version = values._version || "1.9";
    const width = Math.max(...FIELDS.map((f) => f.key.length)) + 1;
    const out = ["/*", " * UIDIGI Configuration source file", ` * UIDIGI ${version} - generated with uidigi-config`];
    if (opts.date) out.push(` * Date: ${opts.date}`);
    out.push(" */");
    for (const g of GROUPS) {
      const fields = g.fields.filter((f) => !f.since || f.since === version);
      out.push("", `// ---- ${g.file} ----`);
      for (const f of fields) {
        const v = normalize(f, values[f.key]);
        if (v === "" && keepWhenBlank(f)) {
          // Clave omitida: UIDGCFG32 conserva el valor del .BIN. Escribirla vacía tendría otro efecto.
          // El comentario empieza con "//" y no lleva "=", así que UIDGCFG32 nunca lo toma por la clave.
          out.push(`// ${f.key}: not set, the value stored in the .BIN is kept`);
          continue;
        }
        const bi = /^Beacon([123])Interval$/.exec(f.key);
        if (bi && v === 0) out.push(`// Beacon ${bi[1]}: disabled (interval 0)`);
        out.push(`${f.key.padEnd(width)}= ${v}`.replace(/\s+$/, ""));
      }
    }
    out.push("");
    return out.join(eol);
  }

  // ---- Importación de un archivo existente -------------------------------
  function parse(text) {
    const values = defaults();
    const unknown = [];
    const seen = new Set();
    const clean = text.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const line of clean.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("//")) continue;
      const i = t.indexOf("=");
      if (i < 0) continue;
      const key = t.slice(0, i).trim();
      const f = field(key);
      if (f) { values[f.key] = normalize(f, t.slice(i + 1).trim()); seen.add(f.key); }
      else unknown.push(key);
    }
    if (/APNU18/i.test(values.BeaconDestination || "")) values._version = "1.8";
    // Claves que el archivo no trae: se completaron con la recomendación, pero UIDGCFG32 habría
    // conservado el valor del .BIN.
    const missing = FIELDS.filter((f) => !seen.has(f.key)).map((f) => f.key);
    return { values, unknown, missing };
  }

  // ---- Posición APRS -----------------------------------------------------
  // DDMM.mmN<tabla>DDDMM.mmW<símbolo>
  function aprsLatLon(lat, lon, table, symbol) {
    lat = Number(lat); lon = Number(lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error(T("v.badLat"));
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new Error(T("v.badLon"));
    const fmt = (deg, dw) => {
      const a = Math.abs(deg);
      let d = Math.floor(a);
      let m = Math.round((a - d) * 60 * 100) / 100;
      if (m >= 60) { d += 1; m = 0; }
      return String(d).padStart(dw, "0") + m.toFixed(2).padStart(5, "0");
    };
    const la = fmt(lat, 2) + (lat >= 0 ? "N" : "S");
    const lo = fmt(lon, 3) + (lon >= 0 ? "E" : "W");
    return `${la}${table || "/"}${lo}${symbol || "#"}`;
  }
  // Reporte de posición fija sin hora: !DDMM.mmN<tabla>DDDMM.mmW<símbolo><comentario>
  function aprsPosition(lat, lon, table, symbol, comment) {
    return "!" + aprsLatLon(lat, lon, table, symbol) + (comment || "");
  }


  // ---- Símbolos APRS más usados -----------------------------------------
  // Código de 2 caracteres: tabla u overlay + símbolo. Ver aprs.org/symbols/symbols-new.txt
  const SYMBOLS = [
    { code: "/#", use: ["station", "object"] }, // digipeater genérico
    { code: "1#", use: ["station", "object"] }, // digi fill-in WIDE1-1
    { code: "L#", use: ["station", "object"] }, // digi WIDEn-N con límite de saltos
    { code: "I#", use: ["station", "object"] }, // digi con IGate
    { code: "E#", use: ["station", "object"] }, // digi con energía de emergencia
    { code: "/r", use: ["repeater", "object"] }, // repetidora (torre)
    { code: "I&", use: ["station", "object"] }, // IGate
    { code: "R&", use: ["station", "object"] }, // IGate solo recepción
    { code: "T&", use: ["station", "object"] }, // IGate TX a 1 salto
    { code: "/&", use: ["object"] },            // gateway HF
    { code: "/-", use: ["station", "object"] }, // casa
  ];
  // Overlays de digipeater (symbols-new.txt): 1# fill-in WIDE1-1, L# WIDEn-N con límite de saltos, /# genérico.
  const TYPE_SYMBOL = { fillin: "1#", full: "/#", fullTrap: "L#" };

  // Alias que no coinciden con ninguna ruta real. No hay forma de vaciar UIFloodCall/UITraceCall desde
  // el .TXT: UIDGCFG32 conserva los caracteres del .BIN si el valor está vacío o falta (0x4010D0), y el
  // UIDIGI.BIN original trae UIFloodCall = WIDE y UITraceCall = TRACE.
  const NO_FLOOD = "NOFLD";
  const NO_TRACE = "NOTRC";
  // Rutas largas que un digi full "atrapa": coinciden exactamente con UIDigiCall, el digi pone su
  // indicativo y la ruta termina ahí (N8DEU). Perfiles:
  //   standard: WIDE7-7 a WIDE4-4
  //   strict:   además WIDE3-3 y WIDE3-2, la lista de N8DEU para zonas con mucho tráfico
  //   none:     sin trapping
  // Con WIDE1-1 delante, el perfil más largo usa 7 de las 8 entradas de UIDigiCall (57 bytes: 8 x 7 + 1).
  // Una lista propia se arma en modo experto (máximo 8).
  const TRAP_PROFILES = {
    standard: ["WIDE7-7", "WIDE6-6", "WIDE5-5", "WIDE4-4"],
    strict: ["WIDE7-7", "WIDE6-6", "WIDE5-5", "WIDE4-4", "WIDE3-3", "WIDE3-2"],
    none: [],
  };
  const TRAP_CALLS = TRAP_PROFILES.strict;
  // Respuestas guardadas por versiones anteriores: trap = true / false.
  const trapProfile = (a) => (a.trap === false ? "none" : TRAP_PROFILES[a.trap] ? a.trap : "standard");

  // ---- PHG: tablas de la especificación APRS -----------------------------
  // P = d² W, H = 10·2^d pies sobre el terreno promedio, G = d dB, D = d·45° (0 = omni)
  const PHG = {
    p: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => ({ d, w: d * d })),
    h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => ({ d, ft: 10 * 2 ** d, m: Math.round(10 * 2 ** d * 0.3048) })),
    g: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => ({ d })),
    dir: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((d) => ({ d, deg: d * 45 })),
  };
  function phgCode(phg) {
    if (!phg || phg.p === "" || phg.h === "" || phg.g === "" || phg.p == null || phg.h == null || phg.g == null) return "";
    return `PHG${phg.p}${phg.h}${phg.g}${phg.dir === "" || phg.dir == null ? 0 : phg.dir}`;
  }
  const emptyPhg = () => ({ p: "", h: "", g: "", dir: "" });

  // Tonos CTCSS estándar (Hz) y códigos DCS estándar, para los desplegables de la repetidora.
  const CTCSS = [67.0, 69.3, 71.9, 74.4, 77.0, 79.7, 82.5, 85.4, 88.5, 91.5, 94.8, 97.4, 100.0, 103.5, 107.2,
    110.9, 114.8, 118.8, 123.0, 127.3, 131.8, 136.5, 141.3, 146.2, 151.4, 156.7, 159.8, 162.2, 165.5, 167.9,
    171.3, 173.8, 177.3, 179.9, 183.5, 186.2, 189.9, 192.8, 196.6, 199.5, 203.5, 206.5, 210.7, 218.1, 225.7,
    229.1, 233.6, 241.8, 250.3, 254.1];
  const DCS = ("023 025 026 031 032 036 043 047 051 053 054 065 071 072 073 074 114 115 116 122 125 131 132 134 " +
    "143 145 152 155 156 162 165 172 174 205 212 223 225 226 243 244 245 246 251 252 255 261 263 265 266 271 " +
    "274 306 311 315 325 331 332 343 346 351 356 364 365 371 411 412 413 423 431 432 445 446 452 454 455 462 " +
    "464 465 466 503 506 516 523 526 532 546 565 606 612 624 627 631 632 654 662 664 703 712 723 731 732 734 743 754").split(" ");

  // ---- Objeto de repetidora (aprs.org/info/freqspec.txt) -----------------
  // El asistente obliga a darle al objeto un nombre propio con forma de indicativo-SSID
  // (p. ej. LU9CNS-R o LU9CNS-10), distinto del indicativo del digi. La frecuencia va en los
  // 10 primeros caracteres del comentario, como permite freqspec:
  //   ;LU9CNS-R *111111z...r146.940MHz T088 -060 R40k comentario
  // rpName "freq" (nombre = frecuencia, ;146.940  *...) queda solo para reproducir los archivos
  // de referencia y las EPROM probadas en el aire; la interfaz ya no lo ofrece.
  const RP_NAME_RE = /^(?=[A-Z0-9]*[0-9])[A-Z0-9]{3,6}-([1-9]|1[0-5]|[A-Z]{1,2})$/;
  const rpNamed = (e) => e.rpName !== "freq";
  function repeaterOwnName(e) { return String(e.name || "").trim().toUpperCase(); }
  function repeaterName(e) {
    const f = Number(e.freq);
    if (!(f >= 100 && f < 1000)) return "";
    if (rpNamed(e)) {
      const n = repeaterOwnName(e);
      return RP_NAME_RE.test(n) ? n.padEnd(9, " ") : "";
    }
    // Forma anterior: la frecuencia FFF.FFF completada con espacios hasta 9 caracteres.
    return f.toFixed(3).padEnd(9, " ");
  }
  function repeaterComment(e) {
    const parts = [];
    if (rpNamed(e)) parts.push(Number(e.freq).toFixed(3) + "MHz");
    if (e.toneType === "off") parts.push(e.narrow ? "toff" : "Toff");
    else if (e.toneType) {
      const v = e.toneType === "D" ? String(e.toneVal).padStart(3, "0") : String(Math.floor(Number(e.toneVal))).padStart(3, "0");
      parts.push((e.narrow ? e.toneType.toLowerCase() : e.toneType) + v);
    }
    if (e.offset !== "" && e.offset != null) {
      const o = Number(e.offset);
      parts.push((o < 0 ? "-" : "+") + String(Math.round(Math.abs(o) / 10)).padStart(3, "0"));
    }
    if (e.range !== "" && e.range != null) parts.push(`R${String(Math.round(Number(e.range))).padStart(2, "0")}${e.rangeUnit || "k"}`);
    if (e.comment) parts.push(e.comment);
    return parts.join(" ");
  }

  // ---- Respuestas del asistente -------------------------------------------
  function defaultExtra(kind) {
    return {
      kind: kind || "none",          // none | repeater | object | status
      path: "", interval: 600,       // freqspec: objeto de repetidora DIRECTO cada 10 min
      sameLoc: true, lat: "", lon: "",
      symbol: kind === "repeater" ? "/r" : "/#",
      name: "", comment: "", phg: emptyPhg(), status: "",
      rpName: "call", freq: "", toneType: "T", toneVal: "", narrow: false, offsetSel: "", offset: "", range: "", rangeUnit: "k",
    };
  }
  function defaultAnswers() {
    return {
      type: "fillin",
      call: "",
      station: {
        enabled: true, lat: "", lon: "", symbol: "", comment: "", phg: emptyPhg(),
        path: "WIDE2-1", interval: 1800,
      },
      trap: "standard", // solo digi full: standard | strict | none (ver TRAP_PROFILES)
      extras: [defaultExtra("none"), defaultExtra("none")],
    };
  }

  function typeSymbol(a) {
    if (a.type === "full") return trapProfile(a) === "none" ? TYPE_SYMBOL.full : TYPE_SYMBOL.fullTrap;
    return TYPE_SYMBOL.fillin;
  }
  function stationSymbol(a) { return a.station.symbol || typeSymbol(a); }

  function stationText(a) {
    const s = a.station;
    if (s.lat === "" || s.lon === "") return "";
    const sym = stationSymbol(a);
    const phg = phgCode(s.phg);
    const comment = [phg, s.comment].filter(Boolean).join(" ");
    return aprsPosition(s.lat, s.lon, sym[0], sym[1], comment);
  }

  function extraLoc(a, e) { return e.sameLoc ? a.station : e; }

  function extraText(a, e) {
    if (e.kind === "status") return ">" + (e.status || "");
    const loc = extraLoc(a, e);
    if (loc.lat === "" || loc.lon === "") return "";
    let name, sym, comment;
    if (e.kind === "repeater") {
      name = repeaterName(e);
      sym = "/r";
      comment = repeaterComment(e);
    } else {
      name = String(e.name || "").slice(0, 9);
      sym = e.symbol || "/#";
      comment = [phgCode(e.phg), e.comment].filter(Boolean).join(" ");
    }
    // Objeto APRS con la marca de hora "permanente" 111111z.
    return ";" + name.padEnd(9, " ") + "*111111z" + aprsLatLon(loc.lat, loc.lon, sym[0], sym[1]) + comment;
  }

  function buildConfig(a) {
    const v = defaults();
    const call = String(a.call || "").toUpperCase().trim();
    v.DigipeaterCallsign = call;
    v.DigipeaterAlias = "";
    v.BeaconDestination = "APNU3B"; // valor de UIDIGI 1.9 beta 3 según N8DEU
    // Esquema moderno WIDEn-N. Sin RELAY ni alias regionales (se pueden poner en modo experto).
    const full = a.type === "full";
    v.UIDigiCall = ["WIDE1-1", ...(full ? TRAP_PROFILES[trapProfile(a)] : [])].join(",");
    v.UITraceCall = full ? "WIDE" : NO_TRACE;
    v.UIFloodCall = NO_FLOOD;
    v.UITRACEOptions = 2;
    v.UIFLOODOptions = 6;
    v.InfoText = String(a.station.comment || "").slice(0, 80) || (call ? `UIDIGI ${call}` : "");

    const safe = (fn) => { try { return fn(); } catch (e) { return ""; } };
    const slots = [
      a.station.enabled ? { path: a.station.path, interval: a.station.interval, text: safe(() => stationText(a)) } : null,
      ...a.extras.map((e) => (e.kind !== "none" ? { path: e.path, interval: e.interval, text: safe(() => extraText(a, e)) } : null)),
    ];
    slots.forEach((b, idx) => {
      const i = idx + 1;
      v[`Beacon${i}Offset`] = 0;
      if (!b) {
        // Baliza sin usar: intervalo 0. Se escribe un estado corto en lugar de un texto vacío: si el
        // firmware la enviara igual, sale un estado inofensivo y no un paquete sin datos.
        v[`Beacon${i}Interval`] = 0; v[`Beacon${i}Path`] = "";
        v[`Beacon${i}Text`] = (">UIDIGI " + call).trim();
        return;
      }
      // Se restan 10 s por baliza para que no salgan juntas. No se usan los BeaconXOffset porque,
      // según N8DEU, el firmware los suma al intervalo en cada ciclo en vez de desfasar el inicio.
      v[`Beacon${i}Interval`] = Math.max(60, Number(b.interval) - idx * 10);
      v[`Beacon${i}Path`] = b.path;
      v[`Beacon${i}Text`] = b.text;
    });
    return v;
  }

  // Slots 2 y 3 con ruta vacía. En el UIDIGI.BIN original esas rutas traen WIDE,WIDE y TRACE7-7;
  // UIDGCFG32 las vacía dejando los bytes de SSID (docs/UIDGCFG32.md) y N8DEU observó que no quedan
  // en blanco. Con UIGOLD.BIN no hay duda.
  function blankPathSlots(v) {
    return [2, 3].filter((i) => normalize(field(`Beacon${i}Path`), v[`Beacon${i}Path`]) === "");
  }

  const api = { GROUPS, FIELDS, field, defaults, normalize, validateField, validate, generate, parse,
    aprsLatLon, aprsPosition, SYMBOLS, TYPE_SYMBOL, PHG, CTCSS, DCS, phgCode, emptyPhg, repeaterName, repeaterComment, repeaterOwnName, RP_NAME_RE,
    defaultExtra, defaultAnswers, typeSymbol, stationSymbol, NO_FLOOD, NO_TRACE, TRAP_CALLS, TRAP_PROFILES, trapProfile, keepWhenBlank, blankPathSlots, stationText, extraText, buildConfig, setTranslator };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.UIDIGI = api;
})(typeof window !== "undefined" ? window : this);
