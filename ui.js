/* Interfaz del generador UIDIGI: asistente paso a paso, mapas, símbolos, PHG, idioma, modo experto y descarga. */
(function () {
  "use strict";
  const U = window.UIDIGI;
  const I = window.I18N;
  const t = I.t;
  U.setTranslator(t);

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const STORAGE = "uidigi-config:v3";
  const LANG_KEY = "uidigi-config:lang";
  const LAST_STEP = 5;

  // ---- Estado -------------------------------------------------------------
  const saved = load();
  let answers = U.defaultAnswers();
  if (saved && saved.answers) {
    const a = saved.answers;
    answers.type = a.type || answers.type;
    answers.call = a.call || "";
    if (a.trap !== undefined) answers.trap = U.trapProfile(a);
    answers.station = Object.assign(answers.station, a.station, { phg: Object.assign(U.emptyPhg(), a.station && a.station.phg) });
    answers.extras = (a.extras || []).slice(0, 2).map((e) => Object.assign(U.defaultExtra(e.kind), e, { phg: Object.assign(U.emptyPhg(), e.phg) }));
    while (answers.extras.length < 2) answers.extras.push(U.defaultExtra("none"));
  }
  let overrides = (saved && saved.overrides) || {};
  let step = (saved && saved.step) || 1;
  // Paso más avanzado al que llegó el usuario: solo los pasos anteriores se marcan con error.
  let maxStep = (saved && saved.maxStep) || step;
  let values = {};

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE)); } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(STORAGE, JSON.stringify({ answers, overrides, step, maxStep })); } catch (e) { /* sin almacenamiento */ }
  }

  // ---- Idioma -------------------------------------------------------------
  let lang = null;
  try { lang = localStorage.getItem(LANG_KEY); } catch (e) { /* nada */ }
  I.setLang(lang || I.detect());
  $("#lang").value = I.getLang();
  $("#lang").addEventListener("change", (ev) => {
    I.setLang(ev.target.value);
    try { localStorage.setItem(LANG_KEY, ev.target.value); } catch (e) { /* nada */ }
    I.apply();
    renderDynamic();
    buildExpert();
    refresh();
  });

  // ---- Utilidades de enlace de datos -------------------------------------
  function bind(el, obj, key, onChange) {
    if (el.type === "checkbox") el.checked = !!obj[key];
    else el.value = obj[key] ?? "";
    el.addEventListener(el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input", () => {
      obj[key] = el.type === "checkbox" ? el.checked : el.dataset.r === "interval" ? Number(el.value) : el.value;
      if (onChange) onChange(el.value);
      refresh();
    });
  }
  const clone = (id) => { const n = $(id).content.cloneNode(true); I.apply(n); return n; };

  // ---- Símbolos (sprites de hessu/aprs-symbols: 16 columnas x 6 filas, desde "!") -----
  function symbolEl(code) {
    const cell = (sheet, ch) => {
      const i = ch.charCodeAt(0) - 33;
      const d = document.createElement("span");
      d.className = "sym-cell";
      d.style.backgroundImage = `url(img/aprs-symbols-24-${sheet}@2x.png)`;
      d.style.backgroundPosition = `${-(i % 16) * 32}px ${-Math.floor(i / 16) * 32}px`;
      return d;
    };
    const tbl = code[0], ch = code[1];
    const wrap = document.createElement("span");
    wrap.className = "sym";
    wrap.append(cell(tbl === "/" ? 0 : 1, ch));
    if (tbl !== "/" && tbl !== "\\") wrap.append(cell(2, tbl)); // overlay
    return wrap;
  }

  function symbolPicker(host, use, getSel, onPick) {
    host.classList.add("sympick");
    host.innerHTML = "";
    for (const s of U.SYMBOLS.filter((x) => x.use.includes(use))) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.code = s.code;
      b.title = t("symd." + s.code);
      const txt = document.createElement("span");
      txt.innerHTML = `<b></b><code></code><small></small>`;
      txt.querySelector("b").textContent = t("sym." + s.code);
      txt.querySelector("code").textContent = s.code;
      txt.querySelector("small").textContent = t("symd." + s.code);
      b.append(symbolEl(s.code), txt);
      b.addEventListener("click", () => { onPick(s.code); refresh(); });
      host.append(b);
    }
    const update = () => $$("button", host).forEach((b) => b.classList.toggle("selected", b.dataset.code === getSel()));
    updaters.push(update);
  }

  // ---- PHG con desplegables ---------------------------------------------
  function phgWidget(host, phg) {
    const node = clone("#phg-tpl");
    const opts = {
      p: U.PHG.p.map((o) => [o.d, `${o.w} W`]),
      h: U.PHG.h.map((o) => [o.d, `${o.m} m (${o.ft} ft)`]),
      g: U.PHG.g.map((o) => [o.d, `${o.d} dB`]),
    };
    // La dirección no se pregunta: casi todos los digis usan antenas omnidireccionales (D = 0).
    for (const k of ["p", "h", "g"]) {
      const sel = $(`[data-phg="${k}"]`, node);
      const none = `<option value="">${t("phg.none")}</option>`;
      sel.innerHTML = none + opts[k].map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
      bind(sel, phg, k);
    }
    const out = $(".phg-out", node);
    updaters.push(() => { const c = U.phgCode(phg); out.textContent = c ? t("phg.out", { code: c }) : t("phg.missing"); });
    host.append(node);
  }

  // ---- Ruta e intervalo ---------------------------------------------------
  function routeWidget(host, obj) {
    const node = clone("#route-tpl");
    $$("[data-r]", node).forEach((el) => bind(el, obj, el.dataset.r));
    const warn = $(".warn", node);
    host.append(node);
    updaters.push(() => { warn.textContent = obj.path === "WIDE2-2" && Number(obj.interval) < 1800 ? t("int.warn") : ""; });
  }

  // ---- Selector de ubicación con mapa (Leaflet + OpenStreetMap) ----------
  let pickers = [];
  function locPicker(host, obj) {
    const frag = clone("#loc-tpl");
    const node = frag.firstElementChild;
    host.append(frag);
    const latI = $(".lat", node), lonI = $(".lon", node), msg = $(".map-msg", node), results = $(".geo-results", node);
    let map = null, marker = null;
    latI.value = obj.lat; lonI.value = obj.lon;
    const showMsg = (s) => { msg.hidden = !s; msg.textContent = s || ""; };

    function valid() {
      const la = Number(obj.lat), lo = Number(obj.lon);
      return obj.lat !== "" && obj.lon !== "" && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? [la, lo] : null;
    }
    function placeMarker(center) {
      const p = valid();
      if (!map || !p) return;
      if (!marker) {
        marker = L.marker(p, { draggable: true }).addTo(map);
        marker.on("dragend", () => { const q = marker.getLatLng(); set(q.lat, q.lng, false); });
      } else marker.setLatLng(p);
      if (center) map.setView(p, Math.max(map.getZoom(), 14));
    }
    function set(la, lo, center) {
      obj.lat = String(Math.round(la * 1e6) / 1e6);
      obj.lon = String(Math.round(lo * 1e6) / 1e6);
      latI.value = obj.lat; lonI.value = obj.lon;
      placeMarker(center);
      refresh();
    }
    for (const [el, k] of [[latI, "lat"], [lonI, "lon"]]) {
      el.addEventListener("input", () => { obj[k] = el.value; placeMarker(false); refresh(); });
    }
    $(".geo-me", node).addEventListener("click", () => {
      if (!navigator.geolocation) return showMsg(t("geo.noapi"));
      showMsg(t("geo.locating"));
      navigator.geolocation.getCurrentPosition(
        (p) => { showMsg(""); set(p.coords.latitude, p.coords.longitude, true); },
        (e) => showMsg(t("geo.err", { msg: e.message })),
        { enableHighAccuracy: true, timeout: 15000 });
    });
    $(".geo-search", node).addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const q = $(".geo-q", node).value.trim();
      if (!q) return;
      results.textContent = t("geo.searching");
      try {
        const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=" + encodeURIComponent(q),
          { headers: { "Accept-Language": I.getLang() } });
        const list = await r.json();
        results.innerHTML = "";
        if (!list.length) { results.textContent = t("geo.none"); return; }
        for (const it of list) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = it.display_name;
          b.addEventListener("click", () => { results.innerHTML = ""; set(Number(it.lat), Number(it.lon), true); });
          results.append(b);
        }
      } catch (e) { results.textContent = t("geo.fail"); }
    });

    const picker = {
      activate() {
        if (!node.isConnected || !node.offsetParent) return;
        if (map) { map.invalidateSize(); return; }
        if (!window.L) { showMsg(t("map.fail")); return; }
        const st = answers.station;
        const p = valid() || (st.lat !== "" && st.lon !== "" ? [Number(st.lat), Number(st.lon)] : null);
        map = L.map($(".map", node)).setView(p || [-30, -62], p ? 13 : 4);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);
        map.on("click", (ev) => set(ev.latlng.lat, ev.latlng.lng, false));
        placeMarker(false);
      },
      destroy() { if (map) map.remove(); map = null; },
    };
    pickers.push(picker);
  }
  const activateMaps = () => setTimeout(() => pickers.forEach((p) => p.activate()), 0);

  // ---- Balizas adicionales -----------------------------------------------
  function renderExtras() {
    const box = $("#extras");
    box.innerHTML = "";
    answers.extras.forEach((e, i) => {
      e.rpName = "call"; // siempre con nombre propio, también en respuestas guardadas o importadas
      const frag = clone("#extra-tpl");
      const node = frag.firstElementChild;
      node.dataset.i = i;
      $("legend", node).textContent = t("x.legend", { n: i + 2 });
      $$("[data-x]", node).forEach((el) => {
        const k = el.dataset.x;
        bind(el, e, k, () => {
          if (k === "kind") {
            const fresh = U.defaultExtra(e.kind);
            for (const key of ["path", "interval", "symbol"]) e[key] = fresh[key];
            renderExtras(); activateMaps();
          }
          if (k === "sameLoc") activateMaps();
          if (k === "offsetSel" && e.offsetSel !== "custom") e.offset = e.offsetSel;
          if (k === "toneType") { e.toneVal = ""; fillToneOptions(node, e); }
        });
      });
      fillToneOptions(node, e);
      if (e.kind !== "none") {
        symbolPicker($(".x-symbols", node), "object", () => e.symbol, (c) => (e.symbol = c));
        phgWidget($(".x-phg", node), e.phg);
        routeWidget($(".route", node), e);
        locPicker($(".x-loc-picker", node), e);
      }
      box.append(node);
    });
  }

  // Desplegable del valor de tono: lista CTCSS (Hz) o códigos DCS según el tipo elegido.
  function fillToneOptions(node, e) {
    const sel = $('[data-x="toneVal"]', node);
    const list = e.toneType === "D" ? U.DCS.map((c) => [c, "D" + c])
      : U.CTCSS.map((hz) => [String(hz), `${hz.toFixed(1)} Hz → ${e.toneType || "T"}${String(Math.floor(hz)).padStart(3, "0")}`]);
    sel.innerHTML = `<option value="">${t("rp.toneval.pick")}</option>` + list.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
    sel.value = e.toneVal;
  }

  function updateExtras(errs) {
    $$("#extras .extra").forEach((node) => {
      const i = Number(node.dataset.i);
      const e = answers.extras[i];
      const k = e.kind;
      $(".x-body", node).hidden = k === "none";
      $(".x-repeater", node).hidden = k !== "repeater";
      $(".x-object", node).hidden = k !== "object";
      $(".x-comment", node).hidden = !(k === "repeater" || k === "object");
      $(".x-status", node).hidden = k !== "status";
      $(".x-loc", node).hidden = !(k === "repeater" || k === "object");
      $(".x-loc-picker", node).hidden = e.sameLoc;
      $(".x-toneval", node).hidden = !(e.toneType === "T" || e.toneType === "C" || e.toneType === "D");
      $(".toneval-help", node).textContent = t(e.toneType === "D" ? "rp.toneval.dcs" : "rp.toneval.hz");
      $(".x-offset-custom", node).hidden = e.offsetSel !== "custom";
      // freqspec: objeto de repetidora DIRECTO cada 10 minutos.
      const reco = k === "repeater" && (String(e.path || "").trim() !== "" || Number(e.interval) !== 600);
      $(".x-reco", node).hidden = !reco;
      $(".x-reco", node).textContent = reco ? t("x.reco.repeater") : "";
      const room = extraRoom(e);
      $(".x-comment-help", node).textContent = t("x.comment.help." + (k === "object" ? "object" : "repeater")) +
        (room !== null && room >= 0 ? " " + t("x.room", { n: room }) : "");
      $(".beacon-out", node).textContent = values[`Beacon${i + 2}Text`] || t("beacon.nopos");
      $(".err", node).textContent = errs["x" + i] || "";
    });
  }

  // ---- Validación del asistente ------------------------------------------
  const STEP_KEYS = { 1: [], 2: ["call", "comment"], 3: ["pos"], 4: ["st", "x0", "x1"], 5: [] };
  const DUMMY = { lat: 0, lon: 0 };

  function stationRoom() {
    const a = Object.assign({}, answers, { station: Object.assign({}, answers.station, DUMMY) });
    return 70 - U.stationText(a).length;
  }
  function extraRoom(e) {
    if (e.kind !== "repeater" && e.kind !== "object") return null;
    const a = Object.assign({}, answers, { station: Object.assign({}, answers.station, DUMMY) });
    return 70 - U.extraText(a, Object.assign({}, e, DUMMY, { sameLoc: false })).length;
  }

  function extraError(e, i) {
    if (e.kind === "none") return "";
    const ascii = /^[\x20-\x7E]*$/;
    if (e.kind === "status") {
      if (!e.status.trim()) return t("status.missing");
      if (!ascii.test(e.status)) return t("comment.ascii");
    }
    if (e.kind === "repeater") {
      const f = Number(e.freq);
      if (!(f >= 100 && f < 1000)) return t("rp.freq.bad");
      const n = U.repeaterOwnName(e);
      if (!n) return t("rp.name.missing");
      if (!U.RP_NAME_RE.test(n)) return t("rp.name.bad");
      if (n === String(answers.call).trim().toUpperCase()) return t("rp.name.same");
      if ((e.toneType === "T" || e.toneType === "C" || e.toneType === "D") && !e.toneVal) return t("rp.toneval.bad");
      if (e.offsetSel === "custom") {
        const o = Number(e.offset);
        if (e.offset === "" || !Number.isInteger(o) || Math.abs(o) > 9990 || o % 10) return t("rp.offset.bad");
      }
      if (e.range !== "" && !(Number.isInteger(Number(e.range)) && e.range >= 1 && e.range <= 99)) return t("rp.range.bad");
    }
    if (e.kind === "object") {
      if (!e.name.trim()) return t("x.missingName");
      if (!ascii.test(e.name)) return t("comment.ascii");
    }
    if (e.kind === "repeater" || e.kind === "object") {
      if (!ascii.test(e.comment)) return t("comment.ascii");
      const loc = e.sameLoc ? answers.station : e;
      if (loc.lat === "" || loc.lon === "") return t("pos.missing");
      try { U.aprsLatLon(loc.lat, loc.lon); } catch (err) { return err.message; }
      const room = extraRoom(e);
      if (room < 0) return t("comment.long", { n: -room });
    }
    return U.validateField(U.field(`Beacon${i + 2}Text`), values[`Beacon${i + 2}Text`]) || "";
  }

  function wizardErrors() {
    const e = {};
    const s = answers.station;
    const c = U.validateField(U.field("DigipeaterCallsign"), answers.call);
    if (c) e.call = c;
    if (!/^[\x20-\x7E]*$/.test(s.comment)) e.comment = t("comment.ascii");
    else if (stationRoom() < 0) e.comment = t("comment.long", { n: -stationRoom() });
    const needsPos = s.enabled || answers.extras.some((x) => (x.kind === "repeater" || x.kind === "object") && x.sameLoc);
    if (needsPos && (s.lat === "" || s.lon === "")) e.pos = t("pos.missing");
    else if (s.lat !== "" || s.lon !== "") {
      try { U.aprsLatLon(s.lat === "" ? NaN : s.lat, s.lon === "" ? NaN : s.lon); } catch (err) { e.pos = err.message; }
    }
    if (s.enabled && !e.comment && !e.pos) {
      const m = U.validateField(U.field("Beacon1Text"), values.Beacon1Text);
      if (m) e.st = m;
    }
    answers.extras.forEach((x, i) => { const m = extraError(x, i); if (m) e["x" + i] = m; });
    return e;
  }

  // ---- Ayuda contextual: el texto cambia según la opción elegida ---------
  function updateCtx() {
    $$("select[data-ctx]").forEach((sel) => {
      const out = sel.parentElement.querySelector(".ctx");
      if (out) out.textContent = t(sel.dataset.ctx + sel.value);
    });
  }

  // ---- Partes dinámicas (se reconstruyen al cambiar el idioma) -----------
  let updaters = [];
  function renderDynamic() {
    pickers.forEach((p) => p.destroy());
    pickers = [];
    updaters = [];
    const s = answers.station;
    symbolPicker($("#station-symbols"), "station", () => U.stationSymbol(answers), (c) => (s.symbol = c));
    $("#station-phg").innerHTML = "";
    phgWidget($("#station-phg"), s.phg);
    $("#station-loc").innerHTML = "";
    locPicker($("#station-loc"), s);
    $("#station-beacon .route").innerHTML = "";
    routeWidget($("#station-beacon .route"), s);
    renderExtras();
    activateMaps();
  }

  // ---- Paso 5: modo experto ----------------------------------------------
  function buildExpert() {
    const form = $("#form");
    form.innerHTML = "";
    for (const g of U.GROUPS) {
      const fs = document.createElement("fieldset");
      const lg = document.createElement("legend");
      lg.textContent = t("group." + g.id);
      fs.append(lg);
      for (const f of g.fields) {
        const row = document.createElement("div");
        row.className = "field";
        row.dataset.key = f.key;
        const lab = document.createElement("label");
        lab.htmlFor = "f-" + f.key;
        lab.innerHTML = `<code>${f.key}</code>`;
        let el;
        if (f.type === "bool" || f.type === "select") {
          el = document.createElement("select");
          const opts = f.type === "bool" ? [0, 1] : f.options;
          el.innerHTML = opts.map((o) => `<option value="${o}">${o}</option>`).join("");
        } else {
          el = document.createElement("input");
          el.type = f.type === "int" ? "number" : f.secret ? "password" : "text";
          el.spellcheck = false;
        }
        el.id = "f-" + f.key;
        el.title = I.fieldHelp(f.key);
        el.addEventListener("input", () => { overrides[f.key] = el.value; refresh(); });
        const h = document.createElement("small");
        h.textContent = I.fieldHelp(f.key);
        const err = document.createElement("span");
        err.className = "err";
        row.append(lab, el, h, err);
        fs.append(row);
      }
      form.append(fs);
    }
  }

  function updateExpert(errors) {
    for (const f of U.FIELDS) {
      const row = $(`#form [data-key="${f.key}"]`);
      const el = $("#f-" + f.key);
      if (document.activeElement !== el) el.value = values[f.key] ?? "";
      row.hidden = !!(f.since && f.since !== values._version);
      row.classList.toggle("overridden", f.key in overrides);
      row.classList.toggle("invalid", !!errors[f.key]);
      $(".err", row).textContent = errors[f.key] || "";
    }
  }

  $("#clear-overrides").addEventListener("click", () => { overrides = {}; $("#import-msg").hidden = true; refresh(); });
  $("#import").addEventListener("change", async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    const { values: v, unknown, missing } = U.parse(await file.text());
    overrides = {};
    for (const f of U.FIELDS) overrides[f.key] = v[f.key];
    overrides._version = v._version;
    const msg = $("#import-msg");
    msg.hidden = false;
    msg.textContent = t("import.ok", { name: file.name }) + (unknown.length ? t("import.unknown", { list: unknown.join(", ") }) : "")
      + (missing.length ? t("import.missing", { list: missing.join(", ") }) : "");
    ev.target.value = "";
    refresh();
  });

  // ---- Resumen ------------------------------------------------------------
  function fmtInterval(s) { return s >= 3500 ? t("int.3600") : `${Math.round(s / 60)} min`; }
  function summary() {
    const items = [];
    items.push([t("sum.type"), t("type." + answers.type)]);
    items.push([t("sum.call"), values.DigipeaterCallsign || "—"]);
    // Los alias de relleno (NOFLD/NOTRC) y los atrapados no son "lo que repite" el digi.
    const digi = String(values.UIDigiCall || "").split(",").filter(Boolean);
    const trapped = digi.filter((c) => U.TRAP_CALLS.includes(c));
    const rep = digi.filter((c) => !trapped.includes(c));
    if (values.UITraceCall && values.UITraceCall !== U.NO_TRACE) rep.push(t("sum.trace", { a: values.UITraceCall }));
    if (values.UIFloodCall && values.UIFloodCall !== U.NO_FLOOD) rep.push(t("sum.flood", { a: values.UIFloodCall }));
    items.push([t("sum.repeats"), rep.join(", ") || "—"]);
    if (trapped.length) items.push([t("sum.trap"), trapped.join(", ")]);
    const s = answers.station;
    items.push([t("sum.pos"), s.lat !== "" ? `${s.lat}, ${s.lon}` : "—"]);
    const kinds = ["station", ...answers.extras.map((e) => e.kind)];
    for (let i = 1; i <= 3; i++) {
      const iv = Number(values[`Beacon${i}Interval`]);
      items.push([t("sum.beacon", { n: i }), !iv ? t("sum.off") : t("sum.beaconval", {
        what: t("sum.what." + (kinds[i - 1] === "none" ? "station" : kinds[i - 1])),
        t: fmtInterval(iv), p: values[`Beacon${i}Path`] || t("sum.direct") })]);
    }
    const nOv = Object.keys(overrides).filter((k) => k !== "_version").length;
    if (nOv) items.push([t("sum.expert"), t("sum.expertval", { n: nOv })]);
    const ul = $("#summary");
    ul.innerHTML = "";
    for (const [k, v] of items) {
      const li = document.createElement("li");
      const b = document.createElement("b");
      b.textContent = k + ": ";
      li.append(b, document.createTextNode(v));
      ul.append(li);
    }
  }

  // ---- Navegación ---------------------------------------------------------
  function go(n) {
    step = Math.max(1, Math.min(LAST_STEP, n));
    maxStep = Math.max(maxStep, step);
    $$(".step").forEach((s) => { s.hidden = Number(s.dataset.step) !== step; s.classList.remove("show-errors"); });
    $("#prev").disabled = step === 1;
    $("#next").hidden = step === LAST_STEP;
    activateMaps();
    refresh();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $("#prev").addEventListener("click", () => go(step - 1));
  $("#next").addEventListener("click", () => {
    const errs = wizardErrors();
    if (STEP_KEYS[step].some((k) => errs[k])) { $(".step:not([hidden])").classList.add("show-errors"); refresh(); return; }
    go(step + 1);
  });
  $$("#steps button").forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.go))));

  // ---- Paso 1 y 2: campos fijos -----------------------------------------
  $$('input[name="type"]').forEach((r) => {
    r.checked = r.value === answers.type;
    r.addEventListener("change", () => { answers.type = r.value; refresh(); });
  });
  bind($("#a-trap"), answers, "trap");
  bind($("#a-call"), answers, "call");
  bind($("#a-comment"), answers.station, "comment");
  bind($("#st-enabled"), answers.station, "enabled");

  // ---- Descarga -----------------------------------------------------------
  function text() { return U.generate(values, { date: new Date().toISOString().slice(0, 10) }); }
  $("#download").addEventListener("click", () => {
    const name = ($("#filename").value.trim() || "UIDIGI.TXT").replace(/[\\/:*?"<>|]/g, "_");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" }));
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#copy").addEventListener("click", async (ev) => {
    const btn = ev.currentTarget;
    try { await navigator.clipboard.writeText(text()); btn.textContent = t("copied"); }
    catch (e) { btn.textContent = t("copyfail"); }
    setTimeout(() => (btn.textContent = t("copy")), 1500);
  });

  // ---- Imagen de partida verificada (firmware/UIDIGI.BIN) ----------------
  const FW = window.UIDIGI_FW;
  const SIM = window.UIDGCFG32_SIM;
  const BB = window.UIDIGI_BIN;

  // ---- Descarga del .BIN (binbuild.js) ------------------------------------
  // La imagen de partida se baja del mismo sitio una sola vez; todo lo demás corre en el navegador.
  let binBase = null, binBasePromise = null, binBuilt = null, binSeq = 0;
  const binName = () => ((values.DigipeaterCallsign || "UIDIGI").trim().toUpperCase() || "UIDIGI")
    .replace(/[^A-Z0-9-]/g, "_") + ".BIN";
  function binStatus(cls, html) { const p = $("#bin-status"); p.className = "msg " + cls; p.innerHTML = html; }
  async function refreshBin() {
    const seq = ++binSeq;
    binBuilt = null;
    $("#download-bin").disabled = true;
    $("#bin-info").hidden = true;
    if (Object.keys(wizardErrors()).length || Object.keys(U.validate(values)).length) { binStatus("bad", esc(t("bin.cfgerr"))); return; }
    if (!binBase) {
      binStatus("", esc(t("bin.loading")));
      binBasePromise = binBasePromise || BB.loadBase(FW, (u) => fetch(u, { cache: "no-cache" }));
      binBase = await binBasePromise;
      if (binBase.error) { const e = binBase.error; binBase = null; binBasePromise = null; if (seq === binSeq) binStatus("bad", esc(t("bin.err." + e))); return; }
    }
    const r = await BB.build({ U, F: FW, G: SIM }, binBase, values);
    if (seq !== binSeq) return; // la configuración cambió mientras se armaba
    if (!r.ok) { binStatus("bad", esc(t("bin.fail", { why: r.errors.join("; ") }))); return; }
    binBuilt = r;
    binStatus("ok", esc(t("bin.ready", { name: binName() })));
    const li = (k, v) => `<li>${esc(t(k))}: <code>${esc(v)}</code></li>`;
    $("#bin-info").innerHTML = li("bin.i.base", t("bin.base")) + li("bin.i.size", t("bin.sizev", { n: r.size }))
      + li("bin.i.sum", r.sum) + li("bin.i.sha", r.sha256)
      + (r.result.console.length > 1 ? li("bin.i.msg", r.result.console.slice(1).join(" / ")) : "");
    $("#bin-info").hidden = false;
    $("#download-bin").disabled = false;
  }
  $("#download-bin").addEventListener("click", () => {
    // Solo se entrega la imagen armada con la configuración actual.
    if (!binBuilt || binBuilt.txt !== U.generate(values)) { refreshBin(); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([binBuilt.image], { type: "application/octet-stream" }));
    a.download = binName();
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // ---- Verificación de una imagen propia (solo lectura, sin descarga) -------
  let fw = null; // { name, bytes, hash }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  $("#fw-file").addEventListener("change", async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    fw = { name: file.name, bytes, hash: await FW.sha256(bytes) };
    renderFw();
  });
  function renderFw() {
    const out = $("#fw-out");
    if (!fw) { out.innerHTML = ""; return; }
    const c = FW.check(fw.bytes);
    const known = fw.hash && FW.KNOWN[fw.hash];
    const yes = (ok) => (ok ? "✓ " : "✗ ");
    let h = `<ul class="fwchecks">
      <li class="${c.sizeOk ? "ok" : "bad"}">${yes(c.sizeOk)}${esc(t("fw.size", { n: c.size, want: FW.SIZE }))}</li>
      <li class="${c.sigOk ? "ok" : "bad"}">${yes(c.sigOk)}${esc(t("fw.sig", { sig: FW.SIGNATURE, off: FW.toHex(FW.SIG_OFFSET) }))}</li>
      <li>SHA-256: <code>${esc(fw.hash || "—")}</code><br>${esc(known ? t("fw.known", { name: known }) : t("fw.unknown"))}</li>
    </ul>`;
    if (!c.ok) { out.innerHTML = h + `<p class="msg bad">${esc(t("fw.reject"))}</p>`; return; }
    if (Object.keys(U.validate(values)).length) { out.innerHTML = h + `<p class="msg bad">${esc(t("fw.cfgerr"))}</p>`; return; }
    // Lo que haría UIDGCFG32 con el UIDIGI.TXT que se descarga (uidgcfg.js).
    const r = SIM.simulate(fw.bytes, U.generate(values));
    const show = (v) => (v === "" ? `<em>${esc(t("fw.empty"))}</em>` : `<code>${esc(v)}</code>`);
    const con = `<pre class="fwconsole">${esc(r.console.join("\n"))}</pre>`;
    if (!r.written) { out.innerHTML = h + `<p class="msg bad">${esc(t("fw.nowrite"))}</p>` + con; return; }
    const changed = r.fields.filter((f) => f.changed);
    const rows = r.fields.filter((f) => f.changed || f.outcome !== "set");
    h += `<p class="msg ok">${esc(t("fw.summary", { n: changed.reduce((n, f) => n + f.changed, 0), f: changed.length,
      from: FW.toHex(FW.CFG_START), to: FW.toHex(FW.CFG_END - 1) }))}</p>`;
    if (r.uncertain.length) h += `<p class="msg bad">${esc(t("fw.uncertain"))} ${esc(r.uncertain.join("; "))}</p>`;
    if (r.notes.length) h += `<p class="msg warnbox">${esc(r.notes.join("; "))}</p>`;
    h += `<div class="fwtable-wrap"><table class="fwtable"><thead><tr><th>${esc(t("fw.th.key"))}</th><th>${esc(t("fw.th.off"))}</th>`
      + `<th>${esc(t("fw.th.before"))}</th><th>${esc(t("fw.th.after"))}</th><th>${esc(t("fw.th.how"))}</th></tr></thead><tbody>`;
    for (const f of rows) {
      const kept = f.outcome !== "set" && !f.changed;
      h += `<tr class="${kept ? "kept" : ""}"><td>${esc(f.key)}</td><td><code>${FW.toHex(f.offset)}</code> (${f.length})</td>`
        + `<td>${show(f.before)}</td><td>${show(f.after)}</td><td>${esc(t("fw.o." + f.outcome))}${f.changed ? ` · ${esc(t("fw.bytes", { n: f.changed }))}` : ""}</td></tr>`;
    }
    h += "</tbody></table></div>";
    h += `<details><summary>${esc(t("fw.console"))}</summary>${con}</details>`;
    h += `<p class="msg warnbox">${t("fw.nodl")}</p>`;
    out.innerHTML = h;
  }

  // ---- Refresco general ---------------------------------------------------
  function refresh() {
    values = Object.assign(U.buildConfig(answers), overrides);
    const cfgErrors = U.validate(values);
    const wErr = wizardErrors();

    // Los errores de campos vacíos se muestran recién al intentar avanzar.
    const touched = { call: answers.call !== "", comment: answers.station.comment !== "",
      pos: answers.station.lat !== "" || answers.station.lon !== "", st: true };
    $$("[data-err]").forEach((el) => {
      const k = el.dataset.err;
      const show = touched[k] || el.closest(".step").classList.contains("show-errors");
      el.textContent = show ? wErr[k] || "" : "";
    });
    const room = stationRoom();
    $("#comment-room").textContent = room >= 0 ? t("comment.room", { n: room }) : "";
    $("#station-beacon .st-body").hidden = !answers.station.enabled;
    $("#station-beacon .beacon-out").textContent = values.Beacon1Text || t("beacon.nopos");
    updateExtras(wErr);
    updaters.forEach((f) => f());
    updateCtx();

    $$("#steps button").forEach((b) => {
      const n = Number(b.dataset.go);
      b.classList.toggle("current", n === step);
      const visited = n < maxStep || $(`.step[data-step="${n}"]`).classList.contains("show-errors");
      b.classList.toggle("has-error", visited && STEP_KEYS[n].some((k) => wErr[k]));
    });

    const nCfg = Object.keys(cfgErrors).length, nW = Object.keys(wErr).length;
    const st = $("#status");
    st.textContent = nW ? t("status.wizard") : nCfg ? t("status.cfg", { n: nCfg }) : t("status.ok");
    st.className = "msg " + (nW || nCfg ? "bad" : "ok");
    const blank = U.blankPathSlots(values);
    $("#binwarn").hidden = !blank.length;
    $("#binwarn").innerHTML = blank.length ? t("binwarn", { list: blank.join(" " + t("and") + " ") }) : "";
    $("#trap-wrap").hidden = answers.type !== "full";
    $("#download").disabled = !!(nW || nCfg);
    if (nCfg && step === LAST_STEP) $("#expert").open = true;

    summary();
    updateExpert(cfgErrors);
    $("#preview").textContent = U.generate(values, { eol: "\n" });
    renderFw();
    if (step === LAST_STEP) refreshBin();
    save();
  }

  I.apply();
  renderDynamic();
  buildExpert();
  go(step);
})();
