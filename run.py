#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
工作流看板系统 - 一键启动程序
功能：
1. 检测 Python 环境
2. 检查依赖是否安装
3. 自动安装缺失的依赖
4. 启动 Flask 应用
5. 在浏览器中自动打开看板页面
"""

import os
import sys
import subprocess
import webbrowser
import time
import socket
import platform
from pathlib import Path

class WorkflowBoardLauncher:
    """工作流看板启动器"""
    
    def __init__(self):
        self.system = platform.system()
        self.python_cmd = self._get_python_cmd()
        self.pip_cmd = self._get_pip_cmd()
        self.host = '127.0.0.1'
        self.port = 5000
        self.base_dir = Path(__file__).parent.absolute()
        
        # 颜色代码（仅支持 Linux/Mac）
        if self.system != 'Windows':
            self.GREEN = '\033[92m'
            self.YELLOW = '\033[93m'
            self.RED = '\033[91m'
            self.BLUE = '\033[94m'
            self.RESET = '\033[0m'
            self.BOLD = '\033[1m'
        else:
            # Windows 不支持 ANSI 颜色，使用空字符串
            self.GREEN = self.YELLOW = self.RED = self.BLUE = self.BOLD = self.RESET = ''
    
    def _get_python_cmd(self):
        """获取 Python 命令"""
        if self.system == "Windows":
            # Windows 下尝试多个可能的 Python 命令
            for cmd in ['python', 'py -3', 'python3']:
                try:
                    subprocess.run(f"{cmd} --version", shell=True, 
                                 capture_output=True, check=True)
                    return cmd
                except:
                    continue
            return 'python'
        return 'python3'
    
    def _get_pip_cmd(self):
        """获取 pip 命令"""
        if self.system == "Windows":
            for cmd in ['pip', 'pip3']:
                try:
                    subprocess.run(f"{cmd} --version", shell=True, 
                                 capture_output=True, check=True)
                    return cmd
                except:
                    continue
            return 'pip'
        return 'pip3'
    
    def print_header(self):
        """打印标题"""
        print(f"\n{self.BLUE}{self.BOLD}{'='*60}{self.RESET}")
        print(f"{self.BLUE}{self.BOLD}   工作流看板系统 - 一键启动程序{self.RESET}")
        print(f"{self.BLUE}{self.BOLD}{'='*60}{self.RESET}\n")
    
    def print_success(self, text):
        """打印成功信息"""
        print(f"{self.GREEN}✅ {text}{self.RESET}")
    
    def print_error(self, text):
        """打印错误信息"""
        print(f"{self.RED}❌ {text}{self.RESET}")
    
    def print_warning(self, text):
        """打印警告信息"""
        print(f"{self.YELLOW}⚠️  {text}{self.RESET}")
    
    def print_info(self, text):
        """打印信息"""
        print(f"{self.BLUE}📌 {text}{self.RESET}")
    
    def print_step(self, text):
        """打印步骤"""
        print(f"{self.BOLD}➜ {text}{self.RESET}")
    
    def check_python(self):
        """检查 Python 版本"""
        self.print_step("检查 Python 环境...")
        
        try:
            result = subprocess.run(f"{self.python_cmd} --version", 
                                   shell=True, capture_output=True, text=True)
            if result.returncode == 0:
                version = result.stdout.strip() or result.stderr.strip()
                self.print_success(f"Python: {version}")
                
                # 检查版本是否 >= 3.7
                version_str = version.split()[1] if ' ' in version else version
                major, minor = map(int, version_str.split('.')[:2])
                if major == 3 and minor >= 7:
                    return True
                else:
                    self.print_error(f"需要 Python 3.7 或更高版本 (当前: {version_str})")
                    return False
            else:
                self.print_error("Python 未安装")
                return False
        except Exception as e:
            self.print_error(f"Python 检查失败: {e}")
            return False
    
    def check_dependencies(self):
        """检查并安装依赖"""
        self.print_step("检查项目依赖...")
        
        # 检查 requirements.txt
        req_file = self.base_dir / 'requirements.txt'
        if not req_file.exists():
            self.print_warning("未找到 requirements.txt，将使用默认依赖")
            dependencies = ['flask==2.3.3', 'flask-cors==4.0.0']
        else:
            with open(req_file, 'r', encoding='utf-8') as f:
                dependencies = [line.strip() for line in f if line.strip() and not line.startswith('#')]
        
        # 检查每个依赖
        missing_deps = []
        for dep in dependencies:
            package = dep.split('==')[0] if '==' in dep else dep
            try:
                subprocess.run(f"{self.python_cmd} -c \"import {package}\"", 
                             shell=True, capture_output=True, check=True)
                self.print_success(f"✓ {dep}")
            except:
                missing_deps.append(dep)
                self.print_warning(f"✗ {dep} (未安装)")
        
        # 安装缺失的依赖
        if missing_deps:
            print()
            self.print_info("正在安装缺失的依赖...")
            
            # 先升级 pip
            self.print_step("升级 pip...")
            subprocess.run(f"{self.python_cmd} -m pip install --upgrade pip", 
                         shell=True)
            
            # 安装依赖
            for dep in missing_deps:
                self.print_info(f"安装 {dep}...")
                result = subprocess.run(
                    f"{self.python_cmd} -m pip install {dep}", 
                    shell=True, capture_output=True, text=True
                )
                if result.returncode == 0:
                    self.print_success(f"{dep} 安装成功")
                else:
                    self.print_error(f"{dep} 安装失败")
                    print(result.stderr)
                    return False
        
        print()
        self.print_success("所有依赖检查完成")
        return True
    
    def check_port(self):
        """检查端口是否可用"""
        self.print_step(f"检查端口 {self.port} 是否可用...")
        
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            result = sock.connect_ex((self.host, self.port))
            sock.close()
            
            if result != 0:
                self.print_success(f"端口 {self.port} 可用")
                return True
            else:
                self.print_warning(f"端口 {self.port} 已被占用")
                # 尝试找可用端口
                for port in range(self.port + 1, self.port + 10):
                    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                    result = sock.connect_ex((self.host, port))
                    sock.close()
                    if result != 0:
                        self.port = port
                        self.print_success(f"将使用端口 {self.port}")
                        return True
                return False
        except:
            return True
    
    def open_browser(self):
        """打开浏览器"""
        time.sleep(2)  # 等待服务器启动
        url = f"http://{self.host}:{self.port}"
        self.print_step(f"正在打开浏览器: {url}")
        
        try:
            webbrowser.open(url)
            self.print_success("浏览器已打开")
        except:
            self.print_warning("无法自动打开浏览器，请手动访问")
    
    def start_server(self):
        """启动 Flask 服务器"""
        self.print_step("启动 Flask 应用...")
        
        # 检查 app.py 是否存在
        app_file = self.base_dir / 'app.py'
        if not app_file.exists():
            self.print_error("未找到 app.py 文件")
            return False
        
        # 构建启动命令
        cmd = f"{self.python_cmd} app.py"
        
        print(f"\n{self.GREEN}{self.BOLD}服务器启动中...{self.RESET}")
        print(f"{self.BLUE}访问地址: http://{self.host}:{self.port}{self.RESET}")
        print(f"{self.YELLOW}按 Ctrl+C 停止服务器{self.RESET}\n")
        print("-" * 60)
        
        try:
            # 在新线程中打开浏览器
            import threading
            browser_thread = threading.Thread(target=self.open_browser)
            browser_thread.daemon = True
            browser_thread.start()
            
            # 启动服务器
            os.environ['FLASK_ENV'] = 'development'
            os.environ['FLASK_APP'] = 'app.py'
            
            # 使用 subprocess 运行
            subprocess.run(cmd, shell=True)
            
        except KeyboardInterrupt:
            print(f"\n{self.YELLOW}服务器已停止{self.RESET}")
        except Exception as e:
            self.print_error(f"启动失败: {e}")
            return False
        
        return True
    
    def show_summary(self):
        """显示系统摘要"""
        print(f"\n{self.BLUE}{self.BOLD}{'='*60}{self.RESET}")
        print(f"{self.BLUE}{self.BOLD}   系统信息{self.RESET}")
        print(f"{self.BLUE}{self.BOLD}{'='*60}{self.RESET}")
        
        print(f"\n{self.BOLD}项目路径:{self.RESET} {self.base_dir}")
        print(f"{self.BOLD}操作系统:{self.RESET} {self.system}")
        print(f"{self.BOLD}Python命令:{self.RESET} {self.python_cmd}")
        print(f"{self.BOLD}Pip命令:{self.RESET} {self.pip_cmd}")
        print(f"{self.BOLD}服务器地址:{self.RESET} http://{self.host}:{self.port}")
        
        print(f"\n{self.BOLD}可用页面:{self.RESET}")
        print(f"  🌐 主看板: http://{self.host}:{self.port}/")
        print(f"  🌐 客户端: http://{self.host}:{self.port}/client")
        print(f"  🌐 管理后台: http://{self.host}:{self.port}/admin")
        
        print(f"\n{self.YELLOW}提示: 可以在管理后台修改标题、主题、字体大小等配置{self.RESET}")
        print()
    
    def run(self):
        """主运行函数"""
        self.print_header()
        self.show_summary()
        
        # 检查 Python
        if not self.check_python():
            input("\n按 Enter 键退出...")
            return
        
        print()
        
        # 检查依赖
        if not self.check_dependencies():
            input("\n按 Enter 键退出...")
            return
        
        print()
        
        # 检查端口
        if not self.check_port():
            self.print_error("无法找到可用端口")
            input("\n按 Enter 键退出...")
            return
        
        print()
        
        # 启动服务器
        self.start_server()

def create_shortcuts():
    """创建快捷方式（Windows）"""
    if platform.system() == 'Windows':
        try:
            # 创建启动脚本
            with open('start.bat', 'w') as f:
                f.write('@echo off\n')
                f.write('chcp 65001 >nul\n')
                f.write('python run.py\n')
                f.write('pause\n')
            print("✅ 已创建启动脚本: start.bat")
            
            # 创建快速启动脚本（无控制台窗口）
            with open('start_quiet.vbs', 'w') as f:
                f.write('CreateObject("Wscript.Shell").Run "start.bat", 0, False\n')
            print("✅ 已创建后台启动脚本: start_quiet.vbs")
            
        except:
            pass

if __name__ == '__main__':
    launcher = WorkflowBoardLauncher()
    
    # 如果是第一次运行，创建快捷方式
    if not os.path.exists('start.bat') and platform.system() == 'Windows':
        create_shortcuts()
    
    # 运行主程序
    launcher.run()