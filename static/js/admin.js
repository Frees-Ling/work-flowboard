// 管理后台逻辑
let config = null;
let workflowData = null;
let currentEditPosition = null;

document.addEventListener('DOMContentLoaded', function() {
    loadData();
    initTabs();
});

// 初始化选项卡
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });
}

// 加载所有数据
function loadData() {
    // 加载配置
    fetch('/api/config')
        .then(response => response.json())
        .then(data => {
            config = data;
            displayConfig(data);
            // 字体设置中包含所有文字大小配置
            displayFontSettings(data.font_size || getDefaultFontSizes());
        })
        .catch(error => {
            console.error('Error loading config:', error);
            showAlert('加载配置失败', 'error');
        });
    
    // 加载工作流数据
    fetch('/api/data')
        .then(response => response.json())
        .then(data => {
            workflowData = data;
            displayPositions(data.positions);
        })
        .catch(error => {
            console.error('Error loading workflow data:', error);
            showAlert('加载岗位数据失败', 'error');
        });
    
    // 加载计时器配置
    loadTimerConfig();
}

// 获取默认字体大小
function getDefaultFontSizes() {
    return {
        // 岗位相关设置
        task_name: 14,
        engineer_name: 16,
        progress_value: 14,
        status_text: 12,
        section_title: 18,
        
        // 计时器相关设置
        timer_display: 48,
        
        // 进度条相关设置
        circle_percent: 24,           // 圆形进度内的百分比数值大小（如75%的75）
        progress_stats: 12,            // 进度统计信息文字大小
        progress_label: 10,            // 进度标签文字大小（如"任务进度"）
        progress_bar_height: 16         // 进度条高度
    };
}

// 显示配置信息
function displayConfig(config) {
    document.getElementById('site-title').value = config.site_title || '团队工作流看板';
    
    // 设置刷新周期选择器
    const refreshSelect = document.getElementById('refresh-interval');
    if (refreshSelect) {
        refreshSelect.value = '10000';
    }
    
    displayThemes(config.available_themes, config.current_theme);
}

// 显示字体大小设置
function displayFontSettings(fontSizes) {
    const container = document.getElementById('font-size-settings');
    if (!container) return;
    
    const settings = [
        // 岗位相关设置
        { id: 'task_name', label: '任务名称', min: 10, max: 24, default: 14 },
        { id: 'engineer_name', label: '工程师姓名', min: 12, max: 28, default: 16 },
        { id: 'progress_value', label: '岗位进度数值', min: 10, max: 24, default: 14 },
        { id: 'status_text', label: '状态文字', min: 10, max: 20, default: 12 },
        { id: 'section_title', label: '区块标题', min: 14, max: 32, default: 18 },
        
        // 计时器相关设置
        { id: 'timer_display', label: '计时器数字', min: 32, max: 72, default: 48 },
        
        // 进度条相关设置
        { id: 'circle_percent', label: '圆形进度百分比数值', min: 16, max: 40, default: 24 },
        { id: 'progress_stats', label: '进度统计信息', min: 10, max: 20, default: 12 },
        { id: 'progress_label', label: '进度标签文字', min: 8, max: 16, default: 10 },
        { id: 'progress_bar_height', label: '进度条高度', min: 8, max: 30, default: 16, unit: 'px' }
    ];
    
    container.innerHTML = settings.map(setting => `
        <div class="font-size-item">
            <label>${setting.label}</label>
            <div class="font-size-control">
                <input type="range" 
                    id="font-${setting.id}"
                    min="${setting.min}" 
                    max="${setting.max}" 
                    value="${fontSizes[setting.id] || setting.default}"
                    oninput="updateFontPreview('${setting.id}', this.value)">
                <input type="number" 
                    id="font-${setting.id}-value"
                    class="font-size-value" 
                    value="${fontSizes[setting.id] || setting.default}"
                    min="${setting.min}" 
                    max="${setting.max}"
                    onchange="updateFontFromNumber('${setting.id}', this.value)">
                <span>${setting.unit || 'px'}</span>
            </div>
        </div>
    `).join('');
    
    updateFontPreview();
}

// 更新字体预览
function updateFontPreview(settingId, value) {
    if (settingId && value) {
        const numberInput = document.getElementById(`font-${settingId}-value`);
        if (numberInput) {
            numberInput.value = value;
        }
    }
    
    // 获取所有当前值
    const fontSizes = {
        task_name: document.getElementById('font-task_name')?.value || 14,
        engineer_name: document.getElementById('font-engineer_name')?.value || 16,
        progress_value: document.getElementById('font-progress_value')?.value || 14,
        status_text: document.getElementById('font-status_text')?.value || 12,
        section_title: document.getElementById('font-section_title')?.value || 18,
        timer_display: document.getElementById('font-timer_display')?.value || 48,
        circle_percent: document.getElementById('font-circle_percent')?.value || 24,
        progress_stats: document.getElementById('font-progress_stats')?.value || 12,
        progress_label: document.getElementById('font-progress_label')?.value || 10,
        progress_bar_height: document.getElementById('font-progress_bar_height')?.value || 16
    };
    
    // 生成预览HTML
    const previewHtml = `
        <div class="preview-card">
            <div class="preview-header">
                <h3 style="font-size: ${fontSizes.section_title}px;">策划组</h3>
                <span class="position-progress" style="font-size: ${fontSizes.progress_value}px;">75%</span>
            </div>
            
            <div class="preview-engineer">
                <div class="preview-avatar" style="font-size: ${fontSizes.engineer_name}px;">张</div>
                <div>
                    <div class="engineer-name" style="font-size: ${fontSizes.engineer_name}px;">张策划</div>
                    <div class="engineer-role" style="font-size: ${fontSizes.status_text}px;">高级策划师</div>
                </div>
            </div>
            
            <!-- 进度条预览区域 -->
            <div style="margin: 15px 0; padding: 10px; background: #f5f5f5; border-radius: 8px;">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <!-- 圆形进度预览 - 修正为只控制数值大小 -->
                    <div style="width: 80px; height: 80px; position: relative;">
                        <svg viewBox="0 0 100 100" style="width: 100%; height: 100%; transform: rotate(-90deg);">
                            <circle cx="50" cy="50" r="45" fill="none" stroke="#e0e0e0" stroke-width="6"/>
                            <circle cx="50" cy="50" r="45" fill="none" stroke="#4CAF50" stroke-width="6" 
                                    stroke-dasharray="283" stroke-dashoffset="85"/>
                        </svg>
                        <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center;">
                            <!-- 这里的数值大小由 circle_percent 控制 -->
                            <div style="font-size: ${fontSizes.circle_percent}px; font-weight: bold; color: #333; line-height: 1;">
                                75<small style="font-size: ${fontSizes.circle_percent * 0.6}px;">%</small>
                            </div>
                            <!-- 标签文字大小由 progress_label 控制 -->
                            <div style="font-size: ${fontSizes.progress_label}px; color: #666; margin-top: 2px;">进度</div>
                        </div>
                    </div>
                    
                    <!-- 横向进度预览 -->
                    <div style="flex: 1;">
                        <div style="height: ${fontSizes.progress_bar_height}px; background: #e0e0e0; border-radius: 8px; overflow: hidden;">
                            <div style="height: ${fontSizes.progress_bar_height}px; width: 75%; background: #4CAF50; border-radius: 8px;"></div>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-top: 5px; font-size: ${fontSizes.progress_stats}px; color: #666;">
                            <span>已完成: 9/12</span>
                            <span>完成率: 75%</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- 计时器预览 - 新增计时器预览 -->
            <div style="margin: 15px 0; padding: 10px; background: #f0f0f0; border-radius: 8px;">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                    <div style="text-align: center; flex: 1;">
                        <!-- 计时器数字大小由 timer_display 控制 -->
                        <div style="font-size: ${fontSizes.timer_display}px; font-weight: bold; font-family: 'Courier New', monospace; color: #333;">
                            60:00
                        </div>
                        <div style="font-size: 11px; color: #666;">剩余时间</div>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 5px;">
                        <span style="font-size: 12px; background: #4CAF50; color: white; padding: 4px 8px; border-radius: 4px;">开始</span>
                        <span style="font-size: 12px; background: #ff9800; color: white; padding: 4px 8px; border-radius: 4px;">暂停</span>
                        <span style="font-size: 12px; background: #9e9e9e; color: white; padding: 4px 8px; border-radius: 4px;">重置</span>
                    </div>
                </div>
            </div>
            
            <ul class="preview-tasks">
                <li class="preview-task">
                    <span class="task-description" style="font-size: ${fontSizes.task_name}px;">完成方案策划</span>
                </li>
                <li class="preview-task completed">
                    <span class="task-description" style="font-size: ${fontSizes.task_name}px;">撰写剧本</span>
                </li>
            </ul>
            
            <div class="task-stats">
                <span style="font-size: ${fontSizes.status_text}px;">📋 任务: 2/5</span>
                <span style="font-size: ${fontSizes.status_text}px;">⏱️ 进度: 40%</span>
            </div>
            
            <div class="badge-container">
                <span class="badge badge-warning" style="font-size: ${fontSizes.status_text}px;">🔄 进行中</span>
            </div>
        </div>
    `;
    
    document.getElementById('font-preview').innerHTML = previewHtml;
}

// 从数字输入更新字体
function updateFontFromNumber(settingId, value) {
    const slider = document.getElementById(`font-${settingId}`);
    if (slider) {
        slider.value = value;
    }
    updateFontPreview(settingId, value);
}

// 保存字体设置
function saveFontSettings() {
    const fontSizes = {
        // 岗位相关
        task_name: parseInt(document.getElementById('font-task_name')?.value || 14),
        engineer_name: parseInt(document.getElementById('font-engineer_name')?.value || 16),
        progress_value: parseInt(document.getElementById('font-progress_value')?.value || 14),
        status_text: parseInt(document.getElementById('font-status_text')?.value || 12),
        section_title: parseInt(document.getElementById('font-section_title')?.value || 18),
        
        // 计时器相关
        timer_display: parseInt(document.getElementById('font-timer_display')?.value || 48),
        
        // 进度条相关
        circle_percent: parseInt(document.getElementById('font-circle_percent')?.value || 24),
        progress_stats: parseInt(document.getElementById('font-progress_stats')?.value || 12),
        progress_label: parseInt(document.getElementById('font-progress_label')?.value || 10),
        progress_bar_height: parseInt(document.getElementById('font-progress_bar_height')?.value || 16)
    };
    
    fetch('/api/config/font-size', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(fontSizes)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert('字体设置保存成功', 'success');
        } else {
            showAlert('保存失败', 'error');
        }
    })
    .catch(error => {
        console.error('Error saving font settings:', error);
        showAlert('保存失败', 'error');
    });
}

// 恢复默认字体设置
function resetFontSettings() {
    const defaultSizes = getDefaultFontSizes();
    displayFontSettings(defaultSizes);
    saveFontSettings();
}

// 其余函数保持不变（displayThemes, createThemeCard, selectTheme, saveBasicSettings 等）
// ... 后续代码保持不变

// 显示主题列表
function displayThemes(themes, currentThemeId) {
    const container = document.getElementById('themes-container');
    container.innerHTML = '';
    
    themes.forEach(theme => {
        const themeCard = createThemeCard(theme, theme.id === currentThemeId);
        container.appendChild(themeCard);
    });
}

// 创建主题卡片
function createThemeCard(theme, isActive) {
    const card = document.createElement('div');
    card.className = `theme-card ${isActive ? 'active' : ''}`;
    card.dataset.themeId = theme.id;
    
    const colorDots = Object.values(theme.colors).slice(0, 5).map(color => {
        const simpleColor = color.includes('gradient') ? 
            color.match(/#[a-fA-F0-9]{6}/g)?.[0] || '#667eea' : color;
        return `<div class="color-dot" style="background: ${simpleColor};"></div>`;
    }).join('');
    
    card.innerHTML = `
        <div class="theme-preview" style="background: ${theme.colors.background};"></div>
        <div class="theme-name">${theme.name}</div>
        <div class="theme-description">${theme.description}</div>
        <div class="theme-colors">${colorDots}</div>
    `;
    
    card.addEventListener('click', () => selectTheme(theme.id));
    return card;
}

// 选择主题
function selectTheme(themeId) {
    fetch('/api/config/theme', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ theme_id: themeId })
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert('主题切换成功', 'success');
            loadData();
        } else {
            showAlert('主题切换失败', 'error');
        }
    })
    .catch(error => {
        console.error('Error changing theme:', error);
        showAlert('主题切换失败', 'error');
    });
}

// 保存基本设置
function saveBasicSettings() {
    const title = document.getElementById('site-title').value;
    const refreshInterval = document.getElementById('refresh-interval').value;
    
    fetch('/api/config/title', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: title })
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert('基本设置保存成功', 'success');
        }
    })
    .catch(error => {
        console.error('Error saving basic settings:', error);
        showAlert('保存失败', 'error');
    });
    
    localStorage.setItem('preferred_refresh_interval', refreshInterval);
}

// 显示所有岗位
function displayPositions(positions) {
    const container = document.getElementById('positions-container');
    container.innerHTML = '';
    
    positions.forEach(position => {
        const positionElement = createPositionElement(position);
        container.appendChild(positionElement);
    });
}

// 创建岗位元素
function createPositionElement(position) {
    const div = document.createElement('div');
    div.className = 'position-item';
    div.dataset.positionId = position.id;
    
    const engineer = position.engineer || { name: '', role: '', avatar: '' };
    
    const tasksHtml = position.tasks.map(task => `
        <div class="task-item" data-task-id="${task.id}">
            <div class="task-content">
                <input type="checkbox" class="task-checkbox" 
                    ${task.completed ? 'checked' : ''} 
                    onchange="toggleTask(${position.id}, ${task.id}, this.checked)">
                <span class="task-description">${escapeHtml(task.description)}</span>
            </div>
            <div class="task-actions">
                <button class="btn btn-sm btn-secondary" onclick="editTask(${position.id}, ${task.id})">编辑</button>
                <button class="btn btn-sm btn-danger" onclick="deleteTask(${position.id}, ${task.id})">删除</button>
            </div>
        </div>
    `).join('');
    
    div.innerHTML = `
        <div class="position-header">
            <span class="position-title">${escapeHtml(position.name)}</span>
            <div class="position-actions">
                <button class="btn btn-sm btn-primary" onclick="editPosition(${position.id})">编辑</button>
                <button class="btn btn-sm btn-danger" onclick="deletePosition(${position.id})">删除</button>
            </div>
        </div>
        
        <div class="engineer-info">
            <div class="engineer-field">
                <label>工程师姓名</label>
                <input type="text" class="form-control" value="${escapeHtml(engineer.name || '')}" 
                    placeholder="输入姓名" onchange="updateEngineer(${position.id}, 'name', this.value)">
            </div>
            <div class="engineer-field">
                <label>工程师角色</label>
                <input type="text" class="form-control" value="${escapeHtml(engineer.role || '')}" 
                    placeholder="输入角色" onchange="updateEngineer(${position.id}, 'role', this.value)">
            </div>
        </div>
        
        <div class="tasks-list">
            ${tasksHtml}
        </div>
        
        <div class="add-task-form">
            <input type="text" id="new-task-${position.id}" placeholder="新任务描述" class="form-control">
            <button class="btn btn-success btn-sm" onclick="addTask(${position.id})">添加任务</button>
        </div>
    `;
    
    return div;
}

// 添加新岗位
function addPosition() {
    const name = prompt('请输入新岗位名称：');
    if (!name) return;
    
    const newPosition = {
        id: Date.now(),
        name: name,
        engineer: {
            name: '',
            role: '',
            avatar: ''
        },
        tasks: []
    };
    
    workflowData.positions.push(newPosition);
    saveWorkflowData();
}

// 编辑岗位
function editPosition(positionId) {
    const position = workflowData.positions.find(p => p.id === positionId);
    if (!position) return;
    
    const newName = prompt('请输入新的岗位名称：', position.name);
    if (newName) {
        position.name = newName;
        saveWorkflowData();
    }
}

// 删除岗位
function deletePosition(positionId) {
    if (!confirm('确定要删除这个岗位吗？')) return;
    
    workflowData.positions = workflowData.positions.filter(p => p.id !== positionId);
    saveWorkflowData();
}

// 更新工程师信息
function updateEngineer(positionId, field, value) {
    const position = workflowData.positions.find(p => p.id === positionId);
    if (position) {
        if (!position.engineer) {
            position.engineer = {};
        }
        position.engineer[field] = value;
        if (field === 'name' && value) {
            position.engineer.avatar = value.charAt(0);
        }
        saveWorkflowData();
    }
}

// 添加任务
function addTask(positionId) {
    const input = document.getElementById(`new-task-${positionId}`);
    const description = input.value.trim();
    
    if (!description) {
        showAlert('请输入任务描述', 'error');
        return;
    }
    
    const position = workflowData.positions.find(p => p.id === positionId);
    if (position) {
        const newTask = {
            id: Date.now() + Math.random(),
            description: description,
            completed: false
        };
        
        position.tasks.push(newTask);
        input.value = '';
        saveWorkflowData();
    }
}

// 编辑任务
function editTask(positionId, taskId) {
    const position = workflowData.positions.find(p => p.id === positionId);
    if (!position) return;
    
    const task = position.tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const newDescription = prompt('编辑任务描述：', task.description);
    if (newDescription) {
        task.description = newDescription;
        saveWorkflowData();
    }
}

// 删除任务
function deleteTask(positionId, taskId) {
    if (!confirm('确定要删除这个任务吗？')) return;
    
    const position = workflowData.positions.find(p => p.id === positionId);
    if (position) {
        position.tasks = position.tasks.filter(t => t.id !== taskId);
        saveWorkflowData();
    }
}

// 切换任务状态
function toggleTask(positionId, taskId, completed) {
    const position = workflowData.positions.find(p => p.id === positionId);
    if (!position) return;
    
    const task = position.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = completed;
        saveWorkflowData();
    }
}

// 保存工作流数据
function saveWorkflowData() {
    fetch('/api/data', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(workflowData)
    })
    .then(response => response.json())
    .then(result => {
        if (result) {
            showAlert('保存成功', 'success');
            displayPositions(workflowData.positions);
        }
    })
    .catch(error => {
        console.error('Error saving workflow data:', error);
        showAlert('保存失败', 'error');
    });
}

// 加载计时器配置
function loadTimerConfig() {
    fetch('/api/config')
        .then(response => response.json())
        .then(data => {
            if (data.timer_config) {
                document.getElementById('total-minutes').value = data.timer_config.total_minutes || 60;
                document.getElementById('warning-minutes').value = data.timer_config.warning_minutes || 10;
                
                updateTimerStateDisplay(data.timer_config);
                updateTimerPreview(data.timer_config);
            }
        })
        .catch(error => {
            console.error('Error loading timer config:', error);
        });
}

// 更新计时器状态显示
function updateTimerStateDisplay(timerConfig) {
    const stateSpan = document.getElementById('timer-state');
    const remainingSpan = document.getElementById('remaining-time-display');
    
    if (!stateSpan || !remainingSpan) return;
    
    if (timerConfig.is_running) {
        stateSpan.textContent = '运行中';
        stateSpan.className = 'timer-status status-running';
    } else if (timerConfig.paused_remaining !== null) {
        stateSpan.textContent = '已暂停';
        stateSpan.className = 'timer-status status-paused';
    } else {
        stateSpan.textContent = '已停止';
        stateSpan.className = 'timer-status status-stopped';
    }
    
    const remainingMinutes = Math.ceil(timerConfig.remaining_seconds / 60);
    remainingSpan.textContent = `${remainingMinutes}分钟`;
}

// 更新计时器预览
function updateTimerPreview(timerConfig) {
    const previewDisplay = document.getElementById('preview-timer');
    const previewTotal = document.getElementById('preview-total');
    const previewWarning = document.getElementById('preview-warning');
    
    if (!previewDisplay) return;
    
    const remainingMinutes = Math.ceil(timerConfig.remaining_seconds / 60);
    previewDisplay.textContent = remainingMinutes;
    previewTotal.textContent = timerConfig.total_minutes;
    previewWarning.textContent = timerConfig.warning_minutes;
    
    if (remainingMinutes <= timerConfig.warning_minutes && remainingMinutes > 0) {
        previewDisplay.classList.add('warning');
    } else {
        previewDisplay.classList.remove('warning');
    }
}

// 保存计时器设置
function saveTimerSettings() {
    const totalMinutes = parseInt(document.getElementById('total-minutes').value) || 60;
    const warningMinutes = parseInt(document.getElementById('warning-minutes').value) || 10;
    
    fetch('/api/config/timer', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            total_minutes: totalMinutes,
            warning_minutes: warningMinutes
        })
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert('计时器设置保存成功', 'success');
            loadTimerConfig();
        } else {
            showAlert('保存失败', 'error');
        }
    })
    .catch(error => {
        console.error('Error saving timer settings:', error);
        showAlert('保存失败', 'error');
    });
}

// 重置计时器
function resetTimer() {
    if (!confirm('确定要重置计时器吗？这将把剩余时间重置为总时长。')) return;
    
    fetch('/api/timer/reset', {
        method: 'POST'
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert('计时器已重置', 'success');
            loadTimerConfig();
        } else {
            showAlert('重置失败', 'error');
        }
    })
    .catch(error => {
        console.error('Error resetting timer:', error);
        showAlert('重置失败', 'error');
    });
}

// HTML转义
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 显示提示消息
function showAlert(message, type) {
    const alert = document.getElementById('alert-message');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
    alert.style.display = 'block';
    
    setTimeout(() => {
        alert.style.display = 'none';
    }, 3000);
}