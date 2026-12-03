# Prueba en el aire: dudas B y C del firmware

Fecha: 2026-12-03. Sirve para responder con un TNC-2 real las dos dudas que dependen del firmware ([UIDGCFG32.md](UIDGCFG32.md), preguntas abiertas):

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

## 7. Después

- Volvé a dejar la baliza 3 como estaba, regenerá el `.TXT` y grabá la versión definitiva sobre **UIGOLD.BIN**.
- Con los resultados se cierran las dudas B y C en [UIDGCFG32.md](UIDGCFG32.md) y [FUENTES.md](FUENTES.md). Si salen bien, se evalúa habilitar la descarga del BIN generado en el navegador, que ya coincide byte a byte con UIDGCFG32 ([MATRIZ.md](MATRIZ.md)).
