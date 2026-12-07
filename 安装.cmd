@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ============================================
echo   dsh-overdrive-boot  安装脚本
echo ============================================

if defined DSH_HOME (set "HOMEDIR=%DSH_HOME%") else (set "HOMEDIR=%USERPROFILE%\.dsh")
echo   DSH_HOME = %HOMEDIR%
echo   profile  = %HOMEDIR%\profiles\desktop
echo.

where dsh >nul 2>nul
if errorlevel 1 (
  echo [x] 找不到 dsh 命令。先执行： npm i -g @deepseek-ai/dsh
  pause
  exit /b 1
)

echo [!] 桌面端的 desktop profile 被 Electron 加锁，安装前请完全退出桌面端（含托盘图标）。
pause

set "PLUGIN_DIR=%~dp0"
set "PLUGIN_DIR=%PLUGIN_DIR:~0,-1%"
dsh plugin --profile desktop add link:"%PLUGIN_DIR%"
if errorlevel 1 (
  echo.
  echo [x] 安装失败。若提示 desktop 由 Electron 独占，请在 DSH 会话里让内置 plugin_manager 安装。
  pause
  exit /b 1
)

echo.
echo [ok] 已装进 desktop profile。重新打开桌面端，设置页会出现「开机动画」。
pause
