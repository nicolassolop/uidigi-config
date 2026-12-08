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
    eq(U.repeaterName({ rpName: "freq", freq: 146.94 }), "146.940  ");
    eq(U.repeaterComment({ rpName: "freq", toneType: "C", toneVal: 100, narrow: true, offset: 600, range: 25, rangeUnit: "m" }), "c100 +060 R25m");
    eq(U.repeaterComment({ rpName: "freq", toneType: "D", toneVal: "023", offset: -5000 }), "D023 -500");
    eq(U.repeaterComment({ rpName: "freq", toneType: "off", offset: 0 }), "Toff +000");
  });

  test("objeto de repetidora: nombre propio indicativo-SSID obligatorio, frecuencia al principio del comentario", ({ U, eq }) => {
    const a = U.defaultAnswers();
    Object.assign(a.station, { lat: "-34.5870", lon: "-58.4977" });
    const e = Object.assign(U.defaultExtra("repeater"), { freq: "146.805", toneVal: "88.5", offset: "-600", range: "30", comment: "Repetidora VHF" });
    eq(e.rpName, "call");
    eq(U.repeaterName(e), "", "sin nombre no hay objeto");
    e.name = "lu9cns-r";
    eq(U.extraText(a, e), ";LU9CNS-R *111111z3435.22S/05829.86Wr146.805MHz T088 -060 R30k Repetidora VHF");
    eq(U.repeaterComment(e).slice(0, 10), "146.805MHz");
    for (const good of ["LU9CNS-R", "LU9CNS-10", "LU1ABC-15", "LU1AB-2", "LU9CNS-RP", "CX1AA-1"]) eq(U.repeaterName(Object.assign({}, e, { name: good })), good.padEnd(9, " "), good);
    for (const bad of ["", "LU9CNS", "LU9CNS-0", "LU9CNS-16", "LU9CNS-R1", "LU9CNS-RPT", "ABCDEF-1", "LU-1", "LU9/CN-1", "LU 9-1", "-R"])
      eq(U.repeaterName(Object.assign({}, e, { name: bad })), "", bad);
    eq(U.repeaterName(Object.assign({}, e, { freq: "" })), "");
    // Forma anterior (nombre = frecuencia), solo para los archivos de referencia y las EPROM probadas el 2026-12-08.
    eq(U.extraText(a, Object.assign({}, e, { rpName: "freq" })), ";146.805  *111111z3435.22S/05829.86WrT088 -060 R30k Repetidora VHF");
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

  test("textos: sin //, /* ni */; los nombres de parámetros están permitidos", ({ U, ok, eq }) => {
    const v = (x) => U.validateField(U.field("Beacon1Text"), x);
    ok(v("!3125.20S/06411.28W# Digi") === null, "normal");
    ok(v(">ver http://example.com") !== null, "//");
    ok(v(">a /* b") !== null, "/*");
    ok(v(">a */ b") !== null, "*/");
    ok(v(">mi infotext") === null && v(">retry") === null, "UIDGCFG32 compara el principio de la línea, no busca en toda la línea");
    eq(U.normalize(U.field("Beacon1Text"), "  hola  "), "hola");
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
    const abc = await F.sha256(new Uint8Array([0x61, 0x62, 0x63])); // null sin WebCrypto
    ok(abc === null || abc === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "SHA-256");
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

  // Lo que la app quiere que quede en el BIN: el valor del .TXT, o el del BIN si la clave no se escribe.
  const intended = (U, f, cfg, before) => {
    const n = U.normalize(f, cfg[f.key]);
    return n === "" && U.keepWhenBlank(f) ? before[f.key] : n;
  };

  test("UIDGCFG32: cada escenario sobre UIDIGI.BIN y UIGOLD.BIN deja los valores pedidos", async ({ U, S, F, G, fixture, eq, ok }) => {
    for (const n of ["UIDIGI-1.9b3-cfg.hex", "UIGOLD-cfg.hex"]) {
      const { img } = await image(F, fixture, n);
      const before = F.decode(img);
      for (const s of S) {
        const cfg = U.buildConfig(s.answers);
        const r = G.simulate(img, U.generate(cfg));
        eq([r.exitCode, r.uncertain], [0, []], s.id);
        const after = F.decode(r.image);
        for (const f of U.FIELDS) eq(after[f.key], intended(U, f, cfg, before), `${n} ${s.id} ${f.key}`);
        for (let i = 0; i < img.length; i++) if (i < F.CFG_START || i >= F.CFG_END) ok(r.image[i] === img[i], s.id + " fuera de zona");
        const again = G.simulate(r.image, U.generate(cfg));
        eq(again.fields.filter((f) => f.changed).map((f) => f.key), [], s.id + " idempotente");
        eq(r.console.slice(1).filter((l) => !/^Error: Reading SysopPassword\./.test(l)), [], s.id + " sin otros mensajes");
      }
    }
  });

  test("UIDGCFG32: rechaza imágenes sin la firma UIDIGI19", ({ G, F, eq, ok }) => {
    const r = G.simulate(new Uint8Array(32768), "TxDelay = 5\r\n");
    eq([r.exitCode, r.written], [1, false]);
    ok(!F.check(new Uint8Array(32039)).ok, "check");
  });

  test("matriz: el simulador coincide con las predicciones hechas a mano", async (ctx) => {
    const { F, G, eq } = ctx;
    const MX = typeof module !== "undefined" && module.exports ? require("./matrix.js") : root.UIDIGI_MATRIX;
    const { img: base } = await image(F, ctx.fixture, "UIDIGI-1.9b3-cfg.hex");
    const before = F.decode(base), res = {};
    for (const c of MX.CASES) res[c.id] = G.simulate(base, await MX.caseText(c, ctx), { txtName: c.id + ".TXT" });
    for (const c of MX.CASES) {
      const r = res[c.id];
      eq(r.uncertain, [], c.id + " sin incertidumbre");
      eq(r.exitCode, c.exit || 0, c.id + " exit");
      if (c.console) eq(r.console.slice(1), c.console, c.id + " consola");
      if (c.sameAs) { eq(G.diff(r.image, res[c.sameAs].image), [], c.id + " igual a " + c.sameAs); continue; }
      if (!r.written) continue;
      const after = F.decode(r.image), exp = c.expect || {}, bytes = c.bytes || {};
      for (const k of Object.keys(exp)) eq(after[k], exp[k], c.id + " " + k);
      for (const [o, v] of Object.entries(bytes)) eq(r.image[o], v, c.id + " byte " + F.toHex(Number(o)));
      if (c.lines) {
        // Casos mínimos: ningún otro campo cambia ni un byte.
        const touched = new Set(Object.keys(exp));
        for (const o of Object.keys(bytes)) touched.add(F.LAYOUT.find(([, off, len]) => o >= off && o < off + len)[0]);
        eq(r.fields.filter((f) => f.changed && !touched.has(f.key)).map((f) => f.key), [], c.id + " sin otros cambios");
      }
    }
    // M16: todos los campos como los pide la app (alias y contraseña se conservan).
    const cfg = ctx.U.buildConfig(ctx.S.find((s) => s.id === "full-lu9cns-1").answers);
    const a16 = F.decode(res.M16.image);
    for (const f of ctx.U.FIELDS) eq(a16[f.key], intended(ctx.U, f, cfg, before), "M16 " + f.key);
  });

  test("UIDGCFG32: el mismo TXT da el mismo resultado funcional sobre UIDIGI.BIN y UIGOLD.BIN", async ({ U, S, F, G, fixture, eq }) => {
    const a = (await image(F, fixture, "UIDIGI-1.9b3-cfg.hex")).img, b = (await image(F, fixture, "UIGOLD-cfg.hex")).img;
    const txt = U.generate(U.buildConfig(S.find((s) => s.id === "full-lu9cns-1").answers));
    const ra = G.simulate(a, txt), rb = G.simulate(b, txt);
    eq(F.decode(ra.image), F.decode(rb.image));
    // Solo difiere el byte de SSID que queda de TRACE7-7 en la ruta de la baliza 3 de UIDIGI.BIN.
    eq(G.diff(ra.image, rb.image).map((d) => [d.offset, d.a, d.b, d.field]), [[0x0D6, 0x6E, 0x00, "Beacon3Path"]]);
  });

  test("UIDGCFG32: vaciar las rutas 2 y 3 de UIDIGI.BIN no da UIGOLD.BIN (quedan bytes de SSID)", async ({ F, G, fixture, eq }) => {
    const a = (await image(F, fixture, "UIDIGI-1.9b3-cfg.hex")).img, b = (await image(F, fixture, "UIGOLD-cfg.hex")).img;
    const r = G.simulate(a, "Beacon2Path =\r\nBeacon3Path =\r\n");
    eq(F.decode(r.image), F.decode(b));
    eq(G.diff(r.image, b).map((d) => [d.offset, d.a, d.b]), [[0x09D, 0x60, 0x00], [0x0D6, 0x6E, 0x00]]);
  });

  // ---- 1.4.0: descarga del .BIN (binbuild.js + firmware/UIDIGI.BIN) ----------------
  // ctx.B es binbuild.js; ctx.binary(ruta) devuelve los bytes de un archivo del repo.
  const realBase = async ({ B, F, binary }) => {
    const u = await binary(B.BASE_URL);
    const base = await B.baseFromUidigi(F, u);
    return { u, base };
  };

  test("firmware/UIDIGI.BIN es el original y la derivación da UIGOLD.BIN", async (ctx) => {
    const { B, F, eq, ok, fixture } = ctx;
    const { u, base } = await realBase(ctx);
    eq(u.length, F.SIZE);
    const h = await F.sha256(u);
    ok(h === null || h === B.UIDIGI_SHA, "SHA-256 de UIDIGI.BIN");
    if (h === null) return; // sin WebCrypto no se puede seguir
    eq(base.error, undefined);
    eq(base.hash, B.UIGOLD_SHA);
    const diff = []; for (let i = 0; i < u.length; i++) if (u[i] !== base.bytes[i]) diff.push(i);
    eq(diff.length, 20);
    for (const i of diff) ok(B.GOLD_ZERO.some(([a, b]) => i >= a && i <= b) && base.bytes[i] === 0, "byte " + F.toHex(i));
    // La zona de configuración coincide con el fixture de UIGOLD.
    const { seg } = await image(F, fixture, "UIGOLD-cfg.hex");
    eq(Array.from(base.bytes.subarray(F.SIG_OFFSET, F.CFG_END)), Array.from(seg));
  });

  test("checksum del programador", ({ B, eq }) => {
    eq(B.programmerSum(new Uint8Array(0)), "007F8000"); // 27C256 vacía: 32768 × FF
    eq(B.programmerSum(new Uint8Array([1, 2, 3])), (0xFF * 32765 + 6).toString(16).toUpperCase().padStart(8, "0"));
  });

  test("descarga del .BIN: cada escenario da exactamente la simulación de UIDGCFG32", async (ctx) => {
    const { U, S, F, G, B, eq, ok } = ctx;
    const { base } = await realBase(ctx);
    if (base.error === "nocrypto") return;
    for (const s of S) {
      const cfg = U.buildConfig(s.answers);
      const r = await B.build({ U, F, G }, base, cfg);
      eq([r.ok, r.errors], [true, []], s.id);
      eq(Array.from(r.image), Array.from(G.simulate(base.bytes, U.generate(cfg)).image), s.id + " bytes");
      for (let i = 0; i < r.image.length; i++) if (i < F.CFG_START || i >= F.CFG_END) ok(r.image[i] === base.bytes[i], s.id + " fuera de zona");
      eq(r.sum, B.programmerSum(r.image));
      eq(r.sha256, await F.sha256(r.image));
      eq(r.size, F.SIZE);
    }
  });

  test("descarga del .BIN: mismo TXT sobre UIDIGI.BIN y UIGOLD.BIN difiere en 0x6E de checksum", async (ctx) => {
    const { U, S, F, G, B, eq } = ctx;
    const { u, base } = await realBase(ctx);
    if (base.error === "nocrypto") return;
    const txt = U.generate(U.buildConfig(S.find((x) => x.id === "full-lu9cns-1").answers));
    const a = G.simulate(base.bytes, txt).image, b = G.simulate(u, txt).image;
    eq(parseInt(B.programmerSum(b), 16) - parseInt(B.programmerSum(a), 16), 0x6E);
  });

  // EPROM A y B de la prueba en el aire (docs/PRUEBA-EN-EL-AIRE.md): checksums leídos en el programador GQ-4x4.
  test("descarga del .BIN: reproduce los checksums de las EPROM probadas en el aire", async (ctx) => {
    const { U, S, F, G, B, eq } = ctx;
    const { u, base } = await realBase(ctx);
    if (base.error === "nocrypto") return;
    const cfg = Object.assign(U.buildConfig(S.find((x) => x.id === "full-lu9cns-1").answers), {
      Beacon1Path: "WIDE2-2", Beacon2Path: "WIDE2-2", Beacon3Path: "",
      Beacon1Interval: 1800, Beacon2Interval: 1790, Beacon3Interval: 580,
      Beacon1Text: "!3433.94S/05829.61W#PHG5340 UIDIGI en prueba",
      Beacon2Text: ";146.805  *111111z3435.22S/05829.86WrT088 -060 R30k Repetidora VHF",
      Beacon3Text: ">Prueba baliza 3", InfoText: "UIDIGI en prueba",
    });
    const r = await B.build({ U, F, G }, base, cfg);
    eq([r.ok, r.sum], [true, "003A69D5"], "EPROM A (UIGOLD)");
    eq(B.programmerSum(G.simulate(u, U.generate(cfg)).image), "003A6A43", "EPROM B (UIDIGI)");
  });

  test("descarga del .BIN: rechaza imágenes desconocidas, configuraciones inválidas y resultados alterados", async (ctx) => {
    const { U, S, F, G, B, eq, ok } = ctx;
    const { u, base } = await realBase(ctx);
    if (base.error === "nocrypto") return;
    const cfg = U.buildConfig(S.find((x) => x.id === "full-lu9cns-1").answers);
    const ctxm = { U, F, G };
    // Firmware alterado: un byte de código cambiado.
    const bad = new Uint8Array(u); bad[0x1000] ^= 0xFF;
    eq((await B.baseFromUidigi(F, bad)).error, "basehash");
    const bad2 = new Uint8Array(base.bytes); bad2[0x1000] ^= 0xFF;
    eq((await B.build(ctxm, { bytes: bad2 }, cfg)).errors, ["baseunknown"]);
    eq((await B.build(ctxm, null, cfg)).errors, ["nobase"]);
    // Configuración inválida.
    eq((await B.build(ctxm, base, Object.assign({}, cfg, { TxDelay: 0 }))).errors, ["cfg"]);
    // Simulador que toca un byte de código: lo detecta el control de zona.
    const Gout = { simulate: (img, txt) => { const r = G.simulate(img, txt); r.image[0x2000] ^= 1; return r; } };
    ok(/^outside/.test((await B.build({ U, F, G: Gout }, base, cfg)).errors[0]), "fuera de zona");
    // Simulador que escribe mal un valor: lo detecta la relectura.
    const Gin = { simulate: (img, txt) => { const r = G.simulate(img, txt); r.image[0x318] ^= 1; return r; } };
    eq((await B.build({ U, F, G: Gin }, base, cfg)).errors, ["readback: TxDelay"]);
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
    ok(comments.every((l) => !/=|\/\*|\*\//.test(l)), "comentarios sin '=', '/*' ni '*/'");
  });

  test("perfil Full: overlay L# con trapping, /# elegido a mano en LU9CNS-1", ({ U, S, eq }) => {
    const a = S.find((s) => s.id === "full-lu9cns-1").answers;
    eq(U.typeSymbol(a), "L#");
    eq(U.stationSymbol(a), "/#");
  });

  test("perfil Full: el archivo real sobre UIGOLD escribe los offsets esperados", async ({ F, G, fixture, eq }) => {
    const { img } = await image(F, fixture, "UIGOLD-cfg.hex");
    const sim = G.simulate(img, await fixture("user-full-LU9CNS-1.TXT"));
    const r = sim.image, u16 = (o) => r[o] | (r[o + 1] << 8);
    eq([u16(0x328), u16(0x34C), u16(0x344), u16(0x346), u16(0x31A), u16(0x31C)], [1, 0, 6, 2, 255, 1]);
    const d = F.decode(r);
    eq(d.Beacon3Path, "");
    // Escrito con la versión 1.2.1: "DigipeaterAlias =" y "SysopPassword =" vacíos.
    eq([d.DigipeaterAlias, d.SysopPassword], ["LU9CNS", ""]);
    eq(sim.console.slice(1), ["Warning: Digipeater Callsign and Alias are equal!"]);
  });

  test("generador: claves vacías que se omiten y claves vacías que se escriben", ({ U, eq, ok }) => {
    const v = Object.assign(U.defaults(), { DigipeaterCallsign: "LU1ABC", DigipeaterAlias: "", SysopPassword: "",
      TxDelay: "", BeaconDestination: "", UIFloodCall: "", Beacon2Path: "", Beacon2Text: "" });
    const txt = U.generate(v);
    for (const k of ["DigipeaterAlias", "SysopPassword", "TxDelay", "BeaconDestination", "UIFloodCall"]) {
      ok(!new RegExp("^" + k + "\\s*=", "m").test(txt), k + " no se escribe");
      ok(txt.includes(`// ${k}: not set, the value stored in the .BIN is kept`), k + " comentario");
    }
    ok(/^Beacon2Path\s+=\r$/m.test(txt) && /^Beacon2Text\s+=\r$/m.test(txt), "ruta y texto vacíos sí se escriben");
    eq(U.parse(txt).missing, ["DigipeaterAlias", "BeaconDestination", "UIFloodCall", "TxDelay", "SysopPassword"]);
  });

  test("trapping: perfiles estándar, estricto (N8DEU) y sin trapping", ({ U, S, eq, ok }) => {
    const a = JSON.parse(JSON.stringify(S.find((s) => s.id === "full-lu9cns-1").answers));
    const digi = (trap) => U.buildConfig(Object.assign(a, { trap })).UIDigiCall;
    eq(digi("standard"), "WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4");
    eq(digi("strict"), "WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4,WIDE3-3,WIDE3-2");
    eq(digi("none"), "WIDE1-1");
    eq([digi(true), digi(false)], [digi("standard"), digi("none")]); // respuestas guardadas antes de 1.3
    eq(U.typeSymbol(Object.assign(a, { trap: "strict" })), "L#");
    eq(U.typeSymbol(Object.assign(a, { trap: "none" })), "/#");
    ok(U.validateField(U.field("UIDigiCall"), digi("strict")) === null, "7 de 8 entradas");
    const fill = U.buildConfig(Object.assign({}, a, { type: "fillin", trap: "strict" }));
    eq(fill.UIDigiCall, "WIDE1-1");
  });

  // ---- Escenarios de referencia ---------------------------------------------------
  test("los escenarios generan exactamente los archivos de referencia", async ({ U, S, fixture, eq }) => {
    for (const s of S) eq(U.generate(U.buildConfig(s.answers)), await fixture(s.id + ".TXT"), s.id);
  });

  if (typeof module !== "undefined" && module.exports) module.exports = T;
  else root.UIDIGI_TESTS = T;
})(typeof window !== "undefined" ? window : this);
