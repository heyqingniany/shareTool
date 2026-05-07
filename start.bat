@echo off
chcp 65001 >nul
title ShareTool 启动器

echo.
echo  ╔══════════════════════════════════════╗
echo  ║       ShareTool 团队知识共享平台      ║
echo  ╚══════════════════════════════════════╝
echo.

:: 检查 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo  [错误] 未检测到 Node.js，请先安装 Node.js ^(https://nodejs.org^)
    pause
    exit /b 1
)

:: 检查依赖是否已安装
if not exist "server\node_modules" (
    echo  [初始化] 正在安装后端依赖...
    cd server && npm install && cd ..
    echo  [完成] 后端依赖安装完毕
    echo.
)

:: 检查前端是否已构建
if not exist "client\dist" (
    echo  [构建] 检测到前端未构建，开始构建...
    if not exist "client\node_modules" (
        echo  [初始化] 正在安装前端依赖...
        cd client && npm install && cd ..
    )
    cd client && npm run build && cd ..
    echo  [完成] 前端构建完毕
    echo.
)

:: 获取本机 IP
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R "IPv4"') do (
    set IP=%%a
    goto :found_ip
)
:found_ip
set IP=%IP: =%

echo  ✅ 服务启动中...
echo.
echo  本地访问: http://localhost:3001
echo  内网访问: http://%IP%:3001
echo  （将内网地址发给同事，他们用浏览器打开即可）
echo.
echo  按 Ctrl+C 停止服务
echo.

cd server && node index.js
