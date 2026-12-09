# Fuentes y en qué se contradicen

Fecha: 2026-12-02. Para cada fuente se indica la versión del firmware o del configurador a la que aplica. Las diferencias se clasifican así:

- **Documentado:** lo escribió el autor u otra fuente.
- **Observado:** alguien lo vio funcionando. Las observaciones propias son las ejecuciones de la matriz del 2026-12-03: UIDGCFG32 dio 18 de 18 idénticos a la simulación, y el UIDGCFG de DOS 14 de 18. Además, el 2026-12-08 hubo una prueba en el aire con un MFJ-1274 y UIDIGI 1.9b3 ([PRUEBA-EN-EL-AIRE.md](PRUEBA-EN-EL-AIRE.md#resultados-2026-12-08)).
- **Estático:** sale del desensamblado de UIDGCFG32.
- **Hipótesis:** pendiente de validar.

## Fuentes

| Id | Fuente | Fecha | Aplica a | Qué aporta | Cuidado |
|---|---|---|---|---|---|
| MAN | `UIDIGIE.DOC`, manual en inglés | encabezado "1.9 BETA 3 (20040101)" | firmware 1.9b3; comandos de consola | Parámetros, rangos, "up to 8", uso de `UIDGCFG X.BIN X.TXT` | Partes de 1.7: dice `UITRFL (n=0,1)` y remite a CHANGES para lo nuevo |
| TXT | `UIDIGI.TXT` de UIDG19B3.ZIP | 2004-01-09 | 1.9b3 | Claves y valores de ejemplo | Comentarios de UIFLOOD y UITRACE de 1.7; `PreeemptedDigipeat` mal escrita; no trae `DigipeaterEnable`; no es el origen del BIN de fábrica (M18) |
| BIN | `UIDIGI.BIN` de UIDG19B3.ZIP | 2004-01-09 | 1.9b3 | La imagen de referencia | Su configuración difiere del TXT en 17 campos. Sus textos terminan en CR. |
| CHG | `CHANGES.TXT` | 1.6 a 1.9b3 | cada versión indicada | Bits de UIFLOOD y UITRACE (1.8b6). Correcciones del UIDGCFG: alias < 6 caracteres, textos > 70 y rutas vacías que tomaban el valor de fábrica (1.8b1); `;` deja de ser comentario (1.8b2); `[` en textos; `UIOnly` no leído (1.8b9) | Describe el UIDGCFG de DOS de cada versión, no UIDGCFG32 |
| FAQ | `FAQ.TXT` | revisiones de 2000-06 a 2000-12 | UIDIGI 1.7/1.8 y UIDGCFG de esa época | "Un valor en blanco usa el de fábrica" (1.2) | Anterior a la corrección de CHG 1.8b1 para rutas |
| DOS | `UIDGCFG.EXE` de UIDG19B3.ZIP | 2004-01-09 | 1.9b3 | El configurador oficial | Comprimido con PKLite, no desensamblado. **Ejecutado con la matriz (2026-12-03):** igual a UIDGCFG32 salvo que escribe UIFLOODOptions también en UITRACEOptions. N8DEU ya lo había reportado |
| CFG32 | `UIDGCFG32.EXE`, paquete WA8LMF | compilado "Jun 20 2005" | 1.9b3 (firma `UIDIGI19`) | Análisis estático completo: [UIDGCFG32.md](UIDGCFG32.md). Matriz ejecutada: 18 de 18 idénticos a la simulación | Ejecutado solo en Windows con el BIN de fábrica. N8DEU lo llama "UIDFCFG32" y dice que corrige el error de Options |
| N8DEU | Página de configuración New-N | 2005 en adelante | 1.9b3 en el aire | Prioridad de UIDigiCall, trapping, offsets, UIGOLD.BIN, opciones 6 y 2, 255 y 1 | Observaciones de campo de una persona; no describe el código |
| N5IN | `Configuration-Source-File.txt` en el paquete WA8LMF | 2005 | 1.9b3, fill-in New-N | Valores de un digi real | Deja `UIFloodCall` vacío y usa UIFLOODOptions 4 |
| N5IN-DOC | Ron Stordahl N5IN, *Shoehorning the 'New n-N Paradigm' into UIDIGI v1.9 Beta 3*, versión 2.3: http://dxspots.com/FIX14439_UIDIGI-ROM.html (con `FIX14439_UIDIGI-ROM.ZIP`, archivos `UIDIGI_N.TXT` para N = 2, 3 y 4 y `Fill_In.txt`) | 2006-09-20 | 1.9b3, New-N (digi completo y fill-in) | **Confirma por su cuenta las direcciones 0x344 (UIFLOODOptions) y 0x346 (UITRACEOptions)** y el error del UIDGCFG de UIDG19B3.zip, que fuerza las dos Options a 4. Dice que la versión de DOS del 4 de octubre de 2005 o posterior, y UIDGCFG32, lo corrigen. Valores P 255, SL 1, U 30, `UIT WIDE`, listas de UID para atrapar rutas, y alias inventados (`ABCDEF`/`GHIJKL`) para desactivar UITRACE y UIFLOOD porque vacíos vuelven a `TRACE`/`WIDE` | Plan New-N de 2006: las rutas por estado (`SSn-N`) y el formato `W3,MNn` de la baliza ya casi no se usan. Propone BeaconDestination `APNU19-3`; un SSID en el destino tiene un significado de ruteo heredado en APRS, así que la app usa `APNU3B`. La versión corregida de DOS (grupo de Yahoo, ya cerrado) no se consiguió. Sus links a usna.navy.mil están caídos (el material está en aprs.org) |
| SYM, FREQ | aprs.org | 2021, 2019 | APRS, no UIDIGI | Overlay `L#`; objetos de repetidora directos cada 10 min | — |

**Copia preservada:** el paquete `UIDG19B3.ZIP` (fuentes MAN, TXT, BIN y DOS) está guardado sin modificar en [`firmware/UIDG19B3.ZIP`](../firmware/UIDG19B3.ZIP), SHA-256 `cd71e2ab1654d775abb4433f819f1dade933fd3a8792475a35999635c374d80e`. Los SHA-256 de cada archivo y las condiciones del autor están en [`firmware/LICENSE-UIDIGI.txt`](../firmware/LICENSE-UIDIGI.txt). UIDGCFG32.EXE (paquete WA8LMF) no se guarda: es de otro autor y sus condiciones no están verificadas.

## Diferencias entre fuentes

| Tema | Lo que dice cada fuente | Clase | Qué hace la app |
|---|---|---|---|
| Dónde se guarda UITRACEOptions | N8DEU: el UIDGCFG de DOS graba mal las Options. N5IN-DOC (2006): mismas direcciones 0x344 y 0x346; el UIDGCFG de UIDG19B3.zip fuerza las dos a 4, y la versión de DOS del 2005-10-04 lo corrige. CFG32 (estático y matriz): UIFLOOD en 0x344 y UITRACE en 0x346. DOS 1.9b3 (matriz): escribe el valor de UIFLOODOptions en 0x346. | Observado (tres fuentes independientes) | Recomienda UIDGCFG32 |
| Bits de UIFLOODOptions | TXT y MAN (1.7): 1 = deshabilita. CHG 1.8b6: 1 repite n-0, 2 inserta indicativo, 4 marca n-0, 8 sustituye. N8DEU: 6. N5IN y N5IN-DOC: 4. | Documentado; vale CHG para 1.9b3 | 6 (N8DEU) |
| Bits de UITRACEOptions | TXT y MAN: versión 1.7. CHG 1.8b6: 1 repite, 2 marca n-0, 4 sustituye. N8DEU: 2. | Documentado | 2 |
| Valor vacío | FAQ (2000): usa el de fábrica. CHG 1.8b1: una ruta vacía queda vacía. CFG32: depende del tipo (número → 0, ruta → caracteres en 0, texto → vacío, alias → copia el indicativo). | Documentado + observado con UIDGCFG32 y con el UIDGCFG de DOS 1.9b3 (matriz M03, M07, M08, M10). La regla del FAQ no vale para 1.9b3 | No escribe vacíos los tipos en los que vacío no significa "conservar" |
| Rutas 2 y 3 en blanco | N8DEU: con UIDIGI.BIN no se pueden dejar en blanco ("artifacts") y creó UIGOLD.BIN. CFG32: pone en 0 los caracteres y deja los bytes de SSID. UIGOLD: entrada 1 entera en 0, SSID 0x60 en la entrada 2. | Observado (N8DEU) + estático. **Prueba propia en el aire (2026-12-08):** con UIDGCFG32 y UIDIGI.BIN, la baliza 3 con ruta vaciada salió directa, igual que con UIGOLD.BIN; el SSID que queda no se transmite (pregunta B). Los "artifacts" de N8DEU no se reprodujeron. | Recomienda UIGOLD.BIN (evita depender del contenido del BIN); con UIDGCFG32, UIDIGI.BIN también funcionó |
| CR al final de los textos | BIN de fábrica: con CR. CFG32: no lo agrega. | Estático + observado con los dos configuradores (M07): ninguno lo agrega. **En el aire (2026-12-08):** sin CR, los textos salen completos y sin bytes de más (pregunta C). | No lo agrega |
| Identificación cada hora | En el aire (2026-12-08): `LU9CNS-1>UIDIGI:UIDIGI 1.9` al arrancar y después cada 3600 s. | Observado | Nada que configurar |
| Nombre de PreemptedDigipeat | TXT: `PreeemptedDigipeat`. CFG32 busca `PreemptedDigipeat` (la del TXT se ignora). | Estático | Escribe la correcta; al importar acepta las dos |
| DigipeaterEnable | No está en el TXT. CFG32 la lee (0x328). CHG: parámetro 9 de PARMS. | Estático + documentado | La escribe (1) |
| Orden UIDigiCall / UIFLOOD / UITRACE | Solo N8DEU: UIDigiCall primero. MAN no lo dice. | Observado (N8DEU) | Trapping en UIDigiCall |
| BeaconOffset | CHG 1.8b1: desfase del inicio. N8DEU: se suma al intervalo en cada ciclo. | Contradicción documental | Offsets en 0; resta 10 s por baliza |
| DuplicateSuppression | TXT 25, BIN 28, N8DEU 30 | Documentado | 30 |
| PPersistance y SlotTime | MAN y TXT: 64 y 10. N8DEU y N5IN: 255 y 1. | Documentado | 255 y 1 |
| Máximo de elementos en listas | MAN: 8. CFG32: ignora los que sobran sin aviso. | Documentado + estático | Máximo 8, validado |
| Comentarios | CHG 1.8b2: `;` deja de ser comentario (DOS). CFG32: solo `//` y `/* */`, y solo en líneas propias. | Documentado + estático | Comentarios solo en líneas propias |
| Contraseña | TXT: `defaultpassword`. BIN: cadena de ejemplo de 80 caracteres. | Documentado | No la escribe vacía; avisa que la del BIN es conocida |
| Local preempt (método 7) | MAN: eliminado en 1.9B1 | Documentado | PreemptedDigipeat 0–3 |
