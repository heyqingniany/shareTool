@echo off
:: 将 shareTool 注册为 Windows 开机自启任务
:: 请以"管理员身份"运行此脚本

set SCRIPT_DIR=%~dp0
set NODE_CMD=node
set START_JS=%SCRIPT_DIR%server\index.js

echo 正在注册开机自启任务...

schtasks /create /tn "ShareTool Server" /tr "cmd /c cd /d \"%SCRIPT_DIR%server\" && node index.js >> \"%SCRIPT_DIR%server\shareTool.log\" 2>&1" /sc onlogon /rl highest /f

if %errorlevel% == 0 (
    echo.
    echo ✅ 注册成功！
    echo 下次电脑开机登录后，ShareTool 会自动在后台启动。
    echo 日志文件：%SCRIPT_DIR%server\shareTool.log
) else (
    echo.
    echo ❌ 注册失败，请确认以"管理员身份"运行此脚本。
)

pause
