# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/). / Format based on Keep a Changelog.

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
