// 客户端逻辑
let currentPosition = null;
let positions = [];
let autoSaveTimer = null;

document.addEventListener('DOMContentLoaded', function() {
    loadPositions();
    
    // 岗位选择器变化事件
    document.getElementById('position-select').addEventListener('change', function(e) {
        const positionId = parseInt(e.target.value);
        if (positionId) {
            loadPosition(positionId);
        } else {
            clearPosition();
        }
    });
    
    // 保存按钮事件
    document.getElementById('save-btn').addEventListener('click', savePosition);
    
    // 刷新按钮事件
    document.getElementById('refresh-btn').addEventListener('click', function() {
        if (currentPosition) {
            loadPosition(currentPosition.id);
        }
    });
});

function loadPositions() {
    fetch('/api/data')
        .then(response => response.json())
        .then(data => {
            positions = data.positions;
            updatePositionSelector(data.positions);
        })
        .catch(error => {
            console.error('Error loading positions:', error);
            showAlert('加载岗位列表失败', 'error');
        });
}

function updatePositionSelector(positions) {
    const select = document.getElementById('position-select');
    select.innerHTML = '<option value="">请选择岗位...</option>';
    
    positions.forEach(position => {
        const option = document.createElement('option');
        option.value = position.id;
        option.textContent = position.name;
        select.appendChild(option);
    });
}

function loadPosition(positionId) {
    fetch(`/api/position/${positionId}`)
        .then(response => response.json())
        .then(position => {
            currentPosition = position;
            displayPosition(position);
        })
        .catch(error => {
            console.error('Error loading position:', error);
            showAlert('加载岗位数据失败', 'error');
        });
}

function displayPosition(position) {
    document.getElementById('position-name').value = position.name;
    
    // 计算进度
    const totalTasks = position.tasks.length;
    const completedTasks = position.tasks.filter(t => t.completed).length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    document.getElementById('progress-bar').style.width = progress + '%';
    document.getElementById('progress-text').textContent = 
        `已完成 ${completedTasks}/${totalTasks} 任务 (${progress}%)`;
    
    // 显示任务列表
    const tasksContainer = document.getElementById('tasks-container');
    tasksContainer.innerHTML = '';
    
    position.tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        tasksContainer.appendChild(taskElement);
    });
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-item ${task.completed ? 'completed' : ''}`;
    div.dataset.taskId = task.id;
    
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', function(e) {
        task.completed = e.target.checked;
        updateTaskInCurrentPosition(task);
        div.classList.toggle('completed', task.completed);
        scheduleAutoSave();
    });
    
    const description = document.createElement('span');
    description.className = 'task-description';
    description.textContent = task.description;
    description.addEventListener('dblclick', function(e) {
        makeEditable(description, task);
    });
    
    div.appendChild(checkbox);
    div.appendChild(description);
    
    return div;
}

function makeEditable(element, task) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-description editable';
    input.value = task.description;
    
    input.addEventListener('blur', function() {
        task.description = input.value;
        updateTaskInCurrentPosition(task);
        element.textContent = task.description;
        element.style.display = 'inline';
        input.remove();
        scheduleAutoSave();
    });
    
    input.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            input.blur();
        }
    });
    
    element.style.display = 'none';
    element.parentNode.insertBefore(input, element.nextSibling);
    input.focus();
}

function updateTaskInCurrentPosition(updatedTask) {
    if (!currentPosition) return;
    
    const taskIndex = currentPosition.tasks.findIndex(t => t.id === updatedTask.id);
    if (taskIndex !== -1) {
        currentPosition.tasks[taskIndex] = updatedTask;
    }
}

function scheduleAutoSave() {
    if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
    }
    autoSaveTimer = setTimeout(savePosition, 2000);
}

function savePosition() {
    if (!currentPosition) {
        showAlert('请先选择岗位', 'error');
        return;
    }
    
    // 更新岗位名称
    const positionNameInput = document.getElementById('position-name');
    if (positionNameInput.value.trim()) {
        currentPosition.name = positionNameInput.value.trim();
    }
    
    fetch(`/api/position/${currentPosition.id}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(currentPosition)
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            showAlert('保存成功', 'success');
            // 更新显示
            displayPosition(currentPosition);
        } else {
            showAlert('保存失败', 'error');
        }
    })
    .catch(error => {
        console.error('Error saving position:', error);
        showAlert('保存失败', 'error');
    });
}

function clearPosition() {
    currentPosition = null;
    document.getElementById('position-name').value = '';
    document.getElementById('progress-bar').style.width = '0%';
    document.getElementById('progress-text').textContent = '请选择岗位';
    document.getElementById('tasks-container').innerHTML = '';
}

function showAlert(message, type) {
    const alert = document.getElementById('alert-message');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
    alert.style.display = 'block';
    
    setTimeout(() => {
        alert.style.display = 'none';
    }, 3000);
}