# Cómo lee el .TXT UIDGCFG32 y cómo escribe el .BIN

Fecha: 2026-12-02. Programa analizado: `UIDGCFG32.EXE` ("UIDGCFG32 1.9", compilado el "Jun 20 2005"), del paquete de WA8LMF. Simulación: [`uidgcfg.js`](../uidgcfg.js). Pruebas: [`tests/matrix.js`](../tests/matrix.js) y [MATRIZ.md](MATRIZ.md).

## Cómo se obtuvo

- **Análisis estático:** desensamblado completo con `objdump`, sin ejecutar el programa. El código está compilado con MSVC, enlaza la biblioteca C de forma estática y solo importa KERNEL32. Cada regla de abajo indica la dirección de la rutina de la que sale.
- **Comprobación con el programa real (2026-12-03):** la matriz de 18 casos se ejecutó con UIDGCFG32 en Windows y la salida coincidió byte a byte con la simulación, incluidos los mensajes y los códigos de salida ([MATRIZ.md](MATRIZ.md), [informe](verificacion/UIDGCFG32-2026-12-03.json)). Las reglas que esos casos ejercitan pasan de "estático" a **observado**. El UIDGCFG de DOS también se ejecutó: coincide en 14 de 18 casos y en los otros 4 escribe UIFLOODOptions en el lugar de UITRACEOptions.
- **Prueba en el aire (2026-12-08):** dos EPROM con el mismo `.TXT` sobre UIGOLD.BIN (A) y UIDIGI.BIN (B), en un MFJ-1274. Respondió las preguntas B y C ([PRUEBA-EN-EL-AIRE.md](PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08)).
- **Niveles de evidencia** usados en este documento:
  - **Estático:** sale del código. Donde lo cubre un caso de la matriz, además quedó observado (ver la tabla de MATRIZ.md).
  - **Doc:** además lo dice una fuente escrita.
  - **Hipótesis:** el código no alcanza para asegurarlo, por ejemplo cuando depende del firmware.

## Flujo del programa (estático)

| Paso | Rutina | Qué hace |
|---|---|---|
| 1 | `main` 0x402850 | Uso: `UIDGCFG32 <bin> <txt>`. Los argumentos que empiezan con `-` o `/` son opciones. Solo `/?` y `/H` hacen algo: muestran la ayuda. |
| 2 | 0x401970 | Compara los 8 bytes en 0x03B con `UIDIGI19`. **No controla el tamaño del archivo.** |
| 3 | 0x401A00 | `fseek(0x3B)` y `fread` de 0x48A bytes. Es el bloque 0x03B–0x4C4: la firma más la configuración. |
| 4 | 0x401CD0 | Lee cada clave en un orden fijo (abajo) y modifica ese bloque en memoria. |
| 5 | 0x401AA0 | Si los 6 caracteres del indicativo y del alias son iguales, avisa: `Warning: Digipeater Callsign and Alias are equal!` |
| 6 | 0x401A50 | Abre el BIN con `rb+` y escribe **el mismo bloque** en 0x03B. **Modifica el BIN de partida en su lugar**: hay que trabajar sobre una copia. |

Ningún byte fuera de 0x03B–0x4C4 se escribe, así que el código del firmware nunca se toca. Códigos de salida:

| Código | Situación | ¿Escribe el BIN? |
|---|---|---|
| 0 | Terminó bien | Sí |
| 1 | Firma distinta | No |
| 2 | Error de lectura | No |
| 3 | Error en una ruta | No |
| 4 | Error de escritura | — |
| -1 | Uso incorrecto | No |

## Lectura del .TXT (estático)

- **Modo texto, línea por línea.** `fopen(txt, "r")` con `fgets` de 256 bytes. CR LF se convierte en LF. Ctrl-Z (0x1A) es fin de archivo. Una línea de más de 255 caracteres se parte, y el resto se lee como otra línea.
- **Archivo releído para cada clave.** El programa recorre el archivo desde el principio cada vez que busca una clave (0x401600), así que **gana la primera línea que coincide**. Las claves repetidas se ignoran sin aviso.
- **Reconocimiento de la línea de una clave (0x401300 y 0x401250).** Después de los espacios iniciales:
  1. Si el primer `/` de la línea inicia `//`, se comparan solo los caracteres anteriores. Una línea `Clave = valor // comentario` **no coincide** y se ignora entera.
  2. Si la línea contiene `/*`, pasa lo mismo. Además se descartan las líneas siguientes hasta una que contenga `*/`. El programa no mira si el `*/` está en la misma línea, así que `/* x */` en una sola línea **también descarta las siguientes**.
  3. Si la línea contiene `*/`, se ignora.
  4. Si no, se compara el principio de la línea con la clave, sin distinguir mayúsculas. Con `=` se comparan `max(largo del nombre − 1, largo de la clave)` caracteres. El cálculo del nombre queda un carácter corto, así que **un carácter de más también coincide**: `Maxframes` se toma como `Maxframe`. Sin `=` se comparan `largo de la clave` caracteres.
  5. Consecuencia: **no hay coincidencias por subcadena**. Una clave nombrada dentro de un comentario o de un texto no molesta, y `UIDIGICallSubstitution` no se confunde con `UIDigiCall`. Esto corrige lo que decían INFORME-FASE2 §4.4 y la versión 1.2.1.
- **Valor (0x401490).** Se toma el resto de la línea después de la clave, saltando espacios, un `=` opcional y más espacios.
  - **Los espacios finales se conservan.**
  - El bucle que debía cortar comentarios dentro del valor **nunca se ejecuta**: compara la posición contra el largo de la clave, que siempre es menor. Así que `//` dentro de un valor no corta nada si antes hay otra `/`. Ejemplo: `!3434.30S/05827.91W# a//b` se copia completo.
  - Sin valor, la función devuelve "vacío". Si el valor es más largo que el máximo, devuelve "no leído".
- **Búsqueda de texto (0x401170).** Tiene un error propio. Si coincide el primer carácter de lo buscado pero no el resto, salta tantos caracteres como mide lo buscado. Por eso `**/` no se reconoce como cierre de comentario. Se reproduce tal cual.
- **Errores e indefiniciones.**
  - Las claves desconocidas se ignoran sin aviso. El programa solo busca sus 51 claves.
  - `isspace` recibe los caracteres con signo. Un byte ≥ 0x80 cae fuera de la tabla de tipos y el resultado queda **indefinido**: la simulación lo marca como incierto. La app solo genera ASCII.

## Qué escribe cada tipo de valor (estático)

| Tipo | Clave ausente | `Clave =` vacía | Valor no válido |
|---|---|---|---|
| Número (0x401910) | conserva el BIN | **0** (`atoi("")`) | `atoi`: espacios, signo y dígitos; ignora el resto (`12abc` → 12, `abc` → 0, `0x10` → 0). **Sin control de rango**: se guarda `& 0xFF` (TxDelay, FullDuplex) o `& 0xFFFF` (el resto). Sin control de desborde (`4294967297` → 1). Ningún mensaje. |
| Indicativo (0x4010D0) | conserva el BIN | conserva los caracteres; el byte de SSID queda `byte & 0x1E` (pierde los bits 0x60) | Hasta 6 caracteres en mayúsculas. Corta en `-`, espacio o fin. Un 7.º carácter que no sea `-` se descarta sin aviso (`LU9CNSXY-3` → `LU9CNS`). SSID > 15: escribe los caracteres y deja el byte de SSID como en el caso vacío. |
| DigipeaterAlias | conserva el BIN | **copia los 6 caracteres del indicativo del digi** y avisa que son iguales | 6 caracteres, sin SSID |
| UIFloodCall, UITraceCall | conserva el BIN | conserva los caracteres; SSID `& 0x1E` | como indicativo |
| Ruta o lista (0x401AE0) | conserva el BIN | **pone en 0 los bytes 0–5 de las 8 entradas; el byte de SSID de cada entrada queda como estaba** | Separador `,` (`strtok`); se ignoran los elementos vacíos. Hasta 8 elementos: **los que sobran se ignoran sin aviso**. Un espacio no separa (`A-1 B` → `A-1`). Solo comas (`,`): `Error: Reading path ,`, el programa termina **sin escribir** (código 3). Con al menos un elemento, el byte 57 (0x38) queda en 0. |
| Texto | conserva el BIN y avisa `Error: Reading X. Use default.` | **solo el primer byte en 0** | Copia exacta (`strcpy`): **sin agregar CR**, sin filtrar bytes, con los espacios finales. Más de 80 caracteres (contraseña, InfoText) o 70 (balizas): conserva y avisa. Los bytes después del NUL no se tocan. |

Orden de lectura:

1. DigipeaterCallsign, DigipeaterAlias, BeaconDestination, AuxDestination.
2. Beacon1Path, Beacon2Path, Beacon3Path, AuxPath, North, South, East y WestPath, BudList, UIDigiCall.
3. UIFloodCall, UITraceCall, PreemptCalls, PreemptAdd.
4. Los 28 números.
5. SysopPassword, InfoText y Beacon1–3Text.

El alias usa el mismo temporal que el indicativo, y por eso con valor vacío queda igual al indicativo.

## Respuestas a la auditoría

**1. Parámetro vacío, ausente, mal escrito o fuera de rango.**
- Vacío o ausente: ver la tabla anterior (estático).
- Mal escrito:
  - Si difiere, se ignora y queda el valor del BIN. Ejemplo: `PreeemptedDigipeat` del `UIDIGI.TXT` original no coincide con `PreemptedDigipeat`.
  - Si sobra un carácter al final (`Maxframes`), coincide y el valor leído empieza en ese carácter (`s = 2` → 0).
- Fuera de rango: se trunca a 8 o 16 bits, sin aviso.

**2. ¿El mismo TXT da configuraciones distintas según el BIN de partida?** Sí, en estos casos (estático):
- **Claves ausentes:** quedan los valores del BIN. Una clave omitida en el .TXT generado (contraseña, alias) también se conserva.
- **Indicativos vacíos o con SSID inválido:** el byte de SSID sale del BIN.
- **Rutas acortadas o vaciadas:** quedan los bytes de SSID de las entradas viejas. Con el perfil Full sobre UIDIGI.BIN y sobre UIGOLD.BIN la configuración decodificada es idéntica y la imagen difiere en **un byte** (0x0D6, el SSID que deja `TRACE7-7`). Lo comprueba un test. En el aire, ese byte no cambia nada (pregunta B).
- **Textos:** los bytes después del NUL quedan del BIN.
- **Fuera de 0x03B–0x4C4:** todo sale del BIN.

Para un .TXT completo generado por la app, la configuración que el firmware lee hasta el NUL o hasta el final de la lista no depende del BIN, salvo la contraseña y el alias si se dejan sin escribir.

**3. Qué conserva y qué sobrescribe.**
- Sobrescribe solo las claves presentes en el .TXT y nunca los bytes fuera de 0x03B–0x4C4.
- Conserva siempre las claves ausentes, los bytes de SSID de las entradas de ruta no usadas y los bytes posteriores al NUL de cada texto.
- Ver la tabla anterior para cada tipo.

**4. Máximo de alias en UIDigiCall.**
- 8: el campo tiene 57 bytes, 8 × 7 más 1. El manual 1.9b3 dice "up to 8".
- UIDGCFG32 descarta los que sobran **sin aviso** (estático). La app no deja escribir más de 8.

**6. ASCII, CRLF, comentarios y largos.**
- **Fin de línea:** CRLF y LF dan el mismo resultado (M12). CR solo no funciona.
- **Bytes:** solo ASCII. Un byte ≥ 0x80 deja el resultado indefinido, y Ctrl-Z corta el archivo.
- **Comentarios:** `//` y `/* */` solo en líneas propias, nunca al final de una línea con clave.
- **Largos:** textos de hasta 80 o 70 caracteres, y líneas de menos de 256.

**9. ¿Avisa o ignora?**
- **Avisa:** textos ausentes o demasiado largos, rutas con solo comas (y no escribe), firma distinta, indicativo igual al alias.
- **Ignora sin aviso:** claves desconocidas o mal escritas, claves repetidas, números fuera de rango o con basura, más de 8 elementos en una lista, indicativos de más de 6 caracteres y SSID > 15.

**10. Generar el BIN desde JavaScript.**
- `uidgcfg.js` reproduce el programa completo a partir del texto del .TXT y es **determinista**: la misma entrada da los mismos bytes, sin depender de la fecha ni del entorno.
- Las predicciones escritas a mano para los 18 casos de la matriz coinciden con la simulación (test).
- La comparación con el programa real se hizo el 2026-12-03: 18 de 18 casos idénticos ([MATRIZ.md](MATRIZ.md)). Las dudas del firmware (B y C) se respondieron en el aire el 2026-12-08. Desde la versión 1.4.0 la app permite descargar el BIN: [`binbuild.js`](../binbuild.js) parte del `UIDIGI.BIN` original, lo lleva a UIGOLD y controla el resultado. Reproduce los checksums de las EPROM probadas en el aire.

## Cambios en la app que salen de este análisis

- **Claves que ya no se escriben vacías.** `DigipeaterAlias`, `SysopPassword`, números e indicativos vacíos **no se escriben**; queda un comentario `// Clave: not set, the value stored in the .BIN is kept`. La versión 1.2.1 escribía `DigipeaterAlias =` y `SysopPassword =`. Con UIDGCFG32 eso copiaba el indicativo como alias y vaciaba la contraseña. Lo muestra el caso M17 con tu archivo LU9CNS-1.
- **Rutas y textos vacíos.** Se siguen escribiendo, porque vaciarlos es lo buscado.
- **Textos:** se rechaza `*/` además de `//` y `/*`, se quitan los espacios de los extremos, y ya no se prohíben los nombres de parámetros dentro del texto.
- **Vista previa del BIN:** ahora usa la simulación sobre el .TXT exacto que se descarga.
- **Importación:** avisa qué claves faltaban en el archivo importado.

## Preguntas abiertas

| # | Pregunta | Por qué importa | Cómo se responde |
|---|---|---|---|
| A | ¿El UIDGCFG de DOS (UIDG19B3.ZIP) lee igual? Está comprimido con PKLite y no se analizó. **Respondida en parte (2026-12-03, matriz en DOSBox):** sí, salvo que escribe en UITRACEOptions (0x346) el valor de UIFLOODOptions. Vacíos, comentarios, CR, Ctrl-Z y LF, igual que UIDGCFG32. Falta saber qué escribe en 0x346 si el archivo no trae UIFLOODOptions ([MATRIZ.md](MATRIZ.md)). | FAQ 1.2 (2000) dice que un valor vacío conserva el de fábrica. CHANGES 1.8b1 corrige que las rutas vacías tomaban el de fábrica. El UIDIGI.BIN de fábrica tiene CR al final de los textos y UIDGCFG32 no lo agrega. | Correr la matriz con `RUNDOS.BAT` en DOSBox y compararla en `tools/verify.html`. |
| B | ¿Dónde termina el firmware una ruta: en el primer byte 0, o mira también el byte de SSID? **Respondida (2026-12-08, en el aire): en el primer carácter 0; el byte de SSID que queda no se transmite.** Con UIDIGI.BIN (EPROM B) la ruta vaciada de la baliza 3 conserva el SSID 0x6E en 0x0D6 (resto de `TRACE7-7`) y la baliza salió igual que con UIGOLD.BIN: sin ningún digipeater en la ruta, según el FT3D y cuatro IGates. | Define si los bytes de SSID que quedan en una ruta vaciada se transmiten. N8DEU dice que con UIDIGI.BIN no se pueden dejar en blanco las rutas 2 y 3 ("artifacts"). UIGOLD.BIN tiene la entrada 1 en cero pero deja 0x60 en el SSID de la entrada 2. | Hecho. Probado con una ruta (Beacon3Path) y un firmware 1.9b3. Los "artifacts" de N8DEU no se reprodujeron con UIDGCFG32; su origen queda sin explicar (hipótesis: otra versión del configurador). La app sigue recomendando UIGOLD.BIN. |
| C | ¿El firmware necesita el CR final en los textos? **Respondida (2026-12-08, en el aire): no.** Sin CR, los textos de las tres balizas salieron completos y sin bytes de más, con las dos EPROM (aprs.fi y RAW DATA del FT3D). | Fábrica: con CR. UIDGCFG32: sin CR. | Hecho. |
| D | ¿Qué hace el firmware con una contraseña vacía? | La app ya no la escribe vacía. | Prueba con un TNC-2. |
