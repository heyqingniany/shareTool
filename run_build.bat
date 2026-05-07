@echo off
cd /d d:\shareTool\client
"D:\Program Files\nodejs\node.exe" "d:\shareTool\client\node_modules\vite\bin\vite.js" build > d:\shareTool\build_output.txt 2>&1
echo EXIT_CODE=%ERRORLEVEL% >> d:\shareTool\build_output.txt
