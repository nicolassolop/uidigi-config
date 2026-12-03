@echo off
rem Matriz de pruebas de uidigi-config: corre UIDGCFG32 sobre una copia de UIDIGI.BIN por cada caso.
rem Test matrix: runs UIDGCFG32 on a copy of UIDIGI.BIN for each case.
rem Necesita en esta carpeta / needs in this folder: UIDIGI.BIN (UIDG19B3.ZIP, sin modificar) y UIDGCFG32.EXE
rem Resultado / output: carpeta OUT32 con Mxx.BIN, Mxx.LOG y EXIT.TXT
setlocal enabledelayedexpansion
if not exist UIDIGI.BIN (echo Falta UIDIGI.BIN / UIDIGI.BIN missing & exit /b 1)
if not exist UIDGCFG32.EXE (echo Falta UIDGCFG32.EXE / UIDGCFG32.EXE missing & exit /b 1)
if not exist M01.TXT (echo Faltan los casos M01.TXT a M18.TXT de tests/matrix / M01.TXT-M18.TXT from tests/matrix missing & exit /b 1)
if not exist OUT32 mkdir OUT32
if exist OUT32\EXIT.TXT del OUT32\EXIT.TXT
for %%f in (M*.TXT) do (
  echo %%~nf
  copy /y UIDIGI.BIN OUT32\%%~nf.BIN >nul
  UIDGCFG32.EXE OUT32\%%~nf.BIN %%~nxf > OUT32\%%~nf.LOG 2>&1
  echo %%~nf !errorlevel!>> OUT32\EXIT.TXT
)
echo Listo / done: OUT32
