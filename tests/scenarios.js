/*
 * Escenarios de referencia del asistente. Cada uno genera tests/fixtures/<id>.TXT
 * (sin fecha, con CRLF). Los .TXT se revisaron a mano contra la documentación de UIDIGI 1.9b3;
 * no se compararon con la salida de UIDGCFG.EXE.
 */
(function (root) {
  "use strict";
  const phg = (p, h, g) => ({ p, h, g, dir: "" });
  const extra = (o) => Object.assign({
    kind: "none", path: "", interval: 600, sameLoc: true, lat: "", lon: "", symbol: "/#",
    name: "", comment: "", phg: { p: "", h: "", g: "", dir: "" }, status: "",
    freq: "", toneType: "T", toneVal: "", narrow: false, offsetSel: "", offset: "", range: "", rangeUnit: "k",
  }, o);
  const station = (o) => Object.assign({
    enabled: true, lat: -31.42, lon: -64.188, symbol: "", comment: "Digi Cordoba", phg: phg("", "", ""),
    path: "WIDE2-1", interval: 1800,
  }, o);

  const SCENARIOS = [
    { id: "fillin-basic", desc: "Fill-in, solo baliza de posición", answers: {
      type: "fillin", call: "LU1ABC-1", trap: true,
      station: station({ comment: "Fill-in Barrio Norte", path: "WIDE1-1" }),
      extras: [extra(), extra()] } },
    { id: "full-trap-repeater-status", desc: "Full con trapping, repetidora y estado", answers: {
      type: "full", call: "LU1ABC-3", trap: true,
      station: station({ comment: "Cerro Uritorco", phg: phg(5, 4, 6) }),
      extras: [
        extra({ kind: "repeater", rpName: "freq", symbol: "/r", freq: 146.94, toneType: "T", toneVal: 88.5, offsetSel: "-600", offset: -600,
          range: 40, rangeUnit: "k", comment: "Club", sameLoc: false, lat: -31.35, lon: -64.5 }),
        extra({ kind: "status", status: "Digi operativo 144.930", path: "WIDE2-1", interval: 3600 }),
      ] } },
    { id: "full-notrap-object", desc: "Full sin trapping, objeto IGate, baliza de posición directa", answers: {
      type: "full", call: "LU2XYZ", trap: false,
      station: station({ comment: "Torre", path: "", interval: 600 }),
      extras: [
        extra({ kind: "object", name: "IGATE-CBA", symbol: "I&", comment: "IGate RX", path: "WIDE2-1", interval: 1800 }),
        extra(),
      ] } },
    // Las repetidoras usan rpName "freq" (forma anterior) para seguir coincidiendo con los archivos de referencia.
    // Archivo real generado con el perfil Full (tests/fixtures/user-full-LU9CNS-1.TXT, 2026-12-02).
    // Ruta WIDE2-2 e intervalo 1800 del objeto de repetidora elegidos por el usuario (el asistente propone directo y 600 s).
    { id: "full-lu9cns-1", desc: "Full con trapping, símbolo /# elegido, repetidora por WIDE2-2", answers: {
      type: "full", call: "LU9CNS-1", trap: true,
      station: station({ lat: -34.571667, lon: -58.465167, symbol: "/#", comment: "", phg: phg(5, 3, 4), path: "WIDE2-2", interval: 1800 }),
      extras: [
        extra({ kind: "repeater", rpName: "freq", symbol: "/r", freq: 146.805, toneType: "T", toneVal: 88.5, offsetSel: "-600", offset: -600,
          range: 30, rangeUnit: "k", comment: "Repetidora VHF", sameLoc: false, lat: -34.560833, lon: -58.453167,
          path: "WIDE2-2", interval: 1800 }),
        extra(),
      ] } },
    { id: "full-strict-trap", desc: "Full con trapping estricto (N8DEU: WIDE7-7 a WIDE3-2)", answers: {
      type: "full", call: "LU4GHI-1", trap: "strict",
      station: station({ comment: "Trapping estricto", phg: phg(4, 3, 3), path: "WIDE2-1", interval: 1800 }),
      extras: [extra({ kind: "status", status: "Zona con mucho trafico", path: "", interval: 600 }), extra()] } },
    { id: "no-beacons", desc: "Fill-in sin balizas", answers: {
      type: "fillin", call: "LU3DEF-2", trap: true,
      station: station({ enabled: false }),
      extras: [extra(), extra()] } },
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = SCENARIOS;
  else root.UIDIGI_SCENARIOS = SCENARIOS;
})(typeof window !== "undefined" ? window : this);
