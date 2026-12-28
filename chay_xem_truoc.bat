@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [1/2] Dang render lai cac the SVG...
call node profile/render.mjs
if errorlevel 1 (
  echo Loi khi render SVG. Nhan phim bat ky de thoat...
  pause >nul
  exit /b 1
)
echo [2/2] Dang mo trang xem truoc tai http://127.0.0.1:4321 ...
start "" http://127.0.0.1:4321
node profile/preview.mjs
pause
