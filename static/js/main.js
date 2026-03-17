// 主看板逻辑
let refreshInterval = 10000; // 默认10秒
let dataRefreshTimer = null;
let countdown = 0;
let lastUpdateTime = null;

// 计时器相关变量 - 完全前端控制
let timerInterval = null;
let timerState = {
    totalMinutes: 60,           // 总分钟数
    warningMinutes: 10,         // 警告阈值
    remainingSeconds: 3600,      // 剩余秒数
    isRunning: false,
    isPaused: false
};

// 任务进度数据
let currentTaskStats = {
    total: 0,
    completed: 0,
    completionRate: 0
};

document.addEventListener('DOMContentLoaded', function() {
    // 从本地存储加载用户偏好的刷新间隔
    const savedInterval = localStorage.getItem('preferred_refresh_interval');
    if (savedInterval) {
        refreshInterval = parseInt(savedInterval);
        const select = document.getElementById('refresh-interval');
        if (select) {
            select.value = savedInterval;
        }
    }
    
    // 从后台加载计时器配置
    loadTimerConfig();
    
    // 初始化加载数据
    loadData();
    
    // 设置刷新周期选择器
    const intervalSelect = document.getElementById('refresh-interval');
    intervalSelect.addEventListener('change', function(e) {
        refreshInterval = parseInt(e.target.value);
        localStorage.setItem('preferred_refresh_interval', refreshInterval);
        resetDataRefreshTimer();
        
        if (refreshInterval === 0) {
            clearInterval(dataRefreshTimer);
            dataRefreshTimer = null;
            updateCountdownDisplay('手动模式');
        } else {
            startDataRefreshTimer();
        }
    });
    
    // 手动刷新按钮
    document.getElementById('manual-refresh').addEventListener('click', function() {
        loadData();
        resetCountdown();
    });
    
    // 启动数据刷新定时器
    startDataRefreshTimer();
});

// 加载计时器配置
function loadTimerConfig() {
    fetch('/api/config')
        .then(response => response.json())
        .then(data => {
            if (data.timer_config) {
                timerState.totalMinutes = data.timer_config.total_minutes || 60;
                timerState.warningMinutes = data.timer_config.warning_minutes || 10;
                timerState.remainingSeconds = timerState.totalMinutes * 60;
                updateTimerDisplay();
                updateTimerButtons();
            }
        })
        .catch(error => {
            console.error('Error loading timer config:', error);
        });
}

// 控制计时器
function controlTimer(action) {
    if (action === 'start') {
        if (!timerState.isRunning && !timerState.isPaused) {
            // 全新开始
            timerState.isRunning = true;
            timerState.isPaused = false;
            startTimer();
        } else if (timerState.isPaused) {
            // 从暂停恢复
            timerState.isRunning = true;
            timerState.isPaused = false;
            startTimer();
        }
    } else if (action === 'pause') {
        if (timerState.isRunning) {
            // 暂停计时
            timerState.isRunning = false;
            timerState.isPaused = true;
            stopTimer();
        }
    } else if (action === 'reset') {
        // 重置功能
        timerState.isRunning = false;
        timerState.isPaused = false;
        timerState.remainingSeconds = timerState.totalMinutes * 60;
        stopTimer();
        updateTimerDisplay();
        updateTimerButtons();
    }
    
    updateTimerButtons();
}

// 启动计时器
function startTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }
    
    timerInterval = setInterval(() => {
        if (timerState.isRunning && timerState.remainingSeconds > 0) {
            timerState.remainingSeconds -= 1;
            updateTimerDisplay();
            
            if (timerState.remainingSeconds <= 0) {
                // 时间到，自动停止
                timerState.isRunning = false;
                timerState.isPaused = false;
                stopTimer();
                updateTimerButtons();
            }
        }
    }, 1000);
}

// 停止计时器
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// 更新计时器显示 - 分钟:秒格式
function updateTimerDisplay() {
    const display = document.getElementById('timer-display');
    if (!display) return;
    
    const totalSeconds = timerState.remainingSeconds;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    
    // 格式化为 分钟:秒，始终显示两位秒数
    display.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    // 检查是否到达警告时间
    if (minutes <= timerState.warningMinutes && minutes > 0) {
        display.classList.add('warning');
    } else {
        display.classList.remove('warning');
    }
}

// 更新计时器按钮状态
function updateTimerButtons() {
    const startBtn = document.getElementById('timer-start');
    const pauseBtn = document.getElementById('timer-pause');
    const resetBtn = document.getElementById('timer-stop');
    
    if (!startBtn || !pauseBtn || !resetBtn) return;
    
    if (timerState.isRunning) {
        // 运行中：开始按钮禁用且变灰，暂停按钮可用
        startBtn.disabled = true;
        startBtn.style.opacity = '0.4';
        startBtn.style.cursor = 'not-allowed';
        
        pauseBtn.disabled = false;
        pauseBtn.style.opacity = '1';
        pauseBtn.style.cursor = 'pointer';
        
        resetBtn.disabled = false;
        resetBtn.style.opacity = '1';
        resetBtn.style.cursor = 'pointer';
        
    } else if (timerState.isPaused) {
        // 暂停中：开始按钮可用，暂停按钮禁用
        startBtn.disabled = false;
        startBtn.style.opacity = '1';
        startBtn.style.cursor = 'pointer';
        
        pauseBtn.disabled = true;
        pauseBtn.style.opacity = '0.4';
        pauseBtn.style.cursor = 'not-allowed';
        
        resetBtn.disabled = false;
        resetBtn.style.opacity = '1';
        resetBtn.style.cursor = 'pointer';
        
    } else {
        // 初始状态：开始按钮可用，暂停按钮禁用
        startBtn.disabled = false;
        startBtn.style.opacity = '1';
        startBtn.style.cursor = 'pointer';
        
        pauseBtn.disabled = true;
        pauseBtn.style.opacity = '0.4';
        pauseBtn.style.cursor = 'not-allowed';
        
        resetBtn.disabled = false;
        resetBtn.style.opacity = '1';
        resetBtn.style.cursor = 'pointer';
    }
}

// 数据刷新相关函数
function startDataRefreshTimer() {
    if (dataRefreshTimer) {
        clearInterval(dataRefreshTimer);
    }
    
    if (refreshInterval > 0) {
        resetCountdown();
        dataRefreshTimer = setInterval(() => {
            countdown -= 1000;
            if (countdown <= 0) {
                loadData();
                resetCountdown();
            } else {
                updateCountdownDisplay();
            }
        }, 1000);
    }
}

function resetDataRefreshTimer() {
    if (dataRefreshTimer) {
        clearInterval(dataRefreshTimer);
        dataRefreshTimer = null;
    }
    startDataRefreshTimer();
}

function resetCountdown() {
    countdown = refreshInterval;
    updateCountdownDisplay();
}

function updateCountdownDisplay(text) {
    const timerElement = document.getElementById('countdown-timer');
    if (text) {
        timerElement.textContent = text;
    } else {
        const seconds = Math.ceil(countdown / 1000);
        timerElement.textContent = `下一轮刷新: ${seconds}秒`;
    }
}

function loadData() {
    fetch('/api/data')
        .then(response => {
            if (!response.ok) {
                throw new Error('网络响应失败');
            }
            return response.json();
        })
        .then(data => {
            updateUI(data);
            lastUpdateTime = new Date();
            document.getElementById('last-update').textContent = 
                data.last_update || lastUpdateTime.toLocaleString('zh-CN');
        })
        .catch(error => {
            console.error('Error loading data:', error);
            document.querySelector('.kanban-board').innerHTML = 
                '<div class="error">❌ 加载数据失败，请刷新页面重试</div>';
        });
}

function updateUI(data) {
    // 计算任务进度
    currentTaskStats = calculateTaskStats(data);
    
    // 更新统计信息
    document.getElementById('completed-tasks').textContent = currentTaskStats.completed;
    document.getElementById('total-tasks').textContent = currentTaskStats.total;
    document.getElementById('completion-rate').textContent = currentTaskStats.completionRate + '%';
    
    // 更新横向进度条
    const progressBar = document.getElementById('overall-progress-bar');
    const progressText = document.getElementById('overall-progress-text');
    progressBar.style.width = currentTaskStats.completionRate + '%';
    progressText.textContent = currentTaskStats.completionRate + '%';
    
    // 更新圆形进度（关联任务进度）
    updateCircularProgress(currentTaskStats.completionRate);
    
    // 更新看板
    updateKanbanBoard(data);
}

// 更新圆形进度 - 基于任务完成率
function updateCircularProgress(percentage) {
    const circle = document.getElementById('progress-circle');
    const percentageSpan = document.getElementById('circle-percentage');
    
    if (!circle || !percentageSpan) return;
    
    const circumference = 2 * Math.PI * 60; // r=60
    const offset = circumference - (percentage / 100) * circumference;
    
    circle.style.strokeDashoffset = offset;
    percentageSpan.innerHTML = `${Math.round(percentage)}<small>%</small>`;
}

function calculateTaskStats(data) {
    let total = 0;
    let completed = 0;
    
    data.positions.forEach(position => {
        position.tasks.forEach(task => {
            total++;
            if (task.completed) {
                completed++;
            }
        });
    });
    
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return {
        total,
        completed,
        completionRate
    };
}

function updateKanbanBoard(data) {
    const kanbanBoard = document.getElementById('kanban-board');
    kanbanBoard.innerHTML = '';
    
    if (!data.positions || data.positions.length === 0) {
        kanbanBoard.innerHTML = '<div class="error">暂无岗位数据</div>';
        return;
    }
    
    data.positions.forEach((position, index) => {
        const positionCard = createPositionCard(position, index);
        kanbanBoard.appendChild(positionCard);
    });
}

function createPositionCard(position, index) {
    const card = document.createElement('div');
    card.className = 'position-card';
    
    // 计算岗位进度
    const taskStats = calculatePositionStats(position);
    
    // 获取工程师信息
    const engineer = position.engineer || { name: '工程师', role: '成员', avatar: '工' };
    
    // 获取CSS变量中的字体大小
    const styles = getComputedStyle(document.documentElement);
    const taskFontSize = styles.getPropertyValue('--font-task-name').trim() || '14px';
    const engineerFontSize = styles.getPropertyValue('--font-engineer-name').trim() || '16px';
    const statusFontSize = styles.getPropertyValue('--font-status-text').trim() || '12px';
    const progressFontSize = styles.getPropertyValue('--font-progress-value').trim() || '14px';
    
    // 创建任务列表
    const tasksHtml = position.tasks.map(task => {
        const taskId = `task-${position.id}-${task.id}`;
        return `
            <li class="task-item ${task.completed ? 'completed' : ''}">
                <input type="checkbox" class="task-checkbox" 
                    id="${taskId}" ${task.completed ? 'checked' : ''} disabled>
                <label for="${taskId}" class="task-description" style="font-size: ${taskFontSize};">${escapeHtml(task.description)}</label>
            </li>
        `;
    }).join('');
    
    // 构建卡片HTML
    card.innerHTML = `
        <div class="position-header">
            <h2>${escapeHtml(position.name)}</h2>
            <span class="position-progress" style="font-size: ${progressFontSize};">${taskStats.completionRate}%</span>
        </div>
        
        <div class="engineer-info">
            <div class="engineer-avatar" style="font-size: ${engineerFontSize};">${escapeHtml(engineer.avatar || engineer.name.charAt(0))}</div>
            <div class="engineer-details">
                <div class="engineer-name" style="font-size: ${engineerFontSize};">${escapeHtml(engineer.name || '工程师')}</div>
                <div class="engineer-role" style="font-size: ${statusFontSize};">${escapeHtml(engineer.role || '成员')}</div>
            </div>
        </div>
        
        <ul class="task-list">
            ${tasksHtml}
        </ul>
        
        <div class="task-stats" style="font-size: ${statusFontSize};">
            <span>📋 任务: ${taskStats.completed}/${taskStats.total}</span>
            <span>⏱️ 进度: ${taskStats.completionRate}%</span>
        </div>
        
        <div class="position-progress-bar">
            <div class="position-progress-fill" style="width: ${taskStats.completionRate}%;"></div>
        </div>
        
        <div class="badge-container" style="margin-top: 5px;">
            ${getStatusBadge(taskStats, statusFontSize)}
        </div>
    `;
    
    return card;
}

function calculatePositionStats(position) {
    const total = position.tasks.length;
    const completed = position.tasks.filter(t => t.completed).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return {
        total,
        completed,
        completionRate
    };
}

/**
 * 获取岗位状态徽章 - 修复版
 * @param {Object} taskStats - 包含 total, completed, completionRate 的对象
 * @param {string} fontSize - 字体大小
 * @returns {string} HTML 徽章代码
 */
function getStatusBadge(taskStats, fontSize) {
    // 如果没有任务
    if (taskStats.total === 0) {
        return `<span class="badge badge-secondary" style="font-size: ${fontSize};">📭 无任务</span>`;
    }
    
    // 所有任务都已完成
    if (taskStats.completed === taskStats.total) {
        return `<span class="badge badge-success" style="font-size: ${fontSize};">✅ 已完成</span>`;
    }
    
    // 有部分任务已完成（至少完成1个，但不是全部）
    if (taskStats.completed > 0 && taskStats.completed < taskStats.total) {
        return `<span class="badge badge-warning" style="font-size: ${fontSize};">🔄 进行中</span>`;
    }
    
    // 没有任务完成
    return `<span class="badge badge-danger" style="font-size: ${fontSize};">⏳ 待开始</span>`;
}

// HTML转义函数
function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}