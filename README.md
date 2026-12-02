# uidigi-config

Asistente web para crear el archivo fuente de configuración de **UIDIGI**, el firmware de digipeater APRS para TNC-2 y clones. Usa el esquema moderno **WIDEn-N**.

*Web wizard to build the UIDIGI (APRS digipeater firmware for TNC-2) configuration source file. Available in Spanish and English.*

Respondés unas preguntas y descargás el `.txt` listo para procesar con el configurador de UIDIGI (UIDGCFG32) y grabar la EPROM. Todo corre en el navegador: no hay servidor y no se envía ningún dato de la configuración.

## Uso

Abrí la página publicada en GitHub Pages:

```
https://<tu-usuario>.github.io/uidigi-config/
```

## Cómo funciona

1. **Tipo de digipeater**
   - **Fill-in:** repite solo `WIDE1-1`.
   - **Full:** repite `WIDE1-1` y `WIDEn-N`, e inserta su indicativo en la ruta (`UITraceCall = WIDE`).
2. **Estación:** indicativo con SSID y símbolo del mapa, elegido de una galería con dibujos. También el comentario y, si querés, los datos de cobertura PHG en listas desplegables con los valores de la especificación APRS.
3. **Ubicación:** elegís el punto en un mapa de OpenStreetMap, buscás una dirección o usás la ubicación del dispositivo.
4. **Balizas:** UIDIGI admite hasta 3 y todas son opcionales.
   - **Baliza 1, posición del digipeater:** recomendada. Se puede desactivar.
   - **Balizas 2 y 3, adicionales:** cada una puede ser:
     - una **repetidora de voz**, publicada como objeto de frecuencia APRS con frecuencia, tono, desplazamiento y alcance en km o millas;
     - **otro objeto** con nombre, símbolo, PHG y comentario propios;
     - un **mensaje de estado**.

     La repetidora y el objeto pueden estar en la misma ubicación del digi o en otro lugar, con su propio mapa.
5. **Revisar y descargar:** muestra un resumen, la vista previa del archivo y el botón de descarga.

Lo que no hace falta preguntar sale con valores por defecto. Por ejemplo, `BeaconDestination = APNU19`, `UIPID = 240` y los parámetros de radio.

Cada opción tiene **ayuda contextual**: el texto cambia según lo que elijas. El **modo experto** permite ver y editar todos los parámetros (cada uno con su ayuda) e importar un archivo existente. Ahí también están las opciones que el asistente no usa, como los alias regionales SSn-N (`UIFloodCall`).

## Formatos APRS generados

| Baliza                 | Formato                                                       |
|------------------------|---------------------------------------------------------------|
| Posición del digi      | `!3125.21S/06411.33W#PHG5460 Digi Cerro`                      |
| Repetidora (objeto)    | `;146.940-R*111111z3121.00S/06430.00WrT088 -060 R40k Club`    |
| Otro objeto            | `;IGATE-CBA*111111z3125.21SI06411.33W&IGate RX`               |
| Estado                 | `>Digi operativo 145.570`                                     |

Cada baliza admite hasta 70 caracteres y la página muestra cuántos quedan. El archivo sale en ASCII con fin de línea CRLF, con el formato `Clave = valor` y comentarios `//` del archivo fuente original de UIDIGI.

## Estructura

| Archivo      | Contenido                                                                |
|--------------|--------------------------------------------------------------------------|
| `index.html` | Página, pasos del asistente y plantillas                                 |
| `app.js`     | Parámetros, validación, generación, formatos APRS (posición, objetos, PHG) |
| `ui.js`      | Interfaz: navegación, mapas, símbolos, balizas, modo experto y descarga  |
| `i18n.js`    | Textos en español e inglés, incluida la ayuda de cada parámetro          |
| `style.css`  | Estilos (claro y oscuro)                                                 |
| `img/`       | Dibujos de símbolos APRS (ver Créditos)                                  |

- **Agregar un idioma:** copiá el bloque `es` de `i18n.js`, traducilo y sumá la opción al selector de `index.html`.
- **Agregar un símbolo:** sumalo a `SYMBOLS` en `app.js` y agregá su nombre y descripción en `i18n.js`.

## Servicios externos

- **Mapa:** [Leaflet](https://leafletjs.com/) con teselas de OpenStreetMap.
- **Búsqueda de direcciones:** Nominatim (OpenStreetMap). Solo se envía el texto que buscás.

Sin conexión, la página sigue funcionando y las coordenadas se cargan a mano.

## Advertencia

Los formatos de objeto de repetidora siguen la especificación de [aprs.org/info/freqspec.txt](http://www.aprs.org/info/freqspec.txt). Los demás valores recomendados se tomaron de archivos de ejemplo y notas de la comunidad. Antes de grabar la EPROM, verificá los valores con la documentación de tu versión de firmware.

## Referencias

- UIDIGI, de Marco Savegnago IW3FQG.
- Notas de configuración de la EPROM UIDIGI 1.9 (N8DEU): https://www.qsl.net/n8deu/uidigi_eprom_settings.htm
- Archivo fuente de ejemplo (K6DBG-1): https://dimebank.com/cak/k6dbg/K6DBG-1_2005-10-05.txt
- Objetos de frecuencia APRS: http://www.aprs.org/info/freqspec.txt
- Símbolos y overlays APRS: http://www.aprs.org/symbols/symbols-new.txt

## Créditos

Los dibujos de símbolos APRS de `img/` provienen de [hessu/aprs-symbols](https://github.com/hessu/aprs-symbols), de Heikki Hannikainen OH7LZB y colaboradores. Las licencias de cada símbolo están en el archivo `COPYRIGHT.md` de ese repositorio.

## Licencia

Código: MIT. Imágenes de `img/`: según sus autores (ver Créditos).
