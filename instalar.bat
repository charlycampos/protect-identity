@echo off
setlocal

set "ROOT=%~dp0"
set "BACK=%ROOT%backend"
set "FRONT=%ROOT%frontend"
set "ENV_NAME=protect_identity"

echo.
echo ============================================
echo    PROTECT IDENTITY - Instalacion
echo    Ejecutar desde: Anaconda Prompt
echo ============================================
echo.

REM Verificar que conda esta disponible
where conda > nul 2>&1
if errorlevel 1 (
    echo ERROR: No se encontro conda.
    echo Abre este archivo desde Anaconda Prompt.
    pause
    exit /b 1
)

echo [1/3] Creando entorno conda "%ENV_NAME%"...
call conda create -n %ENV_NAME% python=3.10 -y
if errorlevel 1 (
    echo ERROR al crear el entorno conda.
    pause
    exit /b 1
)
echo OK

echo.
echo [2/3] Instalando dependencias Python...
call conda activate %ENV_NAME%
pip install -r "%BACK%\requirements.txt"
if errorlevel 1 (
    echo ERROR al instalar dependencias Python.
    pause
    exit /b 1
)
echo OK

echo.
echo [3/3] Instalando dependencias del frontend...
cd /d "%FRONT%"
npm install
if errorlevel 1 (
    echo ERROR: Fallo npm install.
    echo Verifica que tienes Node.js 18+ instalado.
    pause
    exit /b 1
)
cd /d "%ROOT%"
echo OK

echo.
echo ============================================
echo    Instalacion completada
echo ============================================
echo.
echo Ahora ejecuta iniciar.bat (desde Anaconda Prompt)
echo.
pause
endlocal
