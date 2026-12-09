@echo off
title NUSA Sehati - Agen Chrome ASIK ke VPS (nusa.unsmadiun.id)
echo ============================================================
echo   NUSA SEHATI - Agen Chrome ASIK (Sync ke VPS MySQL)
echo   Silakan login dan isi CAPTCHA di jendela browser yang terbuka.
echo   Setelah selesai, Excel dan 69 kategori Tatalaksana otomatis
echo   dikirim ke https://nusa.unsmadiun.id
echo ============================================================
echo.
set PYTHONPATH=%APPDATA%\Python\Python311\site-packages
python "%~dp0nusa-backend\scripts\asik_web_helper.py" --api-url https://nusa.unsmadiun.id/api/v1
echo.
pause
