# Verificación del perfil Full Digipeater

Fecha: 2026-12-02. Archivo analizado: [`tests/fixtures/user-full-LU9CNS-1.TXT`](../tests/fixtures/user-full-LU9CNS-1.TXT), generado por el asistente con el perfil Full.

**Limitación:** cuando se escribió no hubo prueba en el aire. Las conclusiones salen de la documentación y del análisis estático del configurador, y cada punto indica en qué fuente se apoya. **Actualización 2026-12-08:** el perfil Full se probó en el aire con un MFJ-1274 ([PRUEBA-EN-EL-AIRE.md](PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08)); ver el estado de los puntos 1, 2 y 8 en **Pendiente**.

## Fuentes

| Id | Fuente | Dónde |
|---|---|---|
| **TXT** | `UIDIGI.TXT` 1.9b3: archivo de configuración comentado por el autor | `UIDG19B3.ZIP` en https://www.ir3ip.net/iw3fqg/uidigi-e.htm |
| **MAN** | `UIDIGIE.DOC`: manual en inglés | mismo ZIP |
| **CHG** | `CHANGES.TXT`: historial de versiones del autor (1.6 a 1.9b3) | mismo ZIP |
| **N8DEU** | Notas de configuración New-N de N8DEU | https://www.qsl.net/n8deu/uidigi_eprom_settings.htm |
| **N5IN** | Configuración fill-in New-N de N5IN (2005), incluida por WA8LMF | `Configuration-Source-File.txt` dentro de http://wa8lmf.net/miscinfo/UIdigi-Eprom-Tools.exe |
| **N5IN-DOC** | N5IN, *Shoehorning the 'New n-N Paradigm' into UIDIGI v1.9 Beta 3*, v2.3 (2006-09-20) | http://dxspots.com/FIX14439_UIDIGI-ROM.html |
| **SYM** | Tabla de símbolos APRS (17 mar 2021) | http://www.aprs.org/symbols/symbols-new.txt |
| **FREQ** | Objetos de frecuencia (30 sep 2019) | http://www.aprs.org/info/freqspec.txt |
| **CFG32** | Análisis estático de `UIDGCFG32.EXE` (2005-06-20) | [UIDGCFG32.md](UIDGCFG32.md) y `uidgcfg.js` |

Dos páginas de aprs.org (`fix14439.html` y `localinfo.html`) devolvieron 403 y **no se pudieron consultar**.

## Resultados

| # | Punto | Valor | Conclusión | Fuentes | Estado |
|---|---|---|---|---|---|
| 1 | UITRACEOptions | 2 | TXT y MAN dicen que el bit 1 "deshabilita". Ese texto es de la versión 1.7. CHG redefinió los bits en 1.8 beta 6: 1 = repite TRACEn-0, **2 = marca TRACEn-0 como repetido**, 4 = sustituye el indicativo en n-0. N8DEU usa 2 y muestra el resultado en el aire (`W4GPS-7,W4SBO-7,W4OZK-7,WIDE3*`). **Se mantiene en 2.** | CHG, N8DEU (TXT y MAN desactualizados) | Documentado; sin prueba propia |
| 2 | Prioridad de UIDigiCall y trapping | `WIDE1-1,WIDE7-7..WIDE4-4` | Solo N8DEU afirma que UIDIGI procesa UIDigiCall antes que UIFloodCall y UITraceCall. El manual describe los métodos pero no su orden. El trapping solo atrapa la forma exacta n-n (WIDE5-5, no WIDE5-4), y N8DEU lo aclara. N8DEU atrapa también WIDE3-3 y WIDE3-2; esa decisión depende de la zona, así que no se cambió. Con WIDE1-1 en la lista, el digi lo reemplaza por su indicativo. N8DEU en cambio lo deja a UITRACE y obtiene `DIGI,WIDE1*`; las dos variantes son válidas. | N8DEU, MAN | Observación de campo de N8DEU; sin prueba propia |
| 3 | UIFloodCall = NOFLD | NOFLD | No hay una forma documentada de vaciarlo desde el `.TXT`. Vacío o ausente, UIDGCFG32 conserva los caracteres del `.BIN`, que son `WIDE` (CFG32, 0x4010D0), y entonces chocaría con `UITraceCall = WIDE`. La consola sí permite vaciarlo con `UIFLOOD _` (CHG 1.7b3). NOFLD es una **convención del asistente**: un alias que ninguna ruta usa. N5IN lo deja vacío, lo que con el `.BIN` original deja `WIDE` activo. En su documento de 2006 (N5IN-DOC) corrige eso: vacío vuelve a `TRACE`/`WIDE`, así que usa alias inventados (`ABCDEF`, `GHIJKL`), la misma idea que NOFLD. | CFG32, CHG, N5IN, N5IN-DOC | Correcto por análisis; convención propia |
| 4 | UIFLOODOptions | 6 | Bits según CHG 1.8b6: 1 = repite WIDEn-0; 2 = inserta el indicativo antes de WIDEn-n; 4 = marca n-0 como repetido; 8 = sustituye el indicativo en n-0. 6 = 2 + 4 es lo que recomienda N8DEU; N5IN usa 4. **Con NOFLD no tiene efecto.** Se deja en 6 por si se configura un alias SSn-N. | CHG, N8DEU, N5IN, N5IN-DOC | Documentado |
| 5 | PPersistance / SlotTime | 255 / 1 | Los valores originales son 64 y 10 (TXT, MAN; SlotTime en unidades de 100 ms según MAN). N8DEU usa 255 y 1 para acercarse a `DWAIT=0` del esquema New-N, y N5IN usa los mismos valores (N5IN-DOC los justifica para zonas con mucho tráfico, y usa U = 30). No hay documentación del autor sobre New-N, que es posterior (2005). | N8DEU, N5IN, MAN | Recomendación New-N documentada |
| 6 | Overlay L | `L#` por defecto con trapping | SYM: `L#` = "WIDEn-N with path length trapping". Corresponde a un Full con trapping. Tu archivo usa `/#` porque lo elegiste a mano; el asistente propone `L#`. | SYM | Correcto |
| 7 | Objetos de repetidora | directo, 600 s | FREQ: el objeto de la repetidora recomendada se envía "DIRECT, once-every-10-minutes" y solo en el área local. El asistente ya proponía directo y 600 s; ahora además **avisa** si se elige otra ruta o intervalo. Tu archivo usa WIDE2-2 cada 1800 s, elegido a mano. Recordá que una ruta directa en la baliza 2 o 3 requiere UIGOLD.BIN. | FREQ, N8DEU (Beacon3 cada 601 s para info local) | Implementado (aviso) |
| 8 | BeaconOffset | 0, restar 10 s | CHG 1.8b1 lo describe como desfase del inicio (ejemplo 1200 s con 0/300/600). N8DEU observó en 1.9b3 que **se suma al intervalo en cada ciclo** (600 + 300 = 900 s) y aconseja no usarlo. Restar unos segundos al intervalo funciona en las dos interpretaciones; N8DEU usa 1790 y 601. **Se mantiene.** | CHG, N8DEU | Contradicción documental; sin prueba propia |
| 9 | Intervalo 0 | baliza 3 | El `.TXT` ahora incluye `// Beacon 3: disabled (interval 0)` antes del intervalo. Un comentario en su propia línea nunca se toma por una clave: UIDGCFG32 compara el principio de la línea (corregido en 1.3.0; la versión 1.2.1 suponía una búsqueda en toda la línea). El `.BIN` original trae las balizas 2 y 3 en 0, pero el manual no dice explícitamente que 0 deshabilite. | CFG32, BIN | Implementado |
| 10 | DigipeaterEnable / PreemptedDigipeat | 1 / 0 | Las dos claves están en la tabla de UIDGCFG32 y escriben en 0x328 y 0x34C. UIDGCFG32 busca `PreemptedDigipeat` (2 "e"). La grafía `PreeemptedDigipeat` del TXT original **no coincide** y se ignoraría. No se sabe qué hace el UIDGCFG de DOS, que está comprimido con PKLite. DigipeaterEnable figura en CHG como parámetro 9 de PARMS. | CFG32, CHG | Estático; falta ejecutar UIDGCFG32 |

## Pruebas automatizadas

En `tests/cases.js`, sección "Perfil Full":

- El archivo real se importa sin claves desconocidas, valida, y coincide campo por campo con el escenario `full-lu9cns-1` de `tests/scenarios.js`.
- Los valores de los puntos 1-5, 9 y 10 se comprueban uno por uno.
- La baliza deshabilitada se marca con un comentario, y ningún comentario contiene un nombre de clave.
- Overlay: el asistente propone `L#` y el archivo usa `/#` elegido a mano.
- La simulación sobre UIGOLD escribe 1, 0, 6, 2, 255 y 1 en 0x328, 0x34C, 0x344, 0x346, 0x31A y 0x31C.
- `tests/fixtures/full-lu9cns-1.TXT` es la salida exacta actual. Es el archivo real sin la fecha y con el comentario de la baliza 3.

## Corrección posterior (1.3.0): alias y contraseña vacíos

El análisis completo de UIDGCFG32 ([UIDGCFG32.md](UIDGCFG32.md)) encontró dos problemas en tu archivo, que generó la versión 1.2.1. Ninguno de los dos aparece en la tabla anterior:

- **`DigipeaterAlias =` vacío:** UIDGCFG32 copia el indicativo como alias. Quedaría `LU9CNS` y el programa avisa "Callsign and Alias are equal".
- **`SysopPassword =` vacío:** UIDGCFG32 deja la contraseña vacía. No se sabe qué hace el firmware con eso.

Desde la versión 1.3.0 esas claves no se escriben cuando están vacías, y UIDGCFG32 conserva los valores del BIN. Las demás conclusiones no cambian. El caso M17 de la [matriz](MATRIZ.md) reproduce tu archivo y M16 el que genera la versión actual. **Conviene volver a descargar el `.TXT`** antes de grabar.

## Pendiente

- Comprobación en el aire de los puntos 1, 2 y 8 con un TNC-2 y UIDIGI 1.9b3. **En parte hecho el 2026-12-08:**
  - Punto 2, observado: `WIDE1-1` sale reemplazado por `LU9CNS-1*`, y los paquetes con `WIDE2-n` se repiten.
  - Punto 1, en parte: el digi actúa como segundo salto de `WIDE2-n` e inserta su indicativo (`LU4AFJ-3,LU9CNS-1*`). Desde el handy no se vio el resto de la ruta, así que no se comprobó cómo marca `WIDE2-0`.
  - Punto 8, en parte: con los offsets en 0, los intervalos de 1800, 1790 y 580 s se cumplen exactos y las balizas 1 y 2 no salen juntas. No se probó un offset distinto de 0.
- ~~Ejecución de UIDGCFG32 para confirmar el punto 10 byte a byte.~~ Hecho el 2026-12-03: la matriz (incluidos M16, el perfil Full actual, y M17, tu archivo de la 1.2.1) dio idéntica a la simulación. Ver [MATRIZ.md](MATRIZ.md).
