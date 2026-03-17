from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
import json
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)

# 数据文件路径
DATA_FILE = os.path.join('data', 'workflow_data.json')
CONFIG_FILE = os.path.join('data', 'config.json')

# 确保data目录存在
os.makedirs('data', exist_ok=True)

# 默认数据结构（保持不变）
DEFAULT_DATA = {
    "last_update": "",
    "overall_progress": 0,
    "positions": [
        # ... 岗位数据保持不变
    ]
}

# 默认配置
DEFAULT_CONFIG = {
    "site_title": "团队工作流看板",
    "current_theme": "default",
    "font_size": {
        # 岗位相关设置
        "task_name": 14,
        "engineer_name": 16,
        "progress_value": 14,
        "status_text": 12,
        "section_title": 18,
        
        # 计时器相关设置
        "timer_display": 48,
        
        # 进度条相关设置
        "circle_percent": 24,        # 圆形进度内的百分比数值大小
        "progress_stats": 12,         # 进度统计信息文字大小
        "progress_label": 10,         # 进度标签文字大小
        "progress_bar_height": 16      # 进度条高度
    },
    "timer_config": {
        "total_minutes": 60,
        "warning_minutes": 10,
        "is_running": False,
        "remaining_seconds": 3600,
        "paused_remaining": None
    },
    "available_themes": [
        # ... 主题配置保持不变
    ]
}

# 数据加载和保存函数保持不变
def load_data():
    """加载工作流数据"""
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            return DEFAULT_DATA.copy()
    return DEFAULT_DATA.copy()

def save_data(data):
    """保存工作流数据"""
    data['last_update'] = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    
    # 计算总体进度
    total_tasks = 0
    completed_tasks = 0
    for position in data['positions']:
        for task in position['tasks']:
            total_tasks += 1
            if task['completed']:
                completed_tasks += 1
    
    data['overall_progress'] = round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0)
    
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def load_config():
    """加载配置"""
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            return DEFAULT_CONFIG.copy()
    return DEFAULT_CONFIG.copy()

def save_config(config):
    """保存配置"""
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(config, f, ensure_ascii=False, indent=2)

@app.route('/')
def index():
    """主看板页面"""
    config = load_config()
    return render_template('index.html', 
                         site_title=config['site_title'], 
                         theme=config['current_theme'],
                         font_sizes=config['font_size'])

# 其余路由保持不变
@app.route('/client')
def client():
    """岗位客户端页面"""
    config = load_config()
    return render_template('client.html', theme=config['current_theme'])

@app.route('/admin')
def admin():
    """管理后台页面"""
    return render_template('admin.html')

@app.route('/api/data', methods=['GET'])
def get_data():
    """获取所有工作流数据"""
    return jsonify(load_data())

@app.route('/api/data', methods=['POST'])
def update_data():
    """更新所有工作流数据"""
    data = request.json
    save_data(data)
    return jsonify({"success": True})

@app.route('/api/config', methods=['GET'])
def get_config():
    """获取配置"""
    return jsonify(load_config())

@app.route('/api/config/title', methods=['POST'])
def update_title():
    """更新网站标题"""
    config = load_config()
    data = request.json
    config['site_title'] = data.get('title', '团队工作流看板')
    save_config(config)
    return jsonify({"success": True})

@app.route('/api/config/theme', methods=['POST'])
def update_theme():
    """更新主题"""
    config = load_config()
    data = request.json
    theme_id = data.get('theme_id')
    
    theme_exists = any(t['id'] == theme_id for t in config['available_themes'])
    if theme_exists:
        config['current_theme'] = theme_id
        save_config(config)
        return jsonify({"success": True})
    
    return jsonify({"success": False, "error": "Theme not found"}), 400

@app.route('/api/config/font-size', methods=['POST'])
def update_font_size():
    """更新字体大小设置"""
    config = load_config()
    font_sizes = request.json
    
    if 'font_size' not in config:
        config['font_size'] = {}
    
    config['font_size'].update(font_sizes)
    save_config(config)
    return jsonify({"success": True})

@app.route('/api/config/timer', methods=['POST'])
def update_timer_config():
    """更新计时器基本配置"""
    config = load_config()
    data = request.json
    
    if 'timer_config' not in config:
        config['timer_config'] = {}
    
    config['timer_config']['total_minutes'] = data.get('total_minutes', 60)
    config['timer_config']['warning_minutes'] = data.get('warning_minutes', 10)
    
    save_config(config)
    return jsonify({"success": True})

@app.route('/api/timer/<action>', methods=['POST'])
def control_timer(action):
    """控制计时器"""
    config = load_config()
    timer = config.get('timer_config', {})
    
    if action == 'start':
        if not timer.get('is_running'):
            if timer.get('paused_remaining') is not None:
                timer['remaining_seconds'] = timer['paused_remaining']
                timer['paused_remaining'] = None
            else:
                timer['remaining_seconds'] = timer['total_minutes'] * 60
            
            timer['is_running'] = True
    
    elif action == 'pause':
        if timer.get('is_running'):
            timer['is_running'] = False
            timer['paused_remaining'] = timer['remaining_seconds']
    
    elif action == 'stop':
        timer['is_running'] = False
        timer['remaining_seconds'] = timer['total_minutes'] * 60
        timer['paused_remaining'] = None
    
    elif action == 'reset':
        timer['is_running'] = False
        timer['remaining_seconds'] = timer['total_minutes'] * 60
        timer['paused_remaining'] = None
    
    config['timer_config'] = timer
    save_config(config)
    
    return jsonify({"success": True, "config": timer})

# 岗位相关路由保持不变
@app.route('/api/position/<int:position_id>', methods=['GET'])
def get_position(position_id):
    """获取特定岗位数据"""
    data = load_data()
    position = next((p for p in data['positions'] if p['id'] == position_id), None)
    if position:
        return jsonify(position)
    return jsonify({"error": "Position not found"}), 404

@app.route('/api/position/<int:position_id>', methods=['POST'])
def update_position(position_id):
    """更新岗位数据"""
    data = load_data()
    position_index = next((i for i, p in enumerate(data['positions']) if p['id'] == position_id), None)
    
    if position_index is None:
        return jsonify({"error": "Position not found"}), 404
    
    updated_position = request.json
    data['positions'][position_index] = updated_position
    data['positions'][position_index]['id'] = position_id
    
    save_data(data)
    return jsonify({"success": True, "data": data['positions'][position_index]})

@app.route('/api/position/<int:position_id>/task/<int:task_id>', methods=['POST'])
def update_task(position_id, task_id):
    """更新任务状态"""
    data = load_data()
    position = next((p for p in data['positions'] if p['id'] == position_id), None)
    
    if not position:
        return jsonify({"error": "Position not found"}), 404
    
    task = next((t for t in position['tasks'] if t['id'] == task_id), None)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    
    task_update = request.json
    task['completed'] = task_update.get('completed', task['completed'])
    if 'description' in task_update:
        task['description'] = task_update['description']
    
    save_data(data)
    return jsonify({"success": True, "task": task})

if __name__ == '__main__':
    # 初始化数据文件
    if not os.path.exists(DATA_FILE):
        save_data(DEFAULT_DATA.copy())
    if not os.path.exists(CONFIG_FILE):
        save_config(DEFAULT_CONFIG.copy())
    
    app.run(debug=True, host='0.0.0.0', port=5000)