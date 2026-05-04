@echo off
setlocal

set "ROOT=%~dp0"
set "BACK=%ROOT%backend"
set "FRONT=%ROOT%frontend"
set "ENV_NAME=protect_identity"

echo.
echo ============================================
echo    PROTECT IDENTITY - Iniciando sistema
echo    Ejecutar desde: Anaconda Prompt
echo ============================================
echo.

REM Verificar conda
where conda > nul 2>&1
if errorlevel 1 (
    echo ERROR: No se encontro conda.
    echo Abre este archivo desde Anaconda Prompt.
    pause
    exit /b 1
)

REM Verificar que el entorno existe
call conda activate %ENV_NAME% > nul 2>&1
if errorlevel 1 (
    echo ERROR: No se encontro el entorno "%ENV_NAME%".
    echo Ejecuta primero: instalar.bat
    pause
    exit /b 1
)

echo Abriendo backend y frontend en ventanas separadas...
echo.

start "Backend - Protect Identity" cmd /k "call conda activate %ENV_NAME% && cd /d "%BACK%" && echo Backend listo en http://localhost:8000 && uvicorn main:app --reload --port 8000"

timeout /t 2 /nobreak > nul

start "Frontend - Protect Identity" cmd /k "cd /d "%FRONT%" && npm run dev"

echo  Backend:  http://localhost:8000
echo  Frontend: http://localhost:5173
echo.
echo  El navegador se abrira automaticamente.
echo  Para cerrar: cierra las dos ventanas negras.
echo.
pause
endlocal
