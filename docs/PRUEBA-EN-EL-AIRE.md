# Prueba en el aire: dudas B y C del firmware

Fecha: 2026-12-03. **Hecha el 2026-12-08: las dos dudas quedaron respondidas.** Ver [Resultados](#resultados-2026-12-08).

Sirve para responder con un TNC-2 real las dos dudas que dependen del firmware ([UIDGCFG32.md](UIDGCFG32.md), preguntas abiertas):

- **B:** al vaciar una ruta, UIDGCFG32 deja los bytes de SSID de la ruta de fábrica. ¿El firmware los transmite?
- **C:** UIDGCFG32 no agrega CR al final de los textos (el BIN de fábrica sí lo tiene). ¿Los textos salen bien?

La duda D (contraseña vacía) no hace falta probarla: la app ya no la escribe vacía.

**Idea:** grabar dos EPROM con el **mismo `.TXT`** sobre dos imágenes de partida, UIGOLD.BIN (A) y UIDIGI.BIN (B). Las dos imágenes resultantes difieren en un solo byte, 0x0D6 (el SSID que queda de `TRACE7-7` en la ruta de la baliza 3). Lo que cambie en el aire sale de ese byte.

## 1. Borrar las EPROM

1. Borrá **dos** 27C256 con el borrador UV. El tiempo depende del equipo; si no lo conocés, empezá por 15–20 minutos.
2. En el programador hacé un **blank check** de cada una. Si no da vacía, otra tanda de UV.
3. Etiquetalas **A** y **B**. Guardá aparte la EPROM original del TNC.

**Para guardarlas:** una lata (por ejemplo de Altoids) sirve, con las patas pinchadas en **espuma antiestática negra** (la conductora), nunca en telgopor ni espuma común. Lata limpia, lugar seco. Tocá algo metálico conectado a tierra antes de agarrarlas y tomalas del cuerpo, no de las patas.

## 2. Preparar los archivos (PC con Windows)

1. **Generá el `.TXT`** en https://nicolassolop.github.io/uidigi-config/ (1.3.2 o posterior). No uses archivos de la 1.2.1: escribían el alias y la contraseña vacíos. Configuración Full LU9CNS-1, con un cambio para la prueba:
   - **Baliza 3: activada, ruta "Directa (sin saltos)", cada 10 minutos.**
2. En una carpeta: `UIDGCFG32.exe`, el `.TXT`, `UIGOLD.BIN` y `UIDIGI.BIN` sin modificar.
3. Copias de partida:
   ```bash
   copy UIGOLD.BIN A.BIN
   ```
   ```bash
   copy UIDIGI.BIN B.BIN
   ```
4. Configuración (reemplazá `LU9CNS1.TXT` por el nombre de tu archivo):
   ```bash
   UIDGCFG32 A.BIN LU9CNS1.TXT
   ```
   ```bash
   UIDGCFG32 B.BIN LU9CNS1.TXT
   ```
   `Error: Reading SysopPassword. Use default.` es normal. Anotá cualquier otro mensaje.
5. **Comprobación antes de grabar**, en https://nicolassolop.github.io/uidigi-config/tools/verify.html:
   - En **1**, el BIN de partida: `UIGOLD.BIN` para A, `UIDIGI.BIN` para B. Con UIGOLD avisa que no es el de fábrica; para este paso no importa.
   - En **3. Un caso suelto**, el `.TXT` y el BIN resultante (`A.BIN` o `B.BIN`).
   - Tiene que decir **idéntico**. Si no, no grabes.

## 3. Grabar

1. Programador en 27C256, cargá `A.BIN` (32 039 bytes; el programador completa el resto), grabá y hacé **verify**.
2. Lo mismo con `B.BIN` en la EPROM B.
3. Con una 27C512, la imagen va en la mitad alta (8000h–FFFFh), según el FAQ de UIDIGI.
4. Tapá la ventana de cada EPROM grabada con una etiqueta opaca: la luz del sol o de tubos fluorescentes las borra con el tiempo.

## 4. Prueba con la EPROM A (UIGOLD)

1. Con el TNC apagado, instalá la EPROM A respetando la muesca. Revisá que ninguna pata quede doblada.
2. Encendé y dejalo andar **al menos 1 hora** (varias balizas y el ID de los 60 minutos).
3. Paquetes crudos: https://aprs.fi/?c=raw&call=LU9CNS-1. Anotá:
   - **Baliza 1 (posición):** ¿sale con la ruta configurada? ¿El comentario se lee completo y sin caracteres raros al final? (duda C)
   - **Baliza 2 y baliza 3:** ¿cómo se ve la ruta de la 3? Debería salir sin saltos.
   - **Digipeo:** con un handy u otra estación cerca, mandá un paquete con `WIDE1-1` y fijate que salga repetido con `LU9CNS-1*`.
4. Copiá una línea cruda de cada tipo de paquete.

## 5. Prueba con la EPROM B (UIDIGI)

1. Apagá, cambiá a la EPROM B y repetí el paso 4.
2. **Lo importante es la baliza 3:**
   - **Sale igual que con A (directa):** el firmware ignora los restos de la ruta vaciada.
   - **Sale con una ruta rara** (por ejemplo un `-7` suelto o un indicativo vacío): los transmite, y **UIGOLD.BIN es necesario**.
3. aprs.fi podría descartar una trama mal formada. Si tenés un handy con APRS que muestre el detalle de cada paquete (por ejemplo el LOG del Yaesu FT3D, con DEST, DIGI(F), DIGI(L) y RAW DATA), usalo como decodificador local. Ojo: esa lista guarda solo el último paquete de cada estación, así que hay que mirar el detalle apenas llega la baliza 3.

## 6. Qué registrar

| Dato | EPROM A | EPROM B |
|---|---|---|
| Mensajes de UIDGCFG32 | | |
| verify.html: ¿idéntico? | | |
| Línea cruda baliza 1 | | |
| Línea cruda baliza 2 | | |
| Línea cruda baliza 3 | | |
| ¿Comentarios y estados completos, sin basura? | | |
| ¿Digipea WIDE1-1 con `LU9CNS-1*`? | | |
| Otros problemas | | |

La tabla completa de la prueba del 2026-12-08 está en [Resultados](#resultados-2026-12-08).

## 7. Después

- Volvé a dejar la baliza 3 como estaba, regenerá el `.TXT` y grabá la versión definitiva sobre **UIGOLD.BIN**.
- Con los resultados se cierran las dudas B y C en [UIDGCFG32.md](UIDGCFG32.md) y [FUENTES.md](FUENTES.md). Salieron bien, y en la versión 1.4.0 se habilitó la descarga del BIN generado en el navegador. Ese BIN coincide byte a byte con UIDGCFG32 ([MATRIZ.md](MATRIZ.md)) y reproduce los checksums de las EPROM A y B de esta prueba.

## Resultados (2026-12-08)

**Equipo:**
- TNC MFJ-1274 con UIDIGI 1.9b3. De tres unidades iguales, una no arrancó con la EPROM grabada; no se probó con la original, así que la causa no se sabe.
- Una radio VHF. La primera, una Motorola SM50, daba un audio de TX demasiado bajo para el MFJ (se ajusta con el trimpot de nivel de TX del TNC), así que se usó otra.
- Para decodificar localmente, un Yaesu FT3D.

**Configuración:** perfil Full LU9CNS-1 (`UIDigiCall = WIDE1-1,WIDE7-7,WIDE6-6,WIDE5-5,WIDE4-4`, `UITraceCall = WIDE`, `UIFloodCall = NOFLD`, opciones 6 y 2). Las balizas:
- **Baliza 1:** posición con ruta `WIDE2-2`, cada 1800 s.
- **Baliza 2:** objeto de repetidora con ruta `WIDE2-2`, cada 1790 s.
- **Baliza 3:** estado con ruta vacía (directa), cada 580 s.

**Imágenes:**

| | EPROM A (UIGOLD.BIN) | EPROM B (UIDIGI.BIN) |
|---|---|---|
| verify.html contra UIDGCFG32 | idéntico | idéntico |
| Diferencia entre imágenes | — | solo 0x0D6: 00 en A, 6E en B |
| Checksum del programador (suma de bytes, 32 KB, relleno FF) | 003A69D5 | 003A6A43 |
| Grabación y verify | OK | OK |

**Lo observado:**

| Dato | EPROM A | EPROM B |
|---|---|---|
| Baliza 3: ruta en el FT3D | DEST `APNU3B`, DIGI(F) y DIGI(L) vacíos | **igual que A** |
| Baliza 3: RAW DATA | `>Prueba baliza 3` | **igual que A** |
| Baliza 3: aprs.fi | `LU9CNS-1>APNU3B,qAR,LU7DW:>Prueba baliza 3` | `LU9CNS-1>APNU3B,qAR,LU7DW:>Prueba baliza 3` |
| Baliza 1: aprs.fi | `LU9CNS-1>APNU3B,WIDE2-2,qAR,LU1AOZ-10:!3433.94S/05829.61W#PHG5340 UIDIGI en prueba` | `LU9CNS-1>APNU3B,WIDE2-2,qAR,LU1AOZ-10:!3433.94S/05829.61W#PHG5340 UIDIGI en prueba` |
| Baliza 2 (objeto) | `;146.805  *111111z3435.22S/05829.86WrT088 -060 R30k Repetidora VHF`. El FT3D lo muestra como objeto aparte, así que la estación no salta en el mapa. | El FT3D lo recibe (directo y repetido por otro digi), con las mismas coordenadas |
| Textos sin CR | completos, sin bytes de más | ídem |
| Intervalos | 580 / 1790 / 1800 s exactos desde el arranque | ídem |
| Identificación | `LU9CNS-1>UIDIGI:UIDIGI 1.9` al arrancar y cada 3600 s | ídem |
| Digipeo | `WIDE1-1` reemplazado por `LU9CNS-1*` (FT3D propio y otras estaciones); primer salto de estaciones lejanas, completado después por otros digis (`LU9CNS-1,WIDE2*`) | ídem, y también como segundo salto de `WIDE2-n` (`LU4AFJ-3,LU9CNS-1*`) |

Los puntos en el FT3D después del texto (`Prueba baliza 3.....`) son relleno de la pantalla. aprs.fi muestra el mismo paquete sin nada después del texto.

**Conclusiones:**
- **B:** el firmware corta la ruta en el primer carácter 0 y no transmite el SSID que queda. Con UIDGCFG32, la ruta vaciada sale bien tanto sobre UIGOLD.BIN como sobre UIDIGI.BIN. Se probó con una sola ruta (Beacon3Path) y un TNC.
- **C:** los textos sin CR funcionan.
- La app sigue recomendando UIGOLD.BIN, que no depende de los restos del BIN.

**Notas prácticas:**
- **Consola:** terminal serie a 9600 8N1, **sin control de flujo** (con XON/XOFF no acepta lo que se escribe) y sin eco local, porque el TNC hace eco. Con `ESC` aparece `*`, y con `C` más Enter se conecta (`CONNECTED to LU9CNS-1`).
- **MHEARD:** lista las estaciones escuchadas; `*` marca las que llegaron por digipeater. La consola no muestra las tramas en crudo.
- **Diagnóstico sin consola:** para ver lo que recibe y repite, sirven aprs.fi (paquetes crudos) o el LOG de un handy con APRS.
