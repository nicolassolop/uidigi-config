/*
 * Tests de app.js. Corren igual en Node (tests/node.test.js) y en el navegador (tests/index.html).
 * Cada test recibe ctx = { U, S, F, fixture(name) -> Promise<string>, eq, ok }.
 * F es firmware.js. Las imágenes se arman con los fixtures *-cfg.hex (solo la zona de configuración,
 * sin código del firmware) y relleno 0xFF.
 */
(function (root) {
  "use strict";
  const T = [];
  const test = (name, fn) => T.push({ name, fn });

  // ---- Rangos y valores (UIDIGI.TXT / manual 1.9b3) -------------------------
  test("rangos del manual 1.9b3", ({ U, ok }) => {
    const bad = (k, v) => U.validateField(U.field(k), v) !== null;
    const good = (k, v) => U.validateField(U.field(k), v) === null;
    ok(good("Retry", 127) && bad("Retry", 128), "Retry 0-127");
    ok(good("RespTime", 6000) && bad("RespTime", 6001), "RespTime 0-6000");
    ok(good("DuplicateSuppression", 180) && bad("DuplicateSuppression", 181), "DuplicateSuppression 0-180");
    for (const k of ["TxDelay", "PPersistance", "SlotTime"]) ok(bad(k, 0) && good(k, 1) && good(k, 255) && bad(k, 256), k + " 1-255");
    ok(good("Frack", 15) && bad("Frack", 16), "Frack 1-15");
    ok(good("Maxframe", 7) && bad("Maxframe", 8), "Maxframe 1-7");
    ok(good("LoopSuppression", 3) && bad("LoopSuppression", 4), "LoopSuppression 0-3");
    ok(good("PreemptedDigipeat", 3) && bad("PreemptedDigipeat", 4), "PreemptedDigipeat 0-3");
    ok(good("Beacon1Text", "x".repeat(70)) && bad("Beacon1Text", "x".repeat(71)), "BeaconText 70");
    ok(good("InfoText", "x".repeat(80)) && bad("InfoText", "x".repeat(81)), "InfoText 80");
    ok(bad("Beacon1Text", "ñandú"), "solo ASCII");
    ok(good("Beacon1Path", "A,B,C,D,E,F,G,H") && bad("Beacon1Path", "A,B,C,D,E,F,G,H,I"), "8 saltos");
    ok(good("DigipeaterCallsign", "LU1ABC-15") && bad("DigipeaterCallsign", "LU1ABC-16") && bad("DigipeaterCallsign", "LU1ABCD"), "indicativo AX.25");
  });

  test("UIOnly y UIMessage valen 1 como en el original y se escriben siempre", ({ U, eq, ok }) => {
    const d = U.defaults();
    eq(d.UIOnly, 1); eq(d.UIMessage, 1);
    const txt = U.generate(Object.assign(d, { _version: "1.8" }));
    ok(/^UIOnly\s+= 1\r$/m.test(txt) && /^UIMessage\s+= 1\r$/m.test(txt), "también en 1.8");
  });

  // ---- Archivo original ------------------------------------------------------
  test("importa el UIDIGI.TXT original 1.9b3 sin claves desconocidas", async ({ U, fixture, eq }) => {
    const { values, unknown } = U.parse(await fixture("UIDIGI-1.9b3-original.TXT"));
    eq(unknown, []);
    eq(values.DigipeaterCallsign, "UIDIGI-2");
    eq(values.UIDigiCall, "RELAY,WIDE,TRACE");
    eq(values.PPersistance, 64);
    eq(values.SlotTime, 10);
    eq(values.DuplicateSuppression, 25);
    eq(values.Beacon3Path, "WIDE3-3");
    eq(values.Beacon1Text, "!0000.00N/00000.00W# (APRS DIGI UIDIGI 1.9B3) 1");
    eq(values.PreemptedDigipeat, 0); // escrito "PreeemptedDigipeat" en el original
    eq(values.BeaconDestination, "APNU19");
    eq(U.validate(values), {});
  });

  test("ida y vuelta sin pérdida con el archivo original", async ({ U, fixture, eq }) => {
    const a = U.parse(await fixture("UIDIGI-1.9b3-original.TXT")).values;
    const b = U.parse(U.generate(a)).values;
    eq(b, a);
  });

  test("ida y vuelta sin pérdida en cada escenario", ({ U, S, eq }) => {
    for (const s of S) {
      const v = U.buildConfig(s.answers);
      eq(U.parse(U.generate(v)).values, U.parse(U.generate(U.parse(U.generate(v)).values)).values, s.id);
      for (const f of U.FIELDS) eq(U.normalize(f, U.parse(U.generate(v)).values[f.key]), U.normalize(f, v[f.key]), s.id + " " + f.key);
    }
  });

  test("salida ASCII con CRLF", ({ U, S, ok }) => {
    for (const s of S) {
      const txt = U.generate(U.buildConfig(s.answers));
      ok(!/[^\x09\x0A\x0D\x20-\x7E]/.test(txt), s.id + " ASCII");
      ok(txt.split("\n").slice(0, -1).every((l) => l.endsWith("\r")), s.id + " CRLF");
    }
  });

  // ---- New-N -----------------------------------------------------------------
  test("fill-in: nunca deja vacíos UIFloodCall ni UITraceCall", ({ U, S, eq }) => {
    const v = U.buildConfig(S.find((s) => s.id === "fillin-basic").answers);
    eq(v.UIDigiCall, "WIDE1-1");
    eq(v.UIFloodCall, U.NO_FLOOD);
    eq(v.UITraceCall, U.NO_TRACE);
  });

  test("full: WIDE con trazado y trapping de WIDE4-4 a WIDE7-7", ({ U, S, eq }) => {
    const v = U.buildConfig(S.find((s) => s.id === "full-trap-repeater-status").answers);
    eq(v.UIDigiCall, "WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4");
    eq(v.UITraceCall, "WIDE");
    eq(v.UIFloodCall, U.NO_FLOOD);
    eq([v.UITRACEOptions, v.UIFLOODOptions], [2, 6]);
    const n = U.buildConfig(S.find((s) => s.id === "full-notrap-object").answers);
    eq(n.UIDigiCall, "WIDE1-1");
  });

  test("overlay del símbolo según el tipo", ({ U, S, eq }) => {
    const sym = (id) => U.stationSymbol(S.find((s) => s.id === id).answers);
    eq(sym("fillin-basic"), "1#");
    eq(sym("full-trap-repeater-status"), "L#");
    eq(sym("full-notrap-object"), "/#");
  });

  // ---- Balizas -----------------------------------------------------------------
  test("intervalos: resta de 10 s por ranura y offsets en 0", ({ U, S, eq }) => {
    const v = U.buildConfig(S.find((s) => s.id === "full-trap-repeater-status").answers);
    eq([v.Beacon1Interval, v.Beacon2Interval, v.Beacon3Interval], [1800, 590, 3580]);
    eq([v.Beacon1Offset, v.Beacon2Offset, v.Beacon3Offset], [0, 0, 0]);
  });

  test("ranuras sin usar: intervalo 0 y texto no vacío", ({ U, S, eq, ok }) => {
    const v = U.buildConfig(S.find((s) => s.id === "no-beacons").answers);
    for (const i of [1, 2, 3]) {
      eq(v[`Beacon${i}Interval`], 0);
      ok(v[`Beacon${i}Text`].startsWith(">"), "texto de estado inofensivo " + i);
    }
    eq(U.blankPathSlots(v), [2, 3]);
  });

  test("formatos APRS de las balizas", ({ U, S, eq, ok }) => {
    const v = U.buildConfig(S.find((s) => s.id === "full-trap-repeater-status").answers);
    eq(v.Beacon1Text, "!3125.20SL06411.28W#PHG5460 Cerro Uritorco");
    eq(v.Beacon2Text, ";146.940  *111111z3121.00S/06430.00WrT088 -060 R40k Club");
    eq(v.Beacon3Text, ">Digi operativo 144.930");
    const o = U.buildConfig(S.find((s) => s.id === "full-notrap-object").answers);
    eq(o.Beacon2Text, ";IGATE-CBA*111111z3125.20SI06411.28W&IGate RX");
    for (const t of [v.Beacon1Text, v.Beacon2Text, v.Beacon3Text, o.Beacon2Text]) ok(t.length <= 70, "<= 70: " + t);
  });

  test("coordenadas: redondeo y acarreo de minutos", ({ U, eq }) => {
    eq(U.aprsLatLon(-34.6037, -58.3816, "/", "#"), "3436.22S/05822.90W#");
    eq(U.aprsLatLon(10.99999, 0, "/", "#"), "1100.00N/00000.00E#");
    eq(U.aprsLatLon(0, -0.5, "/", "#"), "0000.00N/00030.00W#");
  });

  test("objeto de frecuencia según freqspec", ({ U, eq }) => {
    eq(U.repeaterName({ freq: 146.94 }), "146.940  ");
    eq(U.repeaterComment({ toneType: "C", toneVal: 100, narrow: true, offset: 600, range: 25, rangeUnit: "m" }), "c100 +060 R25m");
    eq(U.repeaterComment({ toneType: "D", toneVal: "023", offset: -5000 }), "D023 -500");
    eq(U.repeaterComment({ toneType: "off", offset: 0 }), "Toff +000");
  });

  // ---- Etapa D: auditoría contra UIDGCFG32 ---------------------------------------
  test("DigipeaterEnable existe, vale 1 y se escribe", ({ U, eq, ok }) => {
    eq(U.defaults().DigipeaterEnable, 1);
    ok(/^DigipeaterEnable\s+= 1\r$/m.test(U.generate(U.defaults())), "escrito");
    const order = U.FIELDS.map((f) => f.key);
    ok(order.indexOf("UIDigiCall") < order.indexOf("UIDIGICallSubstitution"), "UIDigiCall antes de UIDIGICallSubstitution");
  });

  test("alias del digi: 1-6 caracteres sin SSID", ({ U, ok }) => {
    const v = (x) => U.validateField(U.field("DigipeaterAlias"), x);
    ok(v("") === null && v("MNXXX") === null && v("ABCDEF") === null, "válidos");
    ok(v("ABCDEFG") !== null && v("RELAY-1") !== null, "inválidos");
  });

  test("textos: sin // ni /* ni nombres de parámetros", ({ U, ok }) => {
    const v = (x) => U.validateField(U.field("Beacon1Text"), x);
    ok(v("!3125.20S/06411.28W# Digi") === null, "normal");
    ok(v(">ver http://example.com") !== null, "//");
    ok(v(">a /* b") !== null, "/*");
    ok(v(">mi infotext") !== null && v(">retry") !== null, "nombre de parámetro");
  });

  // ---- Etapa E: imagen .BIN ---------------------------------------------------------
  const hexBytes = (txt) => {
    const h = txt.split(/\r?\n/).filter((l) => l && !l.startsWith("#")).join("");
    return Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
  };
  const image = async (F, fixture, name) => {
    const txt = await fixture(name);
    const seg = hexBytes(txt);
    const img = new Uint8Array(F.SIZE).fill(0xFF);
    img.set(seg, F.SIG_OFFSET);
    return { img, seg, segHash: /segmento: ([0-9a-f]{64})/.exec(txt)[1] };
  };

  test("los fixtures de configuración coinciden con su SHA-256", async ({ F, fixture, eq, ok }) => {
    for (const n of ["UIDIGI-1.9b3-cfg.hex", "UIGOLD-cfg.hex"]) {
      const { seg, segHash } = await image(F, fixture, n);
      eq(seg.length, F.CFG_END - F.SIG_OFFSET, n + " largo");
      const h = await F.sha256(seg);
      ok(h === null || h === segHash, n + " hash");
    }
    eq(await F.sha256(new Uint8Array([0x61, 0x62, 0x63])), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  test("el mapa cubre exactamente los parámetros de la app", ({ U, F, eq }) => {
    eq(F.LAYOUT.map((e) => e[0]).sort(), U.FIELDS.map((f) => f.key).sort());
    let end = F.CFG_START;
    for (const [k, off, len] of F.LAYOUT) { eq(off, end, k + " contiguo"); end = off + len; }
    eq(end, F.CFG_END);
  });

  test("lee la configuración de fábrica de UIDIGI.BIN", async ({ F, fixture, eq, ok }) => {
    const { img } = await image(F, fixture, "UIDIGI-1.9b3-cfg.hex");
    ok(F.check(img).ok, "firma y tamaño");
    const v = F.decode(img);
    eq([v.DigipeaterCallsign, v.DigipeaterAlias, v.BeaconDestination, v.AuxDestination], ["UIDIGI", "AA00AA", "APNU19", "AUX"]);
    eq([v.Beacon1Path, v.Beacon2Path, v.Beacon3Path, v.UIDigiCall], ["", "WIDE,WIDE", "TRACE7-7", "RELAY,WIDE,TRACE"]);
    eq([v.UIFloodCall, v.UITraceCall], ["WIDE", "TRACE"]);
    eq([v.TxDelay, v.PPersistance, v.SlotTime, v.Frack, v.Maxframe, v.Retry, v.RespTime, v.LinkCheck], [30, 64, 10, 5, 4, 10, 100, 18000]);
    eq([v.DigipeaterEnable, v.LoopSuppression, v.DuplicateSuppression, v.HandleUISSID, v.UIOnly, v.UIMessage], [1, 3, 28, 1, 1, 1]);
    eq([v.Beacon1Interval, v.Beacon2Interval, v.Beacon3Interval, v.ReplyToQuery, v.UIFLOODOptions, v.UITRACEOptions, v.UIPID], [600, 0, 0, 0, 0, 0, 240]);
    eq(v.InfoText, "UIDIGI 1.9 WRITTEN BY MARCO SAVEGNAGO IW3FQG\r");
  });

  test("UIGOLD solo difiere en las rutas de las balizas 2 y 3", async ({ F, fixture, eq }) => {
    const a = (await image(F, fixture, "UIDIGI-1.9b3-cfg.hex")).img, b = (await image(F, fixture, "UIGOLD-cfg.hex")).img;
    const diff = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
    eq(diff.length, 20);
    eq([Math.min(...diff), Math.max(...diff)], [0x097, 0x0D6]);
    const da = F.decode(a), db = F.decode(b);
    eq(Object.keys(da).filter((k) => da[k] !== db[k]), ["Beacon2Path", "Beacon3Path"]);
  });

  test("codificación de indicativos", ({ F, eq }) => {
    eq(Array.from(F.encodeCall("WIDE1-1", 7)), [0x57, 0x49, 0x44, 0x45, 0x31, 0x20, 0x62]); // "WIDE1 " + SSID 1
    eq(Array.from(F.encodeCall("lu1abc-15", 7)), [0x4C, 0x55, 0x31, 0x41, 0x42, 0x43, 0x7E]);
    eq(Array.from(F.encodeCall("MNXXX", 6)), [0x4D, 0x4E, 0x58, 0x58, 0x58, 0x20]);
    let threw = false; try { F.encodeCall("ABCDEFG", 7); } catch (e) { threw = true; }
    eq(threw, true);
  });

  test("simulación: escribe cada escenario solo en la zona de configuración", async ({ U, S, F, fixture, eq, ok }) => {
    const { img } = await image(F, fixture, "UIGOLD-cfg.hex");
    const before = F.decode(img);
    for (const s of S) {
      const vals = U.parse(U.generate(U.buildConfig(s.answers))).values;
      const r = F.apply(img, vals);
      const after = F.decode(r.image);
      for (const f of U.FIELDS) {
        const n = U.normalize(f, vals[f.key]);
        if (n === "") eq(after[f.key], before[f.key], s.id + " " + f.key + " vacío se conserva");
        else eq(after[f.key], n, s.id + " " + f.key);
      }
      for (let i = 0; i < img.length; i++) if (i < F.CFG_START || i >= F.CFG_END) ok(r.image[i] === img[i], s.id + " fuera de zona");
      eq(F.apply(r.image, vals).changedBytes, 0, s.id + " idempotente");
    }
  });

  test("simulación: rechaza imágenes que no son UIDIGI 1.9b3", ({ F, ok }) => {
    let threw = false; try { F.apply(new Uint8Array(32768), {}); } catch (e) { threw = true; }
    ok(threw && !F.check(new Uint8Array(32039)).ok, "rechazada");
  });

  // ---- Perfil Full: archivo real LU9CNS-1 -------------------------------------------
  test("perfil Full: el archivo real LU9CNS-1 coincide con el asistente", async ({ U, S, fixture, eq }) => {
    const { values, unknown } = U.parse(await fixture("user-full-LU9CNS-1.TXT"));
    eq(unknown, []);
    eq(U.validate(values), {});
    const v = U.buildConfig(S.find((s) => s.id === "full-lu9cns-1").answers);
    for (const f of U.FIELDS) eq(U.normalize(f, values[f.key]), U.normalize(f, v[f.key]), f.key);
  });

  test("perfil Full: valores verificados contra la documentación", async ({ U, fixture, eq, ok }) => {
    const v = U.parse(await fixture("user-full-LU9CNS-1.TXT")).values;
    // 1. UITRACE bit 1 = marca n-0 como repetido (CHANGES.TXT 1.8b6; N8DEU usa 2)
    eq([v.UITraceCall, v.UITRACEOptions], ["WIDE", 2]);
    // 2. Coincidencias exactas: WIDE1-1 y trapping WIDE7-7..WIDE4-4 (N8DEU)
    eq(v.UIDigiCall, "WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4");
    ok(v.UIDigiCall.split(",").length <= 8, "máximo 8");
    // 3-4. UIFLOOD neutralizado; opciones 6 = bit 1 (inserta indicativo) + bit 2 (marca n-0)
    eq([v.UIFloodCall, v.UIFLOODOptions], [U.NO_FLOOD, 6]);
    eq(v.UIFLOODOptions & 1, 0); eq(v.UIFLOODOptions & 8, 0);
    // 5. Acceso al canal según N8DEU (equivale a DWAIT=0)
    eq([v.PPersistance, v.SlotTime], [255, 1]);
    // 9. Baliza 3 deshabilitada
    eq(v.Beacon3Interval, 0);
    // 10. Claves que lee UIDGCFG32 (tabla de claves del ejecutable)
    eq([v.DigipeaterEnable, v.PreemptedDigipeat], [1, 0]);
  });

  test("perfil Full: el TXT marca las balizas deshabilitadas", ({ U, S, ok }) => {
    const txt = U.generate(U.buildConfig(S.find((s) => s.id === "full-lu9cns-1").answers));
    ok(/\/\/ Beacon 3: disabled \(interval 0\)\r\nBeacon3Interval\s+= 0\r/.test(txt), "comentario antes del intervalo");
    ok(!/disabled.*\r\nBeacon[12]Interval/.test(txt), "solo la 3");
    const comments = txt.split("\r\n").filter((l) => l.startsWith("//"));
    ok(!comments.some((l) => U.FIELDS.some((f) => l.toUpperCase().includes(f.key.toUpperCase()))), "ningún comentario contiene un nombre de clave");
  });

  test("perfil Full: overlay L# con trapping, /# elegido a mano en LU9CNS-1", ({ U, S, eq }) => {
    const a = S.find((s) => s.id === "full-lu9cns-1").answers;
    eq(U.typeSymbol(a), "L#");
    eq(U.stationSymbol(a), "/#");
  });

  test("perfil Full: simulación sobre UIGOLD escribe los offsets esperados", async ({ U, F, fixture, eq }) => {
    const txt = await fixture("UIGOLD-cfg.hex");
    const seg = Uint8Array.from(txt.split(/\r?\n/).filter((l) => l && !l.startsWith("#")).join("").match(/../g), (x) => parseInt(x, 16));
    const img = new Uint8Array(F.SIZE).fill(0xFF); img.set(seg, F.SIG_OFFSET);
    const r = F.apply(img, U.parse(await fixture("user-full-LU9CNS-1.TXT")).values).image;
    const u16 = (o) => r[o] | (r[o + 1] << 8);
    eq([u16(0x328), u16(0x34C), u16(0x344), u16(0x346), u16(0x31A), u16(0x31C)], [1, 0, 6, 2, 255, 1]);
    eq(F.decode(r).Beacon3Path, ""); // vacía: se conserva la de UIGOLD
  });

  // ---- Escenarios de referencia ---------------------------------------------------
  test("los escenarios generan exactamente los archivos de referencia", async ({ U, S, fixture, eq }) => {
    for (const s of S) eq(U.generate(U.buildConfig(s.answers)), await fixture(s.id + ".TXT"), s.id);
  });

  if (typeof module !== "undefined" && module.exports) module.exports = T;
  else root.UIDIGI_TESTS = T;
})(typeof window !== "undefined" ? window : this);
