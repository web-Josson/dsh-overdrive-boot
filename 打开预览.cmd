@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=8791

where python >nul 2>nul
if errorlevel 1 (
  echo [!] 未检测到 python，改用 file:// 打开预览（第二爆那一下没有声音）。
  start "" "%~dp0preview\index.html"
  pause
  exit /b 0
)

start "dsh-overdrive-preview" /min cmd /c "python -m http.server %PORT% --bind 127.0.0.1"
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/preview/index.html"
echo 预览已打开：http://127.0.0.1:%PORT%/preview/index.html
echo 关掉那个最小化的命令行窗口即停止本地服务。
timeout /t 3 >nul
