@echo off
chcp 65001 >nul
title 工作流看板系统启动器

echo ========================================
echo    工作流看板系统 - 启动程序
echo ========================================
echo.

:: 显示当前目录
echo 当前目录: %CD%
echo.

:: 检查 Python 是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Python，尝试使用 py 命令...
    py --version >nul 2>&1
    if errorlevel 1 (
        echo [错误] Python 未安装，请先安装 Python 3.7+
        echo 下载地址: https://www.python.org/downloads/
        echo.
        pause
        exit /b 1
    ) else (
        set PYTHON_CMD=py
        echo [成功] 使用 py 命令
    )
) else (
    set PYTHON_CMD=python
    echo [成功] 使用 python 命令
)

:: 显示 Python 版本
%PYTHON_CMD% --version
echo.

:: 检查 run.py 是否存在
if not exist run.py (
    echo [错误] 未找到 run.py 文件
    echo 请确保 run.py 在当前目录中
    echo.
    dir *.py
    echo.
    pause
    exit /b 1
)

:: 检查 app.py 是否存在
if not exist app.py (
    echo [警告] 未找到 app.py 文件
    echo 请确保 app.py 在当前目录中
    echo.
    pause
)

:: 运行启动程序
echo 正在启动工作流看板系统...
echo.
echo 按 Ctrl+C 可随时停止程序
echo.

%PYTHON_CMD% run.py

:: 如果程序异常退出
if errorlevel 1 (
    echo.
    echo [错误] 程序异常退出，错误代码: %errorlevel%
    echo 请检查上面的错误信息
)

echo.
pause