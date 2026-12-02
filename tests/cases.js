/*
 * Tests de app.js. Corren igual en Node (tests/node.test.js) y en el navegador (tests/index.html).
 * Cada test recibe ctx = { U, S, fixture(name) -> Promise<string>, eq, ok }.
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

  // ---- Escenarios de referencia ---------------------------------------------------
  test("los escenarios generan exactamente los archivos de referencia", async ({ U, S, fixture, eq }) => {
    for (const s of S) eq(U.generate(U.buildConfig(s.answers)), await fixture(s.id + ".TXT"), s.id);
  });

  if (typeof module !== "undefined" && module.exports) module.exports = T;
  else root.UIDIGI_TESTS = T;
})(typeof window !== "undefined" ? window : this);
