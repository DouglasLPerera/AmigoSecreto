@echo off
chcp 65001 >nul
title Amigo Secreto
cd /d "%~dp0"
set "PY=python"
python -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul && goto jogar
set "PY=py"
py -c "import sys; sys.exit(sys.version_info < (3, 8))" >nul 2>nul && goto jogar
echo.
echo O jogo precisa do Python 3.8 ou mais novo.
echo Instale em https://www.python.org/downloads/ marcando "Add python.exe to PATH"
echo e abra este arquivo de novo.
echo.
pause
exit /b 1
:jogar
%PY% servidor.py
pause
