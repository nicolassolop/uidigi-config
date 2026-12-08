// Ejecutar con: node --test tests/
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const U = require("../app.js");
const F = require("../firmware.js");
const G = require("../uidgcfg.js");
const B = require("../binbuild.js");
const S = require("./scenarios.js");
const CASES = require("./cases.js");

const fixture = async (name) => fs.readFileSync(path.join(__dirname, "fixtures", name), "latin1");
const binary = async (rel) => new Uint8Array(fs.readFileSync(path.join(__dirname, "..", rel)));
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const ok = (v, msg) => assert.ok(v, msg);

for (const c of CASES) test(c.name, () => c.fn({ U, S, F, G, B, fixture, binary, eq, ok }));
