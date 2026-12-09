# uidigi-config

**[Español](#español) · [English](#english)**

**https://nicolassolop.github.io/uidigi-config/**

---

## Español

Asistente web para crear el archivo de configuración de **UIDIGI**, el firmware de digipeater APRS para TNC-2. Usa el esquema moderno **WIDEn-N** (New-N Paradigm).

Respondés unas preguntas y descargás el `.txt` listo para procesar con el configurador de UIDIGI y grabar la EPROM. Todo corre en el navegador: no hay servidor y no se envía ningún dato de la configuración. La página está en español e inglés.

### ¿Qué es UIDIGI?

UIDIGI es un firmware gratuito (con copyright) de Marco Savegnago, IW3FQG. Se graba en la EPROM de un TNC-2 y lo convierte en un digipeater APRS autónomo, sin computadora conectada. La última versión publicada es la **1.9 beta 3** (2004). Según su manual, se puede copiar libremente solo para uso de radioaficionados y sin fines de lucro. Este repositorio guarda en [`firmware/`](firmware/), sin modificar, el `UIDIGI.BIN` original (desde 1.4.0) y el paquete completo `UIDG19B3.ZIP` (firmware, configurador de DOS, manuales en inglés e italiano, FAQ y CHANGES), para que no se pierda si desaparecen los sitios originales. Sus condiciones y los SHA-256 de cada archivo están en [`firmware/LICENSE-UIDIGI.txt`](firmware/LICENSE-UIDIGI.txt). La licencia MIT no cubre esa carpeta.

### Hardware

Requisitos del manual: TNC-2 o clon 100 % compatible (Z80) con **32 KB de RAM** y reloj de **2,4576, 4,9152 o 9,8304 MHz**.

| Equipo | Estado | Fuente |
|---|---|---|
| TAPR TNC-2 | Probado por el autor | FAQ de UIDIGI 1.9b3, 3.1 |
| Clon 100 % compatible TNC-2 | Probado por el autor | FAQ 3.1 |
| Symek TNC2H | Probado por el autor | FAQ 3.1 |
| MFJ-1270B | Reportado por usuarios | FAQ 3.1 |
| MFJ-1270C | Reportado; necesita modificación (no detallada) | FAQ 3.1 |
| PacComm Tiny-2 | Reportado por usuarios | FAQ 3.1 |
| PacComm MicroPower-2 | Resultado mixto: una unidad funcionó y otra no | FAQ 3.1 y 3.6 |
| MFJ-1270, MFJ-1274 | Nombrados en la web de IW3FQG, sin detalle | uidigi-e.htm |
| MFJ-1274 | Probado en el aire (2026-12-08): digipeo y balizas OK con 1.9b3 | [docs/PRUEBA-EN-EL-AIRE.md](docs/PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08) |
| MFJ-1274C, MFJ-1278, TNC-200 y otros clones | Sin confirmar | — |

- **EPROM:** el TNC-2 direcciona 32 KB, una **27C256**. También sirve una 27C512 grabando la imagen en la mitad alta (8000h–FFFFh) (FAQ 3.2). La imagen mide 32 039 bytes; el programador completa el resto.
- **Consola serie:** la pata 22 del SIO tiene que ir a masa (FAQ 3.5–3.7).

### Cómo funciona el asistente

1. **Tipo de digipeater**
   - **Fill-in:** repite solo `WIDE1-1`.
   - **Full:** repite `WIDE1-1` y `WIDEn-N` insertando su indicativo en la ruta. Puede cortar las rutas largas (las repite una vez y las termina), como recomienda N8DEU. Tres perfiles: **estándar** `WIDE7-7` a `WIDE4-4`; **estricto** (N8DEU), que suma `WIDE3-3` y `WIDE3-2`; y **sin corte**. Con `WIDE1-1` son 6 u 8 indicativos, dentro del máximo de 8 de UIDigiCall; UIDGCFG32 ignora sin aviso los que sobran.
2. **Estación:** indicativo, símbolo del mapa (galería con dibujos), comentario y PHG opcional. Por defecto el símbolo es `1#` para fill-in, `L#` para full con corte de rutas y `/#` para full sin corte.
3. **Ubicación:** en un mapa de OpenStreetMap, buscando una dirección o con la ubicación del dispositivo.
4. **Balizas:** hasta 3, todas opcionales.
   - **Baliza 1:** la posición del digi.
   - **Balizas 2 y 3:** una repetidora de voz (objeto de frecuencia APRS), otro objeto o un mensaje de estado.
5. **Descargar:** resumen, vista previa, descarga del `.txt` y guía de grabación.

Cada opción tiene ayuda contextual. El **modo experto** muestra todos los parámetros, con el valor original del firmware cuando el recomendado es distinto, y permite importar un archivo existente (incluido el `UIDIGI.TXT` original).

### Valores que usa el asistente

| Parámetro | Asistente | Original 1.9b3 | Motivo |
|---|---|---|---|
| UIDigiCall | `WIDE1-1` (+ `WIDE7-7…WIDE4-4`, y `WIDE3-3,WIDE3-2` en el perfil estricto) | `RELAY,WIDE,TRACE` | New-N; corte de rutas largas según N8DEU |
| UITraceCall / UITRACEOptions | full: `WIDE` / 2 | `TRACE` / 0 | Inserta el indicativo y marca `WIDEn*` (N8DEU) |
| UIFloodCall | `NOFLD` | `WIDE` | Ver "Campos vacíos" |
| UITraceCall en fill-in | `NOTRC` | `TRACE` | Ver "Campos vacíos" |
| PPersistance / SlotTime | 255 / 1 | 64 / 10 | Equivale a DWAIT=0 (N8DEU, APRS SIG 2003) |
| DuplicateSuppression | 30 | 28 | N8DEU |
| UIOnly / UIMessage | 1 / 1 | 1 / 1 | Solo tramas UI |
| BeaconXOffset | 0 | 0 | N8DEU observó que el firmware suma el offset al intervalo en cada ciclo. Las balizas se separan restando 10 s al intervalo. |

### Campos vacíos: usá UIGOLD.BIN

Qué hace `UIDGCFG32.EXE` con una clave vacía depende del tipo (análisis de su código, [docs/UIDGCFG32.md](docs/UIDGCFG32.md)):

| Tipo | Efecto de la clave vacía |
|---|---|
| Número | 0 |
| Ruta | Se vacía |
| Texto | Se vacía |
| Alias del digi | Copia el indicativo |
| UIFloodCall o UITraceCall | Conserva el del `.BIN` |

Una clave **ausente** siempre conserva el valor del `.BIN`. Por eso:

- **Claves que no se escriben vacías.** El asistente omite el alias, la contraseña, los números y los indicativos vacíos, y deja un comentario: así se conserva el valor del `.BIN`.
- **UIFloodCall y UITraceCall.** Escribe `NOFLD`/`NOTRC`, alias que no coinciden con ninguna ruta, porque no hay forma de vaciarlos. El `UIDIGI.BIN` original trae `WIDE` y `TRACE`; si no, un fill-in repetiría `WIDE2-2`.
- **Ranuras de baliza sin usar.** Llevan intervalo 0 y un estado corto.
- **Balizas con ruta vacía (directas).** Conviene partir de [UIGOLD.BIN](https://www.qsl.net/n8deu/uigold.bin) de N8DEU. El `UIDIGI.BIN` original trae `WIDE,WIDE` y `TRACE7-7` en las rutas 2 y 3, y al vaciarlas UIDGCFG32 deja los bytes de SSID de cada entrada. N8DEU observó que así no quedan en blanco. UIGOLD.BIN es el mismo firmware con esas rutas en cero (difiere del original en 20 bytes).

### Cómo grabar la EPROM

**Lo más simple (1.4.0):** en el paso 5, **Descargar .BIN** te da la imagen lista para grabar. La página parte del `UIDIGI.BIN` original de `firmware/` y le pone en cero las rutas de fábrica de las balizas 2 y 3. El resultado tiene que dar el SHA-256 de UIGOLD.BIN. Después escribe tu configuración igual que UIDGCFG32 y relee cada parámetro. Todo corre en el navegador. Después de grabar, compará el checksum del programador con el que muestra la página. Grabala como en los pasos 4 a 6.

**Con UIDGCFG32 (alternativa):**

1. Descargá UIDIGI 1.9 beta 3 (`UIDG19B3.ZIP`) desde la [página de IW3FQG](https://www.ir3ip.net/iw3fqg/uidigi-e.htm), y [UIGOLD.BIN](https://www.qsl.net/n8deu/uigold.bin) de N8DEU para usarlo en lugar de `UIDIGI.BIN`.
2. Generá el `.txt` con esta página.
3. Renombrá el `.BIN` y el `.TXT` con tu indicativo y ejecutá, en una ventana `cmd` de Windows, el configurador de Windows `UIDGCFG32.EXE` (2005, paquete UITOOLS32; también viene en [UIdigi-Eprom-Tools](http://wa8lmf.net/miscinfo/UIdigi-Eprom-Tools.exe) de WA8LMF; N8DEU lo llama "UIDFCFG32"):
   ```
   UIDGCFG32 LU1ABC.BIN LU1ABC.TXT
   ```
   **No uses el `UIDGCFG.EXE` de DOS que trae UIDG19B3.ZIP.** Se probó con la matriz: escribe el valor de UIFLOODOptions también en UITRACEOptions, así que con el archivo de esta página quedaría 6 en vez de 2. N8DEU y [N5IN](http://dxspots.com/FIX14439_UIDIGI-ROM.html) ya lo habían reportado (N5IN da las mismas direcciones, 0x344 y 0x346), y UIGOLD.BIN no lo corrige. UIDGCFG32 da exactamente lo que muestra la vista previa del paso 5.
4. Grabá el `.BIN` en una 27C256 (o en la mitad alta de una 27C512) con un programador como TL866/T48 o Willem.
5. Instalá el chip con el TNC apagado, respetando la orientación.
6. Al encenderlo, el digi transmite una baliza, y cada 60 minutos un ID `UIDIGI`. Verificalo en [aprs.fi](https://aprs.fi).

### Formatos APRS generados

| Baliza | Ejemplo |
|---|---|
| Posición del digi | `!3125.20SL06411.28W#PHG5460 Cerro Uritorco` |
| Repetidora | `;LU1ABC-R *111111z3121.00S/06430.00Wr146.940MHz T088 -060 R40k Club` |
| Otro objeto | `;IGATE-CBA*111111z3125.20SI06411.28W&IGate RX` |
| Estado | `>Digi operativo 144.930` |

El objeto de repetidora tiene que llevar un nombre propio con forma de indicativo-SSID, por ejemplo `LU1ABC-R` o `LU1ABC-10` (SSID de 1 a 15, o una o dos letras), distinto del indicativo del digi. La frecuencia va al principio del comentario como `146.940MHz`, como permite [freqspec](http://www.aprs.org/info/freqspec.txt). El objeto lo envía el indicativo del digi. El archivo sale en ASCII con fin de línea CRLF.

### Verificar tu UIDIGI.BIN (vista previa)

En el paso 5 podés elegir tu `UIDIGI.BIN` o `UIGOLD.BIN`. Se lee solo en el navegador y se comprueba tamaño (32 039 bytes), firma `UIDIGI19` en 0x03B y SHA-256 (reconoce UIDIGI.BIN 1.9b3 y UIGOLD.BIN). Después simula lo que haría `UIDGCFG32.EXE` con el `.TXT` que descargás: muestra los bytes que cambian campo por campo, los mensajes del programa y garantiza que nada fuera de 0x03B–0x4C4 se toca.

La simulación ([`uidgcfg.js`](uidgcfg.js)) reproduce el código de UIDGCFG32 según su desensamblado ([docs/UIDGCFG32.md](docs/UIDGCFG32.md)) y es determinista. **El 2026-12-03 se comparó byte a byte con el `UIDGCFG32.EXE` real en Windows: los 18 casos de la matriz dieron idénticos** (imagen, mensajes y código de salida; informe en [docs/verificacion/UIDGCFG32-2026-12-03.json](docs/verificacion/UIDGCFG32-2026-12-03.json)). La matriz incluye el perfil Full que genera la app (M16). Para repetir la comparación: [docs/MATRIZ.md](docs/MATRIZ.md) y [`tools/verify.html`](tools/verify.html). **El 2026-12-08 se probó en el aire con un TNC-2 (MFJ-1274):** los restos de una ruta vaciada no se transmiten y los textos sin CR salen bien (preguntas B y C de [docs/UIDGCFG32.md](docs/UIDGCFG32.md); detalle en [docs/PRUEBA-EN-EL-AIRE.md](docs/PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08)). Con eso, **desde la 1.4.0 la página permite descargar el BIN** (ver [Cómo grabar la EPROM](#cómo-grabar-la-eprom)). El BIN que arma reproduce los checksums de las dos EPROM probadas en el aire: `003A69D5` sobre UIGOLD y `003A6A43` sobre UIDIGI.BIN (test). Las fuentes y sus contradicciones, por versión, están en [docs/FUENTES.md](docs/FUENTES.md).

### Verificación del perfil Full

Cada valor del perfil Full está contrastado con la documentación original, N8DEU, N5IN y aprs.org en [`docs/VERIFICACION-FULL-DIGI.md`](docs/VERIFICACION-FULL-DIGI.md), con el estado de cada punto. El perfil se probó en el aire el 2026-12-08.

### Tests

- En el navegador: abrí `tests/index.html` (por ejemplo https://nicolassolop.github.io/uidigi-config/tests/).
- Con Node 18 o posterior: `node --test tests/`.

Cubren:

- rangos e importación del `UIDIGI.TXT` original;
- lectura del BIN y simulación de UIDGCFG32 (`tests/fixtures/*-cfg.hex`: solo la zona de configuración de UIDIGI.BIN y UIGOLD.BIN, sin código del firmware);
- los 18 casos de la matriz, con predicciones escritas a mano;
- perfiles de trapping, ida y vuelta sin pérdida y formatos APRS;
- seis escenarios de referencia (`tests/fixtures/*.TXT`).

La matriz se ejecutó con `UIDGCFG32.EXE` real: 18 de 18 idénticos. Con el `UIDGCFG.EXE` de DOS, 14 de 18: en los otros 4 graba UIFLOODOptions en UITRACEOptions ([docs/MATRIZ.md](docs/MATRIZ.md)).

### Advertencia

Los valores siguen la documentación citada en Referencias. Lo que no está verificado (por ejemplo, que intervalo 0 desactive una baliza o la unidad de SlotTime) se indica en la ayuda. Antes de grabar la EPROM, revisá los valores con la documentación de tu equipo.

---

## English

A web wizard to build the configuration file for **UIDIGI**, the APRS digipeater firmware for TNC-2. It uses the modern **WIDEn-N** scheme (New-N Paradigm).

Answer a few questions and download a `.txt` ready to be processed with the UIDIGI configuration tool and burned to EPROM. Everything runs in the browser: there is no server and no configuration data is sent anywhere. The page is available in Spanish and English.

### What is UIDIGI?

UIDIGI is free (copyrighted) firmware by Marco Savegnago, IW3FQG. It is burned into the EPROM of a TNC-2 and turns it into a stand-alone APRS digipeater, with no computer attached. The latest published version is **1.9 beta 3** (2004). According to its manual, it may be copied freely for amateur radio use only, with no profit involved. This repository keeps in [`firmware/`](firmware/), unmodified, the original `UIDIGI.BIN` (since 1.4.0) and the complete `UIDG19B3.ZIP` package (firmware, DOS configurator, English and Italian manuals, FAQ and CHANGES), so it is not lost if the original sites go away. Its terms and the SHA-256 of every file are in [`firmware/LICENSE-UIDIGI.txt`](firmware/LICENSE-UIDIGI.txt). The MIT license does not cover that folder.

### Hardware

Manual requirements: a TNC-2 or 100% compatible clone (Z80) with **32 KB of RAM** and a **2.4576, 4.9152 or 9.8304 MHz** clock.

| Unit | Status | Source |
|---|---|---|
| TAPR TNC-2 | Tested by the author | UIDIGI 1.9b3 FAQ, 3.1 |
| 100% compatible TNC-2 clone | Tested by the author | FAQ 3.1 |
| Symek TNC2H | Tested by the author | FAQ 3.1 |
| MFJ-1270B | Reported by users | FAQ 3.1 |
| MFJ-1270C | Reported; needs a modification (not described) | FAQ 3.1 |
| PacComm Tiny-2 | Reported by users | FAQ 3.1 |
| PacComm MicroPower-2 | Mixed: one unit worked, another did not | FAQ 3.1 and 3.6 |
| MFJ-1270, MFJ-1274 | Named on the IW3FQG site, no details | uidigi-e.htm |
| MFJ-1274 | Tested on the air (2026-12-08): digipeating and beacons OK with 1.9b3 | [docs/PRUEBA-EN-EL-AIRE.md](docs/PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08) (Spanish) |
| MFJ-1274C, MFJ-1278, TNC-200 and other clones | Unconfirmed | — |

- **EPROM:** the TNC-2 addresses 32 KB, a **27C256**. A 27C512 also works with the image in the upper half (8000h–FFFFh) (FAQ 3.2). The image is 32,039 bytes; the programmer fills the rest.
- **Serial console:** SIO pin 22 must be grounded (FAQ 3.5–3.7).

### How the wizard works

1. **Digipeater type**
   - **Fill-in:** repeats only `WIDE1-1`.
   - **Full:** repeats `WIDE1-1` and `WIDEn-N`, inserting its callsign into the path. It can cut long paths (repeats them once and ends them), as recommended by N8DEU. Three profiles: **standard** `WIDE7-7` to `WIDE4-4`; **strict** (N8DEU), which adds `WIDE3-3` and `WIDE3-2`; and **none**. With `WIDE1-1` that is 6 or 8 calls, within UIDigiCall's maximum of 8; UIDGCFG32 silently ignores any extra.
2. **Station:** callsign, map symbol (gallery with pictures), comment and optional PHG. The default symbol is `1#` for fill-in, `L#` for full with path trapping and `/#` for full without it.
3. **Location:** on an OpenStreetMap map, by searching for an address, or with the device's location.
4. **Beacons:** up to 3, all optional.
   - **Beacon 1:** the digi's position.
   - **Beacons 2 and 3:** a voice repeater (APRS frequency object), another object or a status message.
5. **Download:** summary, preview, `.txt` download and burning guide.

Every option has contextual help. **Expert mode** shows every parameter, with the original firmware value when the recommended one differs, and can import an existing file (including the original `UIDIGI.TXT`).

### Values used by the wizard

| Parameter | Wizard | Original 1.9b3 | Reason |
|---|---|---|---|
| UIDigiCall | `WIDE1-1` (+ `WIDE7-7…WIDE4-4`, and `WIDE3-3,WIDE3-2` in the strict profile) | `RELAY,WIDE,TRACE` | New-N; long path trapping per N8DEU |
| UITraceCall / UITRACEOptions | full: `WIDE` / 2 | `TRACE` / 0 | Inserts the callsign and flags `WIDEn*` (N8DEU) |
| UIFloodCall | `NOFLD` | `WIDE` | See "Empty fields" |
| UITraceCall on fill-in | `NOTRC` | `TRACE` | See "Empty fields" |
| PPersistance / SlotTime | 255 / 1 | 64 / 10 | Equivalent to DWAIT=0 (N8DEU, APRS SIG 2003) |
| DuplicateSuppression | 30 | 28 | N8DEU |
| UIOnly / UIMessage | 1 / 1 | 1 / 1 | UI frames only |
| BeaconXOffset | 0 | 0 | N8DEU observed that the firmware adds the offset to the interval on every cycle. Beacons are spaced by subtracting 10 s from the interval. |

### Empty fields: use UIGOLD.BIN

What `UIDGCFG32.EXE` does with an empty key depends on the type (analysis of its code, [docs/UIDGCFG32.md](docs/UIDGCFG32.md), Spanish):

| Type | Effect of the empty key |
|---|---|
| Number | 0 |
| Path | Cleared |
| Text | Cleared |
| Digi alias | Copies the callsign |
| UIFloodCall or UITraceCall | Keeps the `.BIN` value |

A **missing** key always keeps the `.BIN` value. Therefore:

- **Keys never written empty.** The wizard leaves out an empty alias, password, number or callsign and writes a comment instead, so the `.BIN` value is kept.
- **UIFloodCall and UITraceCall.** It writes `NOFLD`/`NOTRC`, aliases that match no path, because they cannot be cleared. The original `UIDIGI.BIN` has `WIDE` and `TRACE`; otherwise a fill-in would repeat `WIDE2-2`.
- **Unused beacon slots.** They get interval 0 and a short status.
- **Beacons with an empty (direct) path.** Start from N8DEU's [UIGOLD.BIN](https://www.qsl.net/n8deu/uigold.bin). The original `UIDIGI.BIN` has `WIDE,WIDE` and `TRACE7-7` in paths 2 and 3, and clearing them with UIDGCFG32 leaves each entry's SSID byte. N8DEU observed that they do not end up blank. UIGOLD.BIN is the same firmware with those paths zeroed (it differs from the original in 20 bytes).

### How to burn the EPROM

**The simplest way (1.4.0):** in step 5, **Download .BIN** gives you the image ready to burn. The page starts from the original `UIDIGI.BIN` in `firmware/` and zeroes the factory paths of beacons 2 and 3. The result must match the SHA-256 of UIGOLD.BIN. It then writes your configuration exactly like UIDGCFG32 and reads every parameter back. Everything runs in the browser. After burning, compare the programmer's checksum with the one the page shows. Burn it as in steps 4 to 6.

**With UIDGCFG32 (alternative):**

1. Download UIDIGI 1.9 beta 3 (`UIDG19B3.ZIP`) from the [IW3FQG page](https://www.ir3ip.net/iw3fqg/uidigi-e.htm), and N8DEU's [UIGOLD.BIN](https://www.qsl.net/n8deu/uigold.bin) to use instead of `UIDIGI.BIN`.
2. Generate the `.txt` with this page.
3. Rename the `.BIN` and the `.TXT` after your callsign and, in a Windows `cmd` window, run the Windows tool `UIDGCFG32.EXE` (2005, UITOOLS32 package; also in WA8LMF's [UIdigi-Eprom-Tools](http://wa8lmf.net/miscinfo/UIdigi-Eprom-Tools.exe); N8DEU calls it "UIDFCFG32"):
   ```
   UIDGCFG32 N0CALL.BIN N0CALL.TXT
   ```
   **Do not use the DOS `UIDGCFG.EXE` from UIDG19B3.ZIP.** The test matrix showed it writes the UIFLOODOptions value into UITRACEOptions too, so with this page's file you would get 6 instead of 2. N8DEU and [N5IN](http://dxspots.com/FIX14439_UIDIGI-ROM.html) had reported this (N5IN gives the same offsets, 0x344 and 0x346), and UIGOLD.BIN does not fix it. UIDGCFG32 produces exactly what the step 5 preview shows.
4. Burn the `.BIN` into a 27C256 (or the upper half of a 27C512) with a programmer such as a TL866/T48 or Willem.
5. Install the chip with the TNC powered off, matching the orientation notch.
6. At power-up the digi sends a beacon, and every 60 minutes a `UIDIGI` ID. Check it on [aprs.fi](https://aprs.fi).

### Generated APRS formats

| Beacon | Example |
|---|---|
| Digi position | `!3125.20SL06411.28W#PHG5460 Hilltop digi` |
| Repeater | `;LU1ABC-R *111111z3121.00S/06430.00Wr146.940MHz T088 -060 R40k Club` |
| Other object | `;IGATE-NYC*111111z3125.20SI06411.28W&RX IGate` |
| Status | `>Digi on air 144.390` |

The repeater object must have its own callsign-SSID name, e.g. `LU1ABC-R` or `LU1ABC-10` (SSID 1 to 15, or one or two letters), different from the digi's callsign. The frequency goes at the start of the comment as `146.940MHz`, as [freqspec](http://www.aprs.org/info/freqspec.txt) allows. The object is sent by the digi's callsign. The file is written in ASCII with CRLF line endings.

### Check your UIDIGI.BIN (preview)

In step 5 you can pick your `UIDIGI.BIN` or `UIGOLD.BIN`. It is read only in the browser; size (32,039 bytes), the `UIDIGI19` signature at 0x03B and SHA-256 are checked (UIDIGI.BIN 1.9b3 and UIGOLD.BIN are recognized). It then simulates what `UIDGCFG32.EXE` would do with the `.TXT` you download: it lists the bytes that change field by field and the program messages, and guarantees nothing outside 0x03B–0x4C4 is touched.

The simulation ([`uidgcfg.js`](uidgcfg.js)) follows UIDGCFG32's code according to its disassembly ([docs/UIDGCFG32.md](docs/UIDGCFG32.md)) and is deterministic. **On 2026-12-03 it was compared byte by byte with the real `UIDGCFG32.EXE` on Windows: all 18 matrix cases were identical** (image, messages and exit code; report in [docs/verificacion/UIDGCFG32-2026-12-03.json](docs/verificacion/UIDGCFG32-2026-12-03.json)). The matrix includes the Full profile the app generates (M16). To repeat the comparison: [docs/MATRIZ.md](docs/MATRIZ.md) and [`tools/verify.html`](tools/verify.html). **On 2026-12-08 it was tested on the air with a TNC-2 (MFJ-1274):** the leftovers of a cleared path are not transmitted and texts without CR come out fine (questions B and C in [docs/UIDGCFG32.md](docs/UIDGCFG32.md); details in [docs/PRUEBA-EN-EL-AIRE.md](docs/PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08), Spanish). With that, **since 1.4.0 the page offers the BIN download** (see How to burn the EPROM). The BIN it builds reproduces the checksums of both EPROMs tested on the air: `003A69D5` on UIGOLD and `003A6A43` on UIDIGI.BIN (test). Sources and their contradictions, by version, are in [docs/FUENTES.md](docs/FUENTES.md).

### Full profile check

Every Full profile value is checked against the original documentation, N8DEU, N5IN and aprs.org in [`docs/VERIFICACION-FULL-DIGI.md`](docs/VERIFICACION-FULL-DIGI.md) (Spanish), with the status of each item. The profile was tested on the air on 2026-12-08.

### Tests

- In the browser: open `tests/index.html` (e.g. https://nicolassolop.github.io/uidigi-config/tests/).
- With Node 18 or later: `node --test tests/`.

They cover:

- ranges and importing the original `UIDIGI.TXT`;
- reading the BIN and simulating UIDGCFG32 (`tests/fixtures/*-cfg.hex`: only the configuration area of UIDIGI.BIN and UIGOLD.BIN, no firmware code);
- the 18 matrix cases, with predictions written by hand;
- trapping profiles, lossless round trips and APRS formats;
- six reference scenarios (`tests/fixtures/*.TXT`).

The matrix was run with the real `UIDGCFG32.EXE`: 18 of 18 identical. With the DOS `UIDGCFG.EXE`, 14 of 18: in the other 4 it writes UIFLOODOptions into UITRACEOptions ([docs/MATRIZ.md](docs/MATRIZ.md)).

### Disclaimer

Values follow the documentation listed in References. Anything unverified (e.g. whether interval 0 disables a beacon, or the SlotTime unit) is flagged in the help. Before burning the EPROM, check the values against your hardware documentation.

---

## Estructura / Structure

| Archivo / File | Contenido / Contents |
|---|---|
| `index.html` | Página y plantillas / Page and templates |
| `app.js` | Parámetros, validación, formatos APRS / Parameters, validation, APRS formats |
| `ui.js` | Interfaz, mapas, símbolos, descarga / UI, maps, symbols, download |
| `i18n.js` | Textos ES/EN / ES/EN texts |
| `style.css` | Estilos / Styles |
| `img/` | Símbolos APRS / APRS symbols |
| `firmware.js` | Verificación y lectura del BIN / BIN check and decoding |
| `uidgcfg.js` | Simulación de UIDGCFG32 / UIDGCFG32 simulation |
| `binbuild.js` | Armado y controles del .BIN para descargar / Building and checking the downloadable .BIN |
| `firmware/` | `UIDIGI.BIN` 1.9b3 y paquete `UIDG19B3.ZIP` originales de IW3FQG, con su licencia (no MIT) / IW3FQG's original `UIDIGI.BIN` 1.9b3 and `UIDG19B3.ZIP` package, with their license (not MIT) |
| `tests/` | Tests, escenarios, matriz y archivos de referencia / Tests, scenarios, matrix and reference files |
| `tools/verify.html` | Comparación byte a byte con el programa real / Byte-by-byte check against the real program |
| `docs/` | Análisis de UIDGCFG32, matriz y fuentes / UIDGCFG32 analysis, matrix and sources |
| `CHANGELOG.md` | Cambios / Changes |

## Referencias / References

- UIDIGI 1.9 beta 3 (IW3FQG): https://www.ir3ip.net/iw3fqg/uidigi-e.htm — `UIDG19B3.ZIP`: `UIDIGI.TXT`, `UIDIGIE.DOC`, `FAQ.TXT`, `CHANGES.TXT`
- N8DEU, UIDIGI 1.9 EPROM settings: https://www.qsl.net/n8deu/uidigi_eprom_settings.htm
- N5IN, Shoehorning the 'New n-N Paradigm' into UIDIGI v1.9 Beta 3 (2006): http://dxspots.com/FIX14439_UIDIGI-ROM.html
- VE3WGX, APRS Telemetry with UIDIGI: https://www.qsl.net/ve3wgx/APRS%20Telemetry%20with%20UIDIGI.htm
- APRS frequency objects: http://www.aprs.org/info/freqspec.txt
- APRS symbols: http://www.aprs.org/symbols/symbols-new.txt

## Créditos / Credits

- Dibujos de símbolos / Symbol graphics: [hessu/aprs-symbols](https://github.com/hessu/aprs-symbols) (Heikki Hannikainen OH7LZB and contributors).
- Mapa / Map: [Leaflet](https://leafletjs.com/) + OpenStreetMap; búsqueda / search: Nominatim.
- `tests/fixtures/UIDIGI-1.9b3-original.TXT`: archivo de configuración original de UIDIGI 1.9b3 © Marco Savegnago IW3FQG, incluido según su licencia (uso de radioaficionados, sin fines de lucro) / original UIDIGI 1.9b3 configuration file, included under its license (amateur radio use, non-profit).

## Licencia / License

Código / Code: MIT. Imágenes de `img/` / Images in `img/`: según sus autores / per their authors. `firmware/UIDIGI.BIN` y `firmware/UIDG19B3.ZIP` / and: © Marco Savegnago IW3FQG, **no MIT**; solo radioafición y sin fines de lucro / **not MIT**; amateur radio only, no profit ([`firmware/LICENSE-UIDIGI.txt`](firmware/LICENSE-UIDIGI.txt)).
