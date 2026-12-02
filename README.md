# uidigi-config

**[Español](#español) · [English](#english)**

**https://nicolassolop.github.io/uidigi-config/**

---

## Español

Asistente web para crear el archivo de configuración de **UIDIGI**, el firmware de digipeater APRS para TNC-2. Usa el esquema moderno **WIDEn-N**.

Respondés unas preguntas y descargás el `.txt` listo para procesar con el configurador de UIDIGI y grabar la EPROM. Todo corre en el navegador: no hay servidor y no se envía ningún dato de la configuración. La página está en español e inglés.

### ¿Qué es UIDIGI?

UIDIGI es un firmware gratuito (con copyright) de Marco Savegnago, IW3FQG. Se graba en la EPROM de un TNC-2 y lo convierte en un digipeater APRS autónomo, sin computadora conectada. La última versión publicada es la **1.9 beta 3** (2004).

**Equipos compatibles:** TNC-2 de TAPR o clones 100 % compatibles que tengan:
- 32 KB de RAM;
- reloj de 2,4576, 4,9152 o 9,8304 MHz.

La documentación nombra los **MFJ-1270, MFJ-1270B y MFJ-1274**. Los MFJ-1270C, MFJ-1274C y MFJ-1278 necesitan modificaciones.

### Cómo funciona el asistente

1. **Tipo de digipeater**
   - **Fill-in:** repite solo `WIDE1-1`.
   - **Full:** repite `WIDE1-1` y `WIDEn-N`, e inserta su indicativo en la ruta.
2. **Estación:** indicativo, símbolo del mapa (elegido de una galería con dibujos), comentario y PHG opcional. El PHG se elige con listas desplegables de potencia, altura y ganancia; la antena se asume omnidireccional.
3. **Ubicación:** en un mapa de OpenStreetMap, buscando una dirección o con la ubicación del dispositivo.
4. **Balizas:** hasta 3, todas opcionales.
   - **Baliza 1:** la posición del digi.
   - **Balizas 2 y 3:** una repetidora de voz (objeto de frecuencia APRS, con desplegables de tono CTCSS/DCS y desplazamiento), otro objeto o un mensaje de estado. La repetidora y el objeto pueden tener su propia ubicación.
5. **Descargar:** resumen, vista previa, descarga del `.txt` y guía de grabación.

Cada opción tiene ayuda contextual. El **modo experto** muestra todos los parámetros, incluidos los que el asistente no usa (por ejemplo `UIFloodCall`), y permite importar un archivo existente.

### Cómo grabar la EPROM

1. Descargá UIDIGI 1.9 beta 3 (`UIDG19B3.ZIP`) desde la [página de IW3FQG](https://www.ir3ip.net/iw3fqg/uidigi-e.htm). Según [N8DEU](https://www.qsl.net/n8deu/uidigi_eprom_settings.htm), conviene usar el configurador corregido `UIDFCFG32.EXE` (paquete UITOOLS32) o su imagen `UIGOLD.BIN`.
2. Generá el `.txt` con esta página.
3. Renombrá el `.BIN` y el `.TXT` con tu indicativo y ejecutá:
   ```
   UIDGCFG LU1ABC.BIN LU1ABC.TXT
   ```
   El configurador escribe la configuración dentro del `.BIN`.
4. Grabá el `.BIN` en una EPROM del mismo tipo que la original del TNC (suele ser una 27C256) con un programador como TL866/T48 o Willem.
5. Instalá el chip con el TNC apagado, respetando la orientación.
6. Al encenderlo, el digi transmite una baliza y cada 60 minutos un ID `UIDIGI`. Verificalo en [aprs.fi](https://aprs.fi).

### Formatos APRS generados

| Baliza | Ejemplo |
|---|---|
| Posición del digi | `!3125.21S/06411.33W#PHG5460 Digi Cerro` |
| Repetidora | `;146.940-A*111111z3121.00S/06430.00WrT088 -060 R40k Club` |
| Otro objeto | `;IGATE-CBA*111111z3125.21SI06411.33W&IGate RX` |
| Estado | `>Digi operativo 145.570` |

El sufijo de la repetidora (`-A`) es opcional. Sirve para que el nombre del objeto sea único, porque muchas repetidoras comparten la misma frecuencia ([freqspec](http://www.aprs.org/info/freqspec.txt)).

El archivo sale en ASCII con fin de línea CRLF.

### Advertencia

Los formatos y valores siguen la documentación citada en Referencias. Antes de grabar la EPROM, verificá los valores con la documentación de tu equipo y de tu versión de firmware.

---

## English

A web wizard to build the configuration file for **UIDIGI**, the APRS digipeater firmware for TNC-2. It uses the modern **WIDEn-N** scheme.

Answer a few questions and download a `.txt` ready to be processed with the UIDIGI configuration tool and burned to EPROM. Everything runs in the browser: there is no server and no configuration data is sent anywhere. The page is available in Spanish and English.

### What is UIDIGI?

UIDIGI is free (copyrighted) firmware by Marco Savegnago, IW3FQG. It is burned into the EPROM of a TNC-2 and turns it into a stand-alone APRS digipeater, with no computer attached. The latest published version is **1.9 beta 3** (2004).

**Compatible hardware:** TAPR TNC-2 or 100% compatible clones with:
- 32 KB of RAM;
- a 2.4576, 4.9152 or 9.8304 MHz clock.

The documentation names the **MFJ-1270, MFJ-1270B and MFJ-1274**. The MFJ-1270C, MFJ-1274C and MFJ-1278 need modifications.

### How the wizard works

1. **Digipeater type**
   - **Fill-in:** repeats only `WIDE1-1`.
   - **Full:** repeats `WIDE1-1` and `WIDEn-N`, inserting its callsign into the path.
2. **Station:** callsign, map symbol (picked from a gallery with pictures), comment and optional PHG. The PHG is set with power, height and gain dropdowns; the antenna is assumed to be omnidirectional.
3. **Location:** on an OpenStreetMap map, by searching for an address, or with the device's location.
4. **Beacons:** up to 3, all optional.
   - **Beacon 1:** the digi's position.
   - **Beacons 2 and 3:** a voice repeater (APRS frequency object, with CTCSS/DCS tone and offset dropdowns), another object or a status message. The repeater and the object can have their own location.
5. **Download:** summary, preview, `.txt` download and burning guide.

Every option has contextual help. **Expert mode** shows every parameter, including those the wizard does not use (e.g. `UIFloodCall`), and can import an existing file.

### How to burn the EPROM

1. Download UIDIGI 1.9 beta 3 (`UIDG19B3.ZIP`) from the [IW3FQG page](https://www.ir3ip.net/iw3fqg/uidigi-e.htm). According to [N8DEU](https://www.qsl.net/n8deu/uidigi_eprom_settings.htm), use the fixed `UIDFCFG32.EXE` tool (UITOOLS32 package) or his `UIGOLD.BIN` image.
2. Generate the `.txt` with this page.
3. Rename the `.BIN` and the `.TXT` after your callsign and run:
   ```
   UIDGCFG N0CALL.BIN N0CALL.TXT
   ```
   The tool writes the configuration into the `.BIN`.
4. Burn the `.BIN` into an EPROM of the same type as the TNC's original (usually a 27C256) with a programmer such as a TL866/T48 or Willem.
5. Install the chip with the TNC powered off, matching the orientation notch.
6. At power-up the digi sends a beacon, and every 60 minutes a `UIDIGI` ID. Check it on [aprs.fi](https://aprs.fi).

### Generated APRS formats

| Beacon | Example |
|---|---|
| Digi position | `!3125.21S/06411.33W#PHG5460 Hilltop digi` |
| Repeater | `;146.940-A*111111z3121.00S/06430.00WrT088 -060 R40k Club` |
| Other object | `;IGATE-NYC*111111z3125.21SI06411.33W&RX IGate` |
| Status | `>Digi on air 144.390` |

The repeater suffix (`-A`) is optional. It makes the object name unique, because many repeaters share the same frequency ([freqspec](http://www.aprs.org/info/freqspec.txt)).

The file is written in ASCII with CRLF line endings.

### Disclaimer

Formats and values follow the documentation listed in References. Before burning the EPROM, check the values against your hardware and firmware version documentation.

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

## Referencias / References

- UIDIGI (IW3FQG): https://www.ir3ip.net/iw3fqg/uidigi-e.htm
- N8DEU, UIDIGI 1.9 EPROM settings: https://www.qsl.net/n8deu/uidigi_eprom_settings.htm
- VE3WGX, APRS Telemetry with UIDIGI: https://www.qsl.net/ve3wgx/APRS%20Telemetry%20with%20UIDIGI.htm
- APRS frequency objects: http://www.aprs.org/info/freqspec.txt
- APRS symbols: http://www.aprs.org/symbols/symbols-new.txt

## Créditos / Credits

- Dibujos de símbolos / Symbol graphics: [hessu/aprs-symbols](https://github.com/hessu/aprs-symbols) (Heikki Hannikainen OH7LZB and contributors).
- Mapa / Map: [Leaflet](https://leafletjs.com/) + OpenStreetMap; búsqueda / search: Nominatim.

## Licencia / License

Código / Code: MIT. Imágenes de `img/` / Images in `img/`: según sus autores / per their authors.
