@echo off
title NUSA Sehati - Agen Chrome ASIK (Windows) ke VPS (nusa.unsmadiun.id)
echo ============================================================
echo   NUSA SEHATI - Agen Chrome ASIK (Windows - Mode Cepat)
echo   Silakan login dan isi CAPTCHA di jendela browser yang terbuka.
echo   Mode default: mengambil Excel Agregat + Slide Awal (data
echo   terbaru saja) dari 69 kategori Tatalaksana agar cepat.
echo   Gunakan flag --full-scan bila perlu tarik seluruh halaman.
echo ============================================================
echo.
if exist "%APPDATA%\Python\Python311\site-packages" (
  set PYTHONPATH=%APPDATA%\Python\Python311\site-packages
)
where python >nul 2>nul
if %errorlevel%==0 (
  python "%~dp0nusa-backend\scripts\asik_web_helper.py" --api-url https://nusa.unsmadiun.id/api/v1 --max-pages 1 %*
) else (
  py -3 "%~dp0nusa-backend\scripts\asik_web_helper.py" --api-url https://nusa.unsmadiun.id/api/v1 --max-pages 1 %*
)
echo.
pause
