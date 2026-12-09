# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/). / Format based on Keep a Changelog.

## [1.4.3] - 2026-12-09

### Documentación / Documentation
- Nueva fuente: el documento de Ron Stordahl, N5IN, *Shoehorning the 'New n-N Paradigm' into UIDIGI v1.9 Beta 3* (v2.3, 2006): http://dxspots.com/FIX14439_UIDIGI-ROM.html. Confirma por su cuenta las direcciones 0x344/0x346 y el error del UIDGCFG de DOS que viene en UIDG19B3.ZIP, que nosotros habíamos encontrado con la matriz. Agregado en `docs/FUENTES.md`, `docs/VERIFICACION-FULL-DIGI.md`, las Referencias del README y el enlace "Más información" de la app. / New source: N5IN's 2006 paper, which independently confirms the 0x344/0x346 offsets and the DOS UIDGCFG bug. Added to the source docs, README references and the app's "More information" links.

## [1.4.2] - 2026-12-08

### Agregado / Added
- `firmware/UIDG19B3.ZIP`: el paquete original de UIDIGI 1.9b3, sin modificar (SHA-256 `cd71e2ab…`), para que quede preservado si desaparecen los sitios originales. Su licencia lo permite: solo radioafición y sin fines de lucro. `firmware/LICENSE-UIDIGI.txt` lista el SHA-256 de cada archivo del paquete y aclara qué no se incluye (UIDGCFG32.EXE, UIGOLD.BIN). / The original UIDIGI 1.9b3 package, unmodified, preserved in case the original sites go offline; its license allows it (amateur radio, no profit). The license file lists every file's SHA-256 and what is not included.

## [1.4.1] - 2026-12-08

### Cambiado / Changed
- **El objeto de repetidora lleva un nombre propio obligatorio con forma de indicativo-SSID** (balizas 2 y 3), por ejemplo `LU1ABC-R` o `LU1ABC-10`: SSID de 1 a 15, o una o dos letras, distinto del indicativo del digi. La frecuencia va al principio del comentario como `146.805MHz`, según freqspec: `;LU9CNS-R *111111z…r146.805MHz T088 -060 R30k`. Así los objetos no se mezclan cuando varias estaciones anuncian la misma frecuencia. / **The repeater object now requires its own callsign-SSID name** (beacons 2 and 3), e.g. `LU1ABC-R` or `LU1ABC-10` (SSID 1–15 or one or two letters), different from the digi's callsign. The frequency starts the comment as `146.805MHz`, per freqspec.
- Las respuestas guardadas o importadas con una repetidora piden el nombre antes de poder descargar. / Saved or imported answers with a repeater ask for the name before downloading.
- El nombre por frecuencia (`;146.805  *…`) ya no se ofrece. El generador lo conserva solo para reproducir los archivos de referencia y las EPROM probadas en el aire. / Frequency naming is no longer offered; the generator keeps it only to reproduce the reference files and the EPROMs tested on the air.

### Atención / Note
- Con la misma configuración, el BIN de 1.4.1 ya no da el checksum `003A69D5` de la EPROM A, porque cambia el texto de la baliza 2. / With the same configuration the 1.4.1 BIN no longer gives EPROM A's `003A69D5`, since beacon 2's text changes.

## [1.4.0] - 2026-12-08

### Agregado / Added
- **Descarga del .BIN listo para grabar** (paso 5). Todo se hace en el navegador. / **Download of the ready-to-burn .BIN** (step 5), built entirely in the browser.
  1. Parte del `UIDIGI.BIN` 1.9b3 original, alojado en `firmware/`, y controla su SHA-256. / Starts from the original `UIDIGI.BIN` 1.9b3 hosted in `firmware/` (SHA-256 checked).
  2. Pone en cero los 20 bytes de las rutas de fábrica de las balizas 2 y 3. El resultado tiene que dar el SHA-256 de UIGOLD.BIN. / Zeroes the 20 factory-path bytes of beacons 2 and 3; the result must match UIGOLD.BIN's SHA-256.
  3. Aplica la configuración igual que UIDGCFG32. / Applies the configuration exactly like UIDGCFG32.
  4. Controla que no cambie nada fuera de la zona de configuración y relee cada parámetro. Si algún control falla, no hay descarga. / Checks that nothing outside the configuration area changes and reads every parameter back; no download if any check fails.
  5. Muestra el SHA-256 y el checksum del programador (suma de bytes, 27C256, relleno FF). / Shows the SHA-256 and the programmer checksum (byte sum, 27C256, FF fill).
- `binbuild.js` y tests: cada escenario da exactamente la simulación; se rechazan imágenes desconocidas, configuraciones inválidas y resultados alterados; se reproducen los checksums de las EPROM probadas en el aire (`003A69D5` y `003A6A43`). / `binbuild.js` and tests, including the checksums of the EPROMs tested on the air.
- `firmware/UIDIGI.BIN` (© IW3FQG, sin modificar) con `firmware/LICENSE-UIDIGI.txt`. **La licencia MIT no cubre esa carpeta**: solo radioafición, sin fines de lucro. / `firmware/UIDIGI.BIN` (unmodified) with its own license; **not covered by MIT**.

### Cambiado / Changed
- El método con UIDGCFG32 queda como alternativa. El aviso de UIGOLD aclara que el .BIN de la página ya parte de UIGOLD. / The UIDGCFG32 route stays as an alternative; the UIGOLD notice says the page's .BIN already starts from UIGOLD.

### Verificado / Verified
- **Prueba en el aire con un TNC-2 (MFJ-1274) y UIDIGI 1.9b3.** El mismo `.TXT` se procesó con UIDGCFG32 sobre UIGOLD.BIN (A) y sobre UIDIGI.BIN (B), y las dos EPROM se probaron. / **On-air test with a TNC-2 (MFJ-1274) and UIDIGI 1.9b3**, burning the same `.TXT` on UIGOLD.BIN (A) and UIDIGI.BIN (B).
  - Pregunta B: el SSID que queda en una ruta vaciada (0x0D6 en B) no se transmite; la baliza 3 sale directa con las dos imágenes. / Question B: the SSID left in a cleared path is not transmitted.
  - Pregunta C: los textos sin CR salen completos. / Question C: texts without CR are fine.
  - Digipeo New-N, intervalos e identificación horaria funcionan como se esperaba. / New-N digipeating, intervals and the hourly ID work as expected.
  - Detalle en `docs/PRUEBA-EN-EL-AIRE.md`. Con estos resultados se habilitó la descarga del BIN. / Details in `docs/PRUEBA-EN-EL-AIRE.md`. These results enabled the BIN download.

## [1.3.2] - 2026-12-03

### Verificado / Verified
- **El `UIDGCFG.EXE` de DOS (UIDG19B3.ZIP) graba mal UITRACEOptions:** escribe ahí el valor de UIFLOODOptions. La matriz en DOSBox dio 14 de 18 casos idénticos a UIDGCFG32; los otros 4 difieren solo en ese byte (0x346). En lo demás (vacíos, comentarios, CR, Ctrl-Z, LF) se comporta igual. Informe en `docs/verificacion/UIDGCFG-DOS-2026-12-03.json`. / The DOS `UIDGCFG.EXE` writes the UIFLOODOptions value into UITRACEOptions; otherwise it matches UIDGCFG32 (14 of 18 cases identical).

### Cambiado / Changed
- Las instrucciones de grabación (app y README) indican usar `UIDGCFG32.EXE` y no el UIDGCFG de DOS. Corregida también la explicación de las rutas vacías en esas instrucciones. / Burn instructions now use `UIDGCFG32.EXE`, not the DOS tool.

## [1.3.1] - 2026-12-03

### Verificado / Verified
- **La simulación coincide byte a byte con `UIDGCFG32.EXE` real.** La matriz de 18 casos, ejecutada en Windows sobre el `UIDIGI.BIN` de fábrica, dio idéntica en imagen, mensajes y códigos de salida. Informe en `docs/verificacion/UIDGCFG32-2026-12-03.json`. / The simulation matches the real `UIDGCFG32.EXE` byte by byte in all 18 matrix cases.
- La descarga del BIN sigue deshabilitada: faltan pruebas del firmware en un TNC-2. / BIN download stays disabled pending firmware tests on a TNC-2.

### Corregido / Fixed
- `RUN32.BAT` y `RUNDOS.BAT` avisan si faltan los casos `Mxx.TXT` (antes terminaban sin hacer nada). `RUN32.BAT` muestra cada caso. / The batch runners report missing case files.
- `docs/MATRIZ.md`: cómo bajar todos los casos juntos. / How to download all cases at once.

## [1.3.0] - 2026-12-02

Ingeniería inversa completa de `UIDGCFG32.EXE` (desensamblado, sin ejecutarlo) y simulación fiel en JavaScript. Detalle en `docs/UIDGCFG32.md`, `docs/MATRIZ.md` y `docs/FUENTES.md`.
Full reverse engineering of `UIDGCFG32.EXE` (disassembled, not run) and a faithful JavaScript simulation. Details in `docs/UIDGCFG32.md`, `docs/MATRIZ.md` and `docs/FUENTES.md`.

### Corregido / Fixed
- **`DigipeaterAlias =` vacío hacía que UIDGCFG32 copiara el indicativo como alias, y `SysopPassword =` vacío dejaba la contraseña vacía.** Ahora esas claves, y los números e indicativos vacíos, no se escriben (queda un comentario) y se conserva el valor del BIN. Los archivos generados con 1.2.1 conviene volver a descargarlos. / An empty alias line made UIDGCFG32 copy the callsign and an empty password line cleared the password; such keys are now left out so the BIN value is kept. Re-download files made with 1.2.1.
- Textos: también se rechaza `*/`, que hace ignorar la línea; se quitan los espacios de los extremos; los nombres de parámetros ya no están prohibidos (UIDGCFG32 compara el principio de la línea, no busca en toda la línea). / Texts: `*/` rejected, edges trimmed, parameter names allowed.
- Lectura de rutas del BIN: termina en la primera entrada cuyo primer byte es 0, como UIDGCFG32. / Path decoding stops at the first entry whose first byte is 0.
- Ayudas y aviso de UIGOLD.BIN con la causa correcta (bytes de SSID que quedan) y la contraseña real del BIN de fábrica. / Help and UIGOLD warning corrected.

### Agregado / Added
- `uidgcfg.js`: simulación de UIDGCFG32 a partir del texto del `.TXT` (modo texto, `fgets` de 256, comentarios, coincidencia por prefijo con su error de un carácter, `atoi`, truncado a 8/16 bits, SSID, rutas, mensajes y códigos de salida). Determinista. / UIDGCFG32 simulation from the `.TXT` text; deterministic.
- La vista previa del BIN usa esa simulación sobre el `.TXT` exacto que se descarga y muestra los mensajes del programa. / BIN preview uses it and shows program messages.
- Perfiles de trapping: estándar (WIDE7-7 a WIDE4-4), estricto N8DEU (+ WIDE3-3, WIDE3-2) y sin trapping; escenario `full-strict-trap`. / Trapping profiles.
- Matriz de 18 casos (`tests/matrix/`), `RUN32.BAT`, `RUNDOS.BAT` y `tools/verify.html` para comparar byte a byte la salida real con la simulación. / 18-case matrix, batch runners and byte-by-byte verification page.
- Al importar, aviso de claves ausentes en el archivo. / Import lists missing keys.

### Pendiente / Pending
- Ejecutar la matriz con UIDGCFG32 y con el UIDGCFG de DOS. La descarga del BIN sigue deshabilitada. / Run the matrix with the real tools; BIN download stays disabled. (UIDGCFG32: hecho en 1.3.1 / done in 1.3.1.)

## [1.2.1] - 2026-12-02

Verificación del perfil Full contra CHANGES.TXT, N8DEU, N5IN, symbols-new y freqspec. Detalle en `docs/VERIFICACION-FULL-DIGI.md`.
Full profile checked against CHANGES.TXT, N8DEU, N5IN, symbols-new and freqspec. Details in `docs/VERIFICACION-FULL-DIGI.md`.

### Agregado / Added
- El `.TXT` marca cada baliza con intervalo 0: `// Beacon n: disabled (interval 0)`. / The `.TXT` marks every beacon with interval 0.
- Aviso cuando un objeto de repetidora no va directo cada 600 s (freqspec). / Hint when a repeater object is not sent direct every 600 s.
- Caso de prueba del perfil Full con un archivo real (`user-full-LU9CNS-1.TXT`) y su escenario. / Full profile test case from a real file.

### Cambiado / Changed
- Ayuda de UITRACEOptions y UIFLOODOptions con los bits de CHANGES.TXT 1.8b6; los comentarios de UIDIGI.TXT y del manual son de 1.7. / Help uses the 1.8b6 bit definitions.
- Ayuda de UIDigiCall, UIFloodCall, BeaconInterval, BeaconOffset y PreemptedDigipeat con sus fuentes. / Help cites sources.

## [1.2.0] - 2026-12-02

Análisis estático de `UIDGCFG32.EXE` (Windows, 2005, paquete WA8LMF) y de las imágenes `UIDIGI.BIN` / `UIGOLD.BIN`. Ningún ejecutable se corrió.
Static analysis of `UIDGCFG32.EXE` (Windows, 2005, WA8LMF package) and of the `UIDIGI.BIN` / `UIGOLD.BIN` images. No executable was run.

### Agregado / Added
- `DigipeaterEnable` (0/1, por defecto 1): lo lee UIDGCFG32 aunque no figura en `UIDIGI.TXT`. / Read by UIDGCFG32 though missing from `UIDIGI.TXT`.
- `firmware.js` y sección "Verificar tu UIDIGI.BIN" en el paso 5: tamaño, firma, SHA-256, configuración actual del BIN y bytes que cambiarían. Solo vista previa, sin descarga. / BIN check section in step 5. Preview only, no download.
- Tests del mapa de offsets, lectura de UIDIGI.BIN/UIGOLD.BIN, codificación de indicativos y simulación (fixtures con solo la zona de configuración). / Tests for the offset map, decoding, callsign encoding and simulation.

### Corregido / Fixed
- `DigipeaterAlias`: 1-6 caracteres sin SSID, como dice `UIDIGI.TXT` (antes aceptaba SSID). / 1-6 characters, no SSID.
- Los textos no pueden contener `//`, `/*` ni nombres de parámetros: UIDGCFG32 los toma como comentario o busca las claves en toda la línea. / Texts can't contain `//`, `/*` or parameter names.
- `index.html` y `tests/index.html` cargan los scripts y estilos con `?v=1.2.0` para que el navegador no mezcle versiones viejas y nuevas. / Scripts and styles are loaded with `?v=1.2.0` so browsers don't mix cached old and new files.
- Ayuda: alias vacío conserva `AA00AA` del BIN; `DuplicateSuppression` original 28 en el BIN y 25 en el TXT; nombre correcto `UIDGCFG32`. / Help updates.

## [1.1.0] - 2026-12-01

Auditoría contra la distribución original UIDIGI 1.9 beta 3 (`UIDG19B3.ZIP`) y la comparación byte a byte de `UIDIGI.BIN` con `UIGOLD.BIN` (N8DEU).
Audit against the original UIDIGI 1.9 beta 3 distribution and a byte-by-byte comparison of `UIDIGI.BIN` with N8DEU's `UIGOLD.BIN`.

### Corregido / Fixed
- **Fill-in:** `UIFloodCall` y `UITraceCall` ya no quedan vacíos (`NOFLD`/`NOTRC`). Vacíos, el configurador conservaba `WIDE`/`TRACE` del `.BIN` original y el fill-in repetía `WIDE2-2`. / No longer left empty; empty values kept the original `.BIN`'s `WIDE`/`TRACE`, making a fill-in repeat `WIDE2-2`.
- **Ranuras de baliza sin usar:** llevan un estado corto en lugar de texto vacío, que conservaba la baliza `!0000.00N…` del `.BIN`. / Unused beacon slots get a short status instead of empty text.
- `UIOnly` y `UIMessage` vuelven a 1 (valor original); con `UIOnly = 0` se repetían tramas conectadas. Se escriben también en archivos 1.8 (existen desde 1.8b7). / Back to 1 (original); written for 1.8 files too.
- Rangos según el manual / Ranges per the manual: `Retry` 0-127, `RespTime` 0-6000, `DuplicateSuppression` 0-180, `TxDelay`/`PPersistance`/`SlotTime` 1-255, `PreemptedDigipeat` 0-3, `PreemptAdd` lista de hasta 8 / list of up to 8.
- La importación acepta `PreeemptedDigipeat`, como se escribe en el `UIDIGI.TXT` original. / Import accepts the original spelling.
- Guía de grabación: `UIGOLD.BIN` no corrige el bug de `UIFLOODOptions`/`UITRACEOptions`; solo deja en blanco las rutas de las balizas 2 y 3. / Burn guide: UIGOLD.BIN only blanks the beacon 2/3 paths.
- Lista de hardware según el FAQ oficial, con estado probado / reportado / sin confirmar. / Hardware list per the official FAQ.

### Agregado / Added
- Digi full: opción para cortar rutas `WIDE4-4` a `WIDE7-7` (activa por defecto) y símbolo `L#`. / Full digi: optional `WIDE4-4`…`WIDE7-7` trapping (on by default) and `L#` symbol.
- Aviso para usar `UIGOLD.BIN` cuando una baliza 2 o 3 queda con ruta vacía. / Warning to use UIGOLD.BIN when beacon 2 or 3 has an empty path.
- Modo experto: valor original del firmware en la ayuda cuando difiere del recomendado; ayudas de bits de UIFLOOD/UITRACE. / Expert mode: original firmware value in the help.
- Tests (`tests/`, navegador y `node --test`) con el `UIDIGI.TXT` original y cuatro escenarios de referencia. / Tests with the original file and four reference scenarios.
- `CHANGELOG.md`.

### Sin cambios a propósito / Intentionally unchanged
- Las balizas se siguen separando restando 10 s al intervalo; `BeaconXOffset` queda en 0 porque, según N8DEU, el firmware suma el offset al intervalo en cada ciclo. / Beacons are still spaced by subtracting 10 s; offsets stay at 0.
- `PPersistance = 255` y `SlotTime = 1` (N8DEU, equivalentes a DWAIT=0); el original es 64 y 10. / Kept; originals are 64 and 10.

## [1.0.0] - 2026-11

- Primera versión publicada: asistente, modo experto, mapas, símbolos, PHG, objetos de repetidora, ES/EN. / First published version.
