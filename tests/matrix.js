/*
 * Matriz de pruebas para UIDGCFG32 (y para comparar con el UIDGCFG de DOS).
 *
 * Cada caso es un .TXT que se aplica a una copia del UIDIGI.BIN de fábrica (UIDG19B3.ZIP).
 * "expect" es la PREDICCIÓN escrita a mano a partir del desensamblado de UIDGCFG32, no la salida
 * del simulador: los tests comparan las dos, y tools/verify.html compara la salida real del
 * programa con el simulador byte a byte.
 *
 *   expect:  valores decodificados por campo (los campos que no figuran no deben cambiar ni un byte)
 *   bytes:   bytes exactos en offsets del BIN
 *   console: mensajes después del encabezado (sin el carácter BEL)
 *   exit:    código de salida (0 escribe el BIN; 3 error en una ruta, no escribe)
 *   basis:   "estático" = deducido del código; "doc" = además lo dice una fuente; "hipótesis" =
 *            depende de algo que el análisis no puede asegurar
 *
 * Ejecutada con UIDGCFG32 real el 2026-12-03: los 18 casos coinciden con el simulador en imagen,
 * consola y código de salida (docs/verificacion/UIDGCFG32-2026-12-03.json). El UIDGCFG de DOS coincide
 * en 14 casos; en M12, M16, M17 y M18 escribe UIFLOODOptions en UITRACEOptions (UIDGCFG-DOS-2026-12-03.json).
 */
(function (root) {
  "use strict";
  const TEXTS_MISSING = ["SysopPassword", "InfoText", "Beacon1Text", "Beacon2Text", "Beacon3Text"]
    .map((k) => `Error: Reading ${k}. Use default.`);

  const M = [
    { id: "M01", title: "Archivo vacío: no cambia nada", basis: "estático",
      lines: [], expect: {}, console: TEXTS_MISSING },

    { id: "M02", title: "Comentarios // y bloques /* */; un /* ... */ en una sola línea descarta también las siguientes",
      basis: "estático",
      lines: ["// TxDelay = 5", "/*", "TxDelay = 6", "*/", "/* Frack = 1 */", "Frack = 2", "*/", "Retry = 3"],
      expect: { Retry: 3 }, console: TEXTS_MISSING },

    { id: "M03", title: "Números: vacío = 0, sin control de rango, atoi",
      basis: "estático",
      lines: ["TxDelay =", "FullDuplex = 300", "PPersistance = 70000", "SlotTime = -1", "Frack = 12abc",
        "Maxframe = abc", "Retry = 0x10", "RespTime =   42   ", "LinkCheck = +7", "AuxRate = 4294967297"],
      expect: { TxDelay: 0, FullDuplex: 44, PPersistance: 4464, SlotTime: 65535, Frack: 12, Maxframe: 0, Retry: 0,
        RespTime: 42, LinkCheck: 7, AuxRate: 1 },
      console: TEXTS_MISSING },

    { id: "M04", title: "Nombres: mayúsculas, sangría, sin '=', un carácter de más, mal escritos",
      basis: "estático",
      lines: ["txdelay = 9", "   frack = 7", "Maxframes = 2", "RetryX = 3", "PreeemptedDigipeat = 3", "PPersist = 5",
        "SlotTime 20", "UIDIGICallSubstitution = 0", "UIDigiCall = WIDE1-1"],
      // Maxframes / RetryX coinciden con Maxframe / Retry y el valor leído es "s = 2" / "X = 3" -> atoi = 0.
      expect: { TxDelay: 9, Frack: 7, Maxframe: 0, Retry: 0, SlotTime: 20, UIDIGICallSubstitution: 0, UIDigiCall: "WIDE1-1" },
      console: TEXTS_MISSING },

    { id: "M05", title: "Clave repetida: gana la primera", basis: "estático",
      lines: ["Frack = 3", "Frack = 7"], expect: { Frack: 3 }, console: TEXTS_MISSING },

    { id: "M06", title: "Comentario al final de una línea: la línea se ignora", basis: "estático",
      lines: ["Maxframe = 2 // two", "Retry = 5", "UIPID = 0 /* c */", "RespTime = 50", "LinkCheck = 60", "*/", "Frack = 9"],
      expect: { Retry: 5, Frack: 9 }, console: TEXTS_MISSING },

    { id: "M07", title: "Textos: vacío, demasiado largo, espacios, // después de otra /",
      basis: "estático",
      lines: ["Beacon1Text =", "Beacon2Text = " + "x".repeat(71), "Beacon3Text =    hola   ",
        "InfoText = !3434.30S/05827.91W# a//b", "SysopPassword = // secreto"],
      expect: { Beacon1Text: "", Beacon3Text: "hola   ", InfoText: "!3434.30S/05827.91W# a//b" },
      bytes: { 0x3F0: 0x00, 0x3F1: 0x30 }, // solo el primer byte de Beacon1Text pasa a 0
      console: ["Error: Reading SysopPassword. Use default.", "Error: Reading Beacon2Text. Use default."] },

    { id: "M08", title: "DigipeaterAlias vacío: copia el indicativo", basis: "estático",
      lines: ["DigipeaterCallsign = LU9CNS-1", "DigipeaterAlias ="],
      expect: { DigipeaterCallsign: "LU9CNS-1", DigipeaterAlias: "LU9CNS" },
      console: [...TEXTS_MISSING, "Warning: Digipeater Callsign and Alias are equal!"] },

    { id: "M09", title: "Indicativos: vacío, SSID > 15, más de 6 caracteres, minúsculas",
      basis: "estático",
      lines: ["DigipeaterCallsign =", "BeaconDestination = apnu3b-16", "AuxDestination = LU9CNSXY-3",
        "UIFloodCall =", "UITraceCall = TRACE-0"],
      expect: { DigipeaterCallsign: "UIDIGI", BeaconDestination: "APNU3B", AuxDestination: "LU9CNS", UITraceCall: "TRACE" },
      // El byte de SSID queda (byte del BIN & 0x1E) cuando el valor está vacío o el SSID no es válido.
      bytes: { 0x049: 0x00, 0x056: 0x00, 0x05D: 0x60, 0x29E: 0x00, 0x2A5: 0x60 },
      console: TEXTS_MISSING },

    { id: "M10", title: "Rutas: vacía, más de 8, separador incorrecto, elemento vacío",
      basis: "estático",
      lines: ["Beacon2Path =", "Beacon3Path = WIDE3-3",
        "UIDigiCall = WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4,WIDE3-3,WIDE3-2,WIDE2-2,WIDE2-1",
        "BudList = LU1ABC-1 LU2DEF", "PreemptCalls = WIDE2-2,,TRACE", "PreemptAdd = wide2-2"],
      expect: { Beacon2Path: "", Beacon3Path: "WIDE3-3",
        UIDigiCall: "WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4,WIDE3-3,WIDE3-2,WIDE2-2",
        BudList: "LU1ABC-1", PreemptCalls: "WIDE2-2,TRACE", PreemptAdd: "WIDE2-2" },
      // Ruta vaciada: los caracteres quedan en 0 pero el byte de SSID de cada entrada no se toca.
      bytes: { 0x097: 0x00, 0x09D: 0x60, 0x09E: 0x00, 0x0A4: 0x60, 0x0D6: 0x66 },
      console: TEXTS_MISSING },

    { id: "M11", title: "Ruta con solo comas: error y no escribe", basis: "estático",
      lines: ["Frack = 3", "Beacon1Path = ,"], exit: 3, expect: {},
      console: ["Error: Reading path ,", "Error: Reading file M11.TXT."] },

    { id: "M12", title: "Fin de línea LF (Unix) en vez de CRLF: mismo resultado que M16", basis: "estático",
      scenario: "full-lu9cns-1", eol: "\n", sameAs: "M16" },

    { id: "M13", title: "Ctrl-Z: fin de archivo en modo texto", basis: "doc",
      lines: ["Frack = 3", "\x1A", "Retry = 7"], expect: { Frack: 3 }, console: TEXTS_MISSING },

    { id: "M14", title: "Línea de más de 255 caracteres: el resto se lee como otra línea", basis: "estático",
      lines: ["// " + "x".repeat(252) + "Frack = 2"], expect: { Frack: 2 }, console: TEXTS_MISSING },

    { id: "M15", title: "Línea sin salto final", basis: "estático",
      lines: ["Frack = 4"], noFinalEol: true, expect: { Frack: 4 }, console: TEXTS_MISSING },

    { id: "M16", title: "Perfil Full generado por la app (LU9CNS-1)", basis: "estático",
      scenario: "full-lu9cns-1",
      // Alias y contraseña no se escriben: se conservan. Quedan los SSID de las entradas viejas.
      bytes: { 0x0A4: 0x60, 0x0D6: 0x6E },
      console: ["Error: Reading SysopPassword. Use default."] },

    { id: "M17", title: "Archivo real LU9CNS-1 de la versión 1.2.1 (alias y contraseña escritos vacíos)",
      basis: "estático", fixture: "user-full-LU9CNS-1.TXT",
      expect: { DigipeaterAlias: "LU9CNS", SysopPassword: "" },
      bytes: { 0x34E: 0x00, 0x34F: 0x42 },
      console: ["Warning: Digipeater Callsign and Alias are equal!"] },

    { id: "M18", title: "UIDIGI.TXT original 1.9b3 sobre el UIDIGI.BIN de fábrica", basis: "estático",
      fixture: "UIDIGI-1.9b3-original.TXT",
      // El BIN de fábrica no se generó con ese TXT: difieren 17 campos. PreeemptedDigipeat (mal escrita)
      // y DigipeaterEnable (no figura) quedan como en el BIN. El alias UIDIGI coincide con el indicativo.
      expect: { DigipeaterCallsign: "UIDIGI-2", DigipeaterAlias: "UIDIGI", Beacon2Path: "WIDE", Beacon3Path: "WIDE3-3",
        DuplicateSuppression: 25, HandleUISSID: 0, ReplyToQuery: 1, UIFLOODOptions: 1, SysopPassword: "defaultpassword",
        PreemptedDigipeat: 0, DigipeaterEnable: 1 },
      bytes: { 0x29E: 0x60, 0x2A5: 0x60, 0x0A4: 0x60 },
      console: ["Warning: Digipeater Callsign and Alias are equal!"] },
  ];

  // Texto exacto del caso (latin1), con CRLF salvo que se indique otra cosa.
  async function caseText(c, ctx) {
    if (c.fixture) return ctx.fixture(c.fixture);
    if (c.scenario) {
      const s = ctx.S.find((x) => x.id === c.scenario);
      return ctx.U.generate(ctx.U.buildConfig(s.answers), { eol: c.eol || "\r\n" });
    }
    const eol = c.eol || "\r\n";
    return c.lines.join(eol) + (c.lines.length && !c.noFinalEol ? eol : "");
  }

  const api = { CASES: M, caseText };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.UIDIGI_MATRIX = api;
})(typeof window !== "undefined" ? window : this);
