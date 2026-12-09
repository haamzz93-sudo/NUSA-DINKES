@echo off
set "BAT_PATH=%~dp0Sync-ASIK-ke-VPS.bat"
reg add "HKCU\Software\Classes\nusa-asik" /ve /d "URL:NUSA ASIK Agent Protocol" /f
reg add "HKCU\Software\Classes\nusa-asik" /v "URL Protocol" /d "" /f
reg add "HKCU\Software\Classes\nusa-asik\shell\open\command" /ve /d "\"%BAT_PATH%\"" /f
echo.
echo Berhasil mendaftarkan protokol nusa-asik:// di Windows!
echo Sekarang klik tombol "Agen Chrome ASIK" di https://nusa.unsmadiun.id/satusehat akan langsung membuka agen di laptop ini.
echo.
pause
