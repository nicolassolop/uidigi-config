# Matriz de pruebas del configurador

Sirve para validar, byte a byte, que la simulación ([`uidgcfg.js`](../uidgcfg.js)) hace lo mismo que `UIDGCFG32.EXE`. También sirve para medir en qué difiere el `UIDGCFG.EXE` de DOS.

**Estado:** las predicciones se escribieron a mano a partir del desensamblado y coinciden con la simulación en los 18 casos (test automático).

**Resultado con el programa real (2026-12-03):** `UIDGCFG32.EXE` en Windows, sobre el `UIDIGI.BIN` de fábrica (SHA-256 verificado). **18 de 18 idénticos** en imagen, mensajes de consola y código de salida, incluido M11 (código 3, no escribe). Informe: [verificacion/UIDGCFG32-2026-12-03.json](verificacion/UIDGCFG32-2026-12-03.json). 

**Resultado con el UIDGCFG de DOS (2026-12-03):** `UIDGCFG.EXE` de UIDG19B3.ZIP (11 492 bytes) en DOSBox, sobre el mismo BIN. **14 de 18 idénticos a UIDGCFG32.** M12, M16, M17 y M18 difieren en un solo byte, 0x346 (UITRACEOptions): **el programa de DOS escribe ahí el valor de UIFLOODOptions** (6 en vez de 2 en M12, M16 y M17; 1 en vez de 0 en M18). Los otros 14 casos no tienen líneas de Options. La consola difiere en todos porque es otro programa, y el código de salida no se registra. Informe: [verificacion/UIDGCFG-DOS-2026-12-03.json](verificacion/UIDGCFG-DOS-2026-12-03.json).

Lo que confirma para el UIDGCFG de DOS 1.9b3: trata igual que UIDGCFG32 los valores vacíos (M03, M07, M08, M09, M10), los comentarios (M02, M06), Ctrl-Z, las líneas largas, LF y la ruta con solo comas (M11, no escribe). Tampoco agrega CR a los textos (M07). **No sirve para el perfil que genera la app:** UITRACEOptions quedaría con el valor de UIFLOODOptions. Coincide con lo que reportó N8DEU.

Antes de esa ejecución, la app no ofrece descargar el BIN.

## Casos

Archivos en [`tests/matrix/`](../tests/matrix/). Definición y predicciones en [`tests/matrix.js`](../tests/matrix.js). Todos se aplican a una copia del `UIDIGI.BIN` de fábrica (SHA-256 `7303781833caf215…`).

| Caso | Qué prueba | Predicción principal |
|---|---|---|
| M01 | Archivo vacío | No cambia ningún byte; 5 avisos "Use default" (textos) |
| M02 | `//`, bloque `/* */` y `/* … */` en una sola línea | Las claves dentro de comentarios se ignoran. El comentario de una sola línea descarta también la línea siguiente. |
| M03 | Números vacíos, fuera de rango y con basura | TxDelay 0, FullDuplex 44, PPersistance 4464, SlotTime 65535, Frack 12, Maxframe 0, Retry 0, RespTime 42, LinkCheck 7, AuxRate 1 |
| M04 | Mayúsculas, sangría, sin `=`, un carácter de más, mal escritos | TxDelay 9, Frack 7, Maxframe 0 (de `Maxframes`), Retry 0 (de `RetryX`), SlotTime 20; `PreeemptedDigipeat` y `PPersist` se ignoran; UIDigiCall y UIDIGICallSubstitution no se mezclan |
| M05 | Clave repetida | Gana la primera |
| M06 | Comentario al final de la línea | Esa línea se ignora; `/*` al final descarta las siguientes hasta `*/` |
| M07 | Textos vacíos, largos, con espacios, con `//` | Vacío: primer byte en 0. 71 caracteres: se conserva y avisa. Los espacios finales se copian. `a//b` después de otra `/` se copia. |
| M08 | `DigipeaterAlias =` vacío | Alias = `LU9CNS`, con aviso de que es igual al indicativo |
| M09 | Indicativos vacíos, SSID 16, 8 caracteres, minúsculas | Bytes de SSID exactos en 0x049, 0x056, 0x05D, 0x29E y 0x2A5 |
| M10 | Rutas vacías, 9 elementos, separador espacio, elemento vacío | Quedan los SSID 0x60 en 0x09D y 0x0A4; se cortan en 8; `A-1 B` → `A-1`; `,,` se salta |
| M11 | Ruta con solo `,` | `Error: Reading path ,` y código 3: **no escribe** |
| M12 | El perfil de M16 con LF en vez de CRLF | Idéntico a M16 |
| M13 | Ctrl-Z en el medio | Lo que sigue se ignora |
| M14 | Línea de 264 caracteres | Los últimos 9 se leen como otra línea (`Frack = 2`) |
| M15 | Última línea sin salto | Se lee igual |
| M16 | Perfil Full LU9CNS-1 generado por la versión 1.3 | Todos los valores pedidos; alias y contraseña conservados; SSID sobrantes en 0x0A4 y 0x0D6 |
| M17 | Tu archivo LU9CNS-1 de la versión 1.2.1 | Alias `LU9CNS` con aviso; contraseña vacía (primer byte 0) |
| M18 | El `UIDIGI.TXT` original sobre el `UIDIGI.BIN` de fábrica | Cambian 17 campos: el BIN de fábrica no salió de ese TXT. `PreeemptedDigipeat` se ignora y el alias `UIDIGI` provoca el aviso. |

Además, los tests automáticos comprueban:
- Cada escenario de la app sobre UIDIGI.BIN y UIGOLD.BIN deja exactamente los valores pedidos, no toca nada fuera de 0x03B–0x4C4 y es idempotente.
- El mismo .TXT sobre los dos BIN da la misma configuración y difiere en un solo byte (0x0D6).
- Vaciar las rutas 2 y 3 de UIDIGI.BIN da UIGOLD.BIN salvo dos bytes de SSID (0x09D y 0x0D6).

## Cómo correrla en Windows

No se redistribuye ningún programa ni firmware: se usan tus copias.

1. Copiá a una carpeta:
   - los archivos de `tests/matrix/` (M01–M18 y los `.BAT`). Sin los `Mxx.TXT`, `RUN32.BAT` no tiene casos que correr. Para bajarlos todos, en PowerShell, desde esa carpeta:

     ```powershell
     $u="https://raw.githubusercontent.com/nicolassolop/uidigi-config/main/tests/matrix"; 1..18 | % { $n="M{0:D2}.TXT" -f $_; Invoke-WebRequest "$u/$n" -OutFile $n }; "RUN32.BAT","RUNDOS.BAT" | % { Invoke-WebRequest "$u/$_" -OutFile $_ }; if (!(Test-Path M01.TXT)) { New-Item M01.TXT -ItemType File }
     ```

     Bajalos así o con "Download raw file". No los copies y pegues: M12 usa LF y M13 tiene un Ctrl-Z, y el portapapeles los altera.
   - `UIDIGI.BIN` **sin modificar** de `UIDG19B3.ZIP`;
   - `UIDGCFG32.EXE`.
2. Ejecutá `RUN32.BAT`. Crea la carpeta `OUT32` con, para cada caso:
   - `Mxx.BIN`: la copia procesada;
   - `Mxx.LOG`: lo que imprimió el programa;
   - `EXIT.TXT`: los códigos de salida.

   El BAT trabaja sobre copias, porque UIDGCFG32 modifica el BIN que recibe.
3. Abrí [`tools/verify.html`](../tools/verify.html), en el sitio o en una copia local:
   - elegí el `UIDIGI.BIN` sin modificar;
   - después, todos los archivos de `OUT32`.

   La página compara cada BIN con la simulación byte a byte, compara la consola y el código de salida, y arma un informe con las diferencias y los hashes, sin los archivos.
4. Para el UIDGCFG de DOS:
   - en DOSBox, copiá `UIDGCFG.EXE` a la misma carpeta y ejecutá `RUNDOS.BAT`;
   - después cargá la carpeta `OUTDOS` en la misma página.

   Las diferencias con UIDGCFG32 responden la pregunta A de [UIDGCFG32.md](UIDGCFG32.md). Resultado de 2026-12-03: arriba, en **Estado**.

Cómo leer el resultado:
- **Todos idénticos:** las reglas pasan de "estático" a "observado" y se puede evaluar habilitar la descarga del BIN.
- **Alguna diferencia:** el informe dice qué offset y qué campo. Se corrige la simulación y se agrega el caso a la matriz.
