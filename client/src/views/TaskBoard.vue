<template>
  <PermissionGuard :requiredPermissions="['task:read']">
    <div class="modern-task-board">
    <!-- 顶部横幅 -->
    <div class="board-header">
      <!-- 左上角返回按钮 -->
      <div class="header-back-button">
        <el-button @click="goBack" size="default">
          <el-icon><ArrowLeft /></el-icon>
          返回
        </el-button>
      </div>
      
      <div class="header-content">
        <div class="welcome-section">
          <h1 class="board-title ellipse-title">
            <el-icon class="title-icon"><Grid /></el-icon>
            个人任务看板
          </h1>
          <p class="board-subtitle">可视化任务流程，拖拽管理任务状态</p>
        </div>
      </div>
      
      <!-- 右上角操作按钮组 -->
      <div class="header-actions-top">
        <el-button type="primary" @click="openCreateTaskDialog" size="default">
          <el-icon><Plus /></el-icon>
          新建任务
        </el-button>
        <el-button @click="refreshTasks" size="default">
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
    </div>

    <!-- 看板内容区域 -->
    <div class="main-content">
      <div class="board-section">
        <div class="section-header">
          <h2 class="section-title">
            <el-icon><Operation /></el-icon>
            任务流程看板
          </h2>
          <div class="section-actions">
            <el-button text type="primary">
              共 {{ totalTasks }} 个任务
            </el-button>
          </div>
        </div>
        
        <div class="board-container">
          <div class="board-columns">
            <div
              v-for="column in columns"
              :key="column.status"
              class="board-column"
              :class="{ 'drag-over': dragOverColumn === column.status }"
              @dragenter="onDragEnter(column.status)"
              @dragleave="onDragLeave"
            >
              <div class="column-header">
                <div class="column-title">
                  <h3>{{ column.title }}</h3>
                  <el-badge :value="getTaskCount(column.status)" class="task-count" />
                </div>
                <div class="column-progress">
                  <div class="progress-bar">
                    <div 
                      class="progress-fill" 
                      :style="{ width: getColumnProgress(column.status) + '%' }"
                    ></div>
                  </div>
                </div>
              </div>
              
              <div class="column-content">
                <draggable
                  v-model="column.tasks"
                  group="tasks"
                  @change="(event) => onTaskMove(event, column.status)"
                  @start="onDragStart"
                  @end="onDragEnd"
                  item-key="id"
                  class="task-list"
                  :animation="300"
                  :ghost-class="'sortable-ghost'"
                  :chosen-class="'sortable-chosen'"
                  :drag-class="'sortable-drag'"
                >
                  <template #item="{ element: task }">
                    <div 
                      class="modern-task-card task-card" 
                      :class="{
                        'task-updating': updatingTasks.has(task.id),
                        'task-success': successTasks.has(task.id)
                      }"
                      @click="openTaskDetail(task)"
                      @contextmenu.prevent="(event) => handleContextMenu(event, task)"
                    >
                      <div class="task-header">
                        <div class="task-title-section">
                          <span class="task-title">{{ task.title }}</span>
                          <el-tag 
                            :type="getPriorityType(task.priority)" 
                            size="small" 
                            class="priority-tag"
                            @click.stop
                          >
                            {{ getPriorityText(task.priority) }}
                          </el-tag>
                        </div>
                      </div>
                      
                      <div class="task-content">
                        <div class="task-description" v-if="task.description">
                          {{ task.description }}
                        </div>
                        
                        <div class="task-project" v-if="task.project_name" @click.stop>
                          <el-icon><Folder /></el-icon>
                          <span>{{ task.project_name }}</span>
                        </div>
                      </div>
                      
                      <div class="task-footer">
                        <div class="task-assignee" v-if="task.assignee_name" @click.stop>
                          <el-avatar :size="28">
                            {{ getInitials(task.assignee_name) }}
                          </el-avatar>
                          <span class="assignee-name">{{ task.assignee_name }}</span>
                        </div>
                        <div class="task-dates" @click.stop>
                          <div class="task-created-at" v-if="task.created_at">
                            <el-icon><Clock /></el-icon>
                            <span>{{ formatDate(task.created_at) }}</span>
                          </div>
                          <div class="task-due-date" v-if="task.due_date">
                            <el-icon><Calendar /></el-icon>
                            <span :class="{ 'overdue': isOverdue(task.due_date) }">
                              {{ formatDate(task.due_date) }}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </template>
                </draggable>
                
                <!-- 空状态 -->
                <div v-if="getTaskCount(column.status) === 0" class="empty-column">
                  <el-icon><DocumentAdd /></el-icon>
                  <p>暂无{{ column.title }}任务</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 任务表单对话框 -->
    <TaskForm
      v-model:visible="showCreateDialog"
      :editingTask="editingTask"
      :users="users"
      :projects="projects"
      :commonTags="commonTags"
      :loadingUsers="loadingUsers"
      :loading="false"
      @submit="createTaskHandler"
      @close="resetTaskForm"
    />

    <!-- 任务详情对话框 -->
    <TaskDetail
      v-model:visible="showDetailDialog"
      :task="selectedTask"
      :projects="projects"
      :users="users"
      :canEdit="true"
      @edit="handleTaskEdit"
      @close="handleDetailClose"
    />

    <!-- 右键菜单 -->
    <div 
      v-show="contextMenuVisible" 
      class="context-menu"
      :style="{
        left: contextMenuPosition.x + 'px',
        top: contextMenuPosition.y + 'px'
      }"
    >
      <div class="context-menu-item" @click="handleContextMenuAction('view')">
        <el-icon><View /></el-icon>
        <span>查看详情</span>
      </div>
      <div class="context-menu-item" @click="handleContextMenuAction('edit')">
        <el-icon><Edit /></el-icon>
        <span>编辑任务</span>
      </div>
      <div class="context-menu-item" @click="handleContextMenuAction('delete')">
        <el-icon><Delete /></el-icon>
        <span>删除任务</span>
      </div>
    </div>

    <!-- 点击其他区域关闭右键菜单 -->
    <div 
      v-show="contextMenuVisible" 
      class="context-menu-overlay"
      @click="closeContextMenu"
      @contextmenu.prevent="closeContextMenu"
    ></div>

  </div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onBeforeUnmount, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { taskErrorHandler } from '@/utils/errorHandler';
import draggable from 'vuedraggable';
import {
  Plus,
  Refresh,
  Calendar,
  Clock,
  Grid,
  Operation,
  Edit,
  Delete,
  Folder,
  DocumentAdd,
  ArrowLeft,
  View,
} from '@element-plus/icons-vue';
import { Project, User, TaskStatus } from '@/types';
import { Priority, PRIORITY } from '@/constants/priority';
import { getProjects } from '@/api/projects';
import { getUsers } from '@/api/users';
import { getTasks, createTask, updateTask, updateTaskStatus, type Task } from '@/api/tasks';
import TaskForm from '@/components/tasks/TaskForm.vue';
import TaskDetail from '@/components/tasks/TaskDetail.vue';
import { getUser } from '@/utils/auth'; // 添加导入
import PermissionGuard from '@/components/PermissionGuard.vue';

// 导出枚举供模板使用
const { TODO, IN_PROGRESS, REVIEW, DONE, CANCELLED } = TaskStatus;
const { LOW, MEDIUM, HIGH, URGENT } = PRIORITY;

// 路由
const router = useRouter();

// TaskForm 相关数据
const showCreateDialog = ref(false);
const editingTask = ref<Task | null>(null);
const projects = ref<Project[]>([]);
const users = ref<User[]>([]);
const commonTags = ref<string[]>([]);
const loadingProjects = ref(false);
const loadingUsers = ref(false);

// TaskDetail 相关数据
const showDetailDialog = ref(false);
const selectedTask = ref<Task | null>(null);

// 右键菜单相关数据
const contextMenuVisible = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const contextMenuTask = ref<Task | null>(null);

const columns = ref([
  {
    status: TODO,
    title: '待办',
    tasks: [] as Task[],
  },
  {
    status: IN_PROGRESS,
    title: '进行中',
    tasks: [] as Task[],
  },
  {
    status: REVIEW,
    title: '审核中',
    tasks: [] as Task[],
  },
  {
    status: DONE,
    title: '已完成',
    tasks: [] as Task[],
  },
  {
    status: CANCELLED,
    title: '已取消',
    tasks: [] as Task[],
  },
]);

const getTaskCount = (status: string) => {
  const column = columns.value.find(col => col.status === status);
  return column ? column.tasks.length : 0;
};

// 计算总任务数
const totalTasks = computed(() => {
  return columns.value.reduce((total, column) => total + column.tasks.length, 0);
});

// 计算列进度
const getColumnProgress = (status: string) => {
  const total = totalTasks.value;
  if (total === 0) return 0;
  const count = getTaskCount(status);
  return Math.round((count / total) * 100);
};

// 判断是否过期
const isOverdue = (due_date: string) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

const getPriorityType = (priority: string) => {
  const types: Record<string, string> = {
    low: 'info',
    medium: 'warning',
    high: 'danger',
    urgent: 'danger',
  };
  return types[priority] || 'info';
};

const getPriorityText = (priority: string) => {
  const texts: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急',
  };
  return texts[priority] || priority;
};

const formatDate = (date: string) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('zh-CN', { 
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });
};

const getInitials = (name: string) => {
  if (!name) return '';
  const parts = name.trim().split(/\\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
};
 
// 拖拽状态管理
const isDragging = ref(false);
const dragOverColumn = ref<string | null>(null);
const updatingTasks = ref<Set<string>>(new Set());
const successTasks = ref<Set<string>>(new Set());

const onTaskMove = async (event: any, targetStatus: string) => {
  console.log('🔥 onTaskMove 事件触发:', { event, targetStatus });
  
  // 处理 vuedraggable 的 change 事件
  if (event.added) {
    const { element: task, newIndex } = event.added;
    const oldStatus = task.status;
    
    console.log('📋 任务添加到新列:', {
      taskId: task.id,
      taskTitle: task.title,
      oldStatus,
      newStatus: targetStatus,
      newIndex
    });
    
    // 只有当状态真正改变时才调用API
    if (oldStatus !== targetStatus) {
      // 添加到更新中的任务集合
      updatingTasks.value.add(task.id);
      
      try {
        console.log('🚀 调用 updateTaskStatus 接口:', {
          taskId: task.id,
          oldStatus,
          newStatus: targetStatus
        });
        
        // 使用专门的updateTaskStatus接口更新任务状态
        const response = await updateTaskStatus(task.id, targetStatus as TaskStatus);
        console.log('✅ updateTaskStatus 接口调用成功:', response);
        
        // 更新任务状态
        task.status = targetStatus;
        
        // 移除更新状态，添加成功状态
        updatingTasks.value.delete(task.id);
        successTasks.value.add(task.id);
        
        // 显示成功消息
        const targetColumn = columns.value.find(col => col.status === targetStatus);
        ElMessage.success({
          message: `任务已从"${getStatusText(oldStatus)}"移动到"${targetColumn?.title || targetStatus}"`,
          type: 'success',
          duration: 2000,
          customClass: 'task-move-success'
        });
        
        // 1秒后移除成功状态
        setTimeout(() => {
          successTasks.value.delete(task.id);
        }, 600);
        
      } catch (error) {
        console.error('❌ 更新任务状态失败:', error);
        updatingTasks.value.delete(task.id);
        
        ElMessage.error({
          message: taskErrorHandler.updateTask(error),
          type: 'error',
          duration: 3000
        });
        
        // 恢复原状态
        await refreshTasks();
      }
    } else {
      console.log('⚠️ 状态未改变，无需调用API');
    }
  } else if (event.moved) {
    // 处理同一列内的移动（不需要更新状态）
    console.log('📋 任务在同一列内移动:', event.moved);
  } else if (event.removed) {
    // 处理任务从当前列移除（不需要特殊处理）
    console.log('📋 任务从当前列移除:', event.removed);
  } else {
    console.log('⚠️ 其他事件类型:', event);
  }
};

// 添加状态文本转换函数
const getStatusText = (status: string) => {
  const statusTexts: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    review: '审核中',
    done: '已完成',
    cancelled: '已取消',
  };
  return statusTexts[status] || status;
};

// 拖拽开始事件
const onDragStart = (event: any) => {
  console.log('🎯 拖拽开始:', event);
  isDragging.value = true;
  // 添加拖拽开始的视觉反馈
  document.body.style.cursor = 'grabbing';
};

// 拖拽结束事件
const onDragEnd = (event: any) => {
  console.log('🏁 拖拽结束:', event);
  isDragging.value = false;
  dragOverColumn.value = null;
  document.body.style.cursor = '';
};

// 拖拽进入列事件
const onDragEnter = (columnStatus: string) => {
  if (isDragging.value) {
    dragOverColumn.value = columnStatus;
  }
};

// 拖拽离开列事件
const onDragLeave = () => {
  dragOverColumn.value = null;
};

const openTaskDetail = (task: Task) => {
  selectedTask.value = task;
  showDetailDialog.value = true;
};

const handleTaskEdit = (task: Task) => {
  // 关闭详情对话框
  showDetailDialog.value = false;
  // 打开编辑对话框
  editingTask.value = task;
  showCreateDialog.value = true;
};

const handleDetailClose = () => {
  showDetailDialog.value = false;
  selectedTask.value = null;
};

// 处理右键菜单
const handleContextMenu = (event: MouseEvent, task: Task) => {
  // 阻止默认的右键菜单
  event.preventDefault();
  event.stopPropagation();
  
  console.log('右键菜单被触发', task.title);
  
  // 设置右键菜单位置
  contextMenuPosition.value = {
    x: event.clientX,
    y: event.clientY
  };
  
  // 设置当前任务
  contextMenuTask.value = task;
  
  // 显示右键菜单
  contextMenuVisible.value = true;
};

// 关闭右键菜单
const closeContextMenu = () => {
  contextMenuVisible.value = false;
};

// 处理右键菜单操作
const handleContextMenuAction = async (action: string) => {
  if (!contextMenuTask.value) return;
  
  if (action === 'edit') {
    // 确保项目和用户数据已加载
    if (projects.value.length === 0 || users.value.length === 0) {
      await Promise.all([loadProjects(), loadUsers()]);
    }
    
    editingTask.value = contextMenuTask.value;
    showCreateDialog.value = true;
  } else if (action === 'delete') {
    // 删除任务功能可以后续实现
    ElMessage.info('删除功能开发中...');
  } else if (action === 'view') {
    selectedTask.value = contextMenuTask.value;
    showDetailDialog.value = true;
  }
  
  // 关闭右键菜单
  closeContextMenu();
};

const handleTaskAction = async (command: { action: string; task: Task }, event?: Event) => {
  // 阻止事件冒泡，防止触发卡片的点击事件
  if (event) {
    event.stopPropagation();
  }
  
  const { action, task } = command;
  if (action === 'edit') {
    // 确保项目和用户数据已加载
    if (projects.value.length === 0 || users.value.length === 0) {
      await Promise.all([loadProjects(), loadUsers()]);
    }
    
    editingTask.value = task;
    showCreateDialog.value = true;
  } else if (action === 'delete') {
    // 删除任务功能可以后续实现
    ElMessage.info('删除功能开发中...');
  }
};

const createTaskHandler = async (taskData: any) => {
  try {
    if (editingTask.value) {
      // 编辑任务
      await updateTask(editingTask.value.id, taskData);
      ElMessage.success('任务更新成功');
    } else {
      // 创建任务
      await createTask(taskData);
      ElMessage.success('任务创建成功');
    }
    showCreateDialog.value = false;
    await refreshTasks();
  } catch (error) {
      console.error(editingTask.value ? '更新任务失败:' : '创建任务失败:', error);
      ElMessage.error(editingTask.value ? taskErrorHandler.updateTask(error) : taskErrorHandler.createTask(error));
    }
};

const resetTaskForm = () => {
  editingTask.value = null;
  showCreateDialog.value = false;
};

// API调用函数
const loadProjects = async () => {
  try {
    loadingProjects.value = true;
    const response = await getProjects();
    // 确保 projects.value 始终是数组并转换为 Project 类型
    if (response.data && Array.isArray(response.data)) {
      projects.value = response.data.map((project: any) => ({
        id: project.id,
        name: project.name,
        category: project.category,
        description: project.description,
        status: project.status,
        priority: project.priority,
        created_at: project.created_at,
        updated_at: project.updated_at,
        // 添加 Project 接口所需的其他必要字段
        manager: project.manager || undefined
      }));
    } else {
      console.warn('项目数据不是数组，已转换为空数组', response.data);
      projects.value = [];
    }
  } catch (error) {
    console.error('加载项目失败:', error);
    projects.value = [];
    ElMessage.error(taskErrorHandler.loadProjects.getErrorMessage(error));
  } finally {
    loadingProjects.value = false;
  }
};

const loadUsers = async () => {
  try {
    loadingUsers.value = true;
    const response = await getUsers({ page: 1, limit: 100 });
    users.value = response.data || [];
  } catch (error) {
    console.error('加载用户失败:', error);
    users.value = [];
    ElMessage.error(taskErrorHandler.loadUsers.getErrorMessage(error));
  } finally {
    loadingUsers.value = false;
  }
};

const loadCommonTags = (tasks: Task[]) => {
  try {
    // 从传入的任务中提取常用标签
    const tagSet = new Set<string>();
    
    tasks.forEach((task: Task) => {
      if (task.tags && Array.isArray(task.tags)) {
        task.tags.forEach((tag: string) => tagSet.add(tag));
      }
    });
    
    commonTags.value = Array.from(tagSet);
  } catch (error) {
    console.error('加载常用标签失败:', error);
    commonTags.value = [];
  }
};

const loadTasks = async () => {
  try {
    // 获取当前登录用户信息
    const currentUser = getUser();
    const assignee_id = currentUser?.id;
    
    // 调用API时传入当前用户的ID作为assignee_id参数和limit参数
    const response = await getTasks(assignee_id ? { assignee_id, limit: 100, status: TaskStatus.ALL } : { limit: 100 });
    const rawTasks = response.data || [];
    
    // 将API返回的数据转换为Task类型
    const tasks: Task[] = rawTasks.map((rawTask: any) => ({
      id: String(rawTask.id),
      title: rawTask.title || '', // 确保title不为空
      description: rawTask.description || '',  // 确保description不为空
      status: rawTask.status || 'todo', // 确保status不为空
      priority: rawTask.priority || 'low',  //优先级
      type: rawTask.type || 'feature', // 任务类型

      // 必需字段
      project_id: rawTask.project_id || '', // 确保project_id不为空
      project_name: rawTask.project_name || rawTask.project?.name || '',  // 确保project_name不为空
      assignee_id: rawTask.assignee_id || '', // 确保assignee_id不为空
      assignee_name: rawTask.assignee_name || rawTask.assignee?.name || rawTask.assignee?.username || '',
      assignee_avatar: rawTask.assignee_avatar || rawTask.assignee?.avatar || '',
      reporter_id: rawTask.reporter_id || '', // 确保reporter_id不为空

      reporter_name: rawTask.reporter_name || rawTask.reporter?.name || rawTask.reporter?.username || '',
      parent_task_id: rawTask.parent_task_id || '', // 确保parent_task_id不为空
      estimated_hours: rawTask.estimated_hours || 0, // 确保estimated_hours不为空
      actual_hours: rawTask.actual_hours || 0, // 确保actual_hours不为空
      progress: rawTask.progress || 0, // 确保progress不为空  0-100  百分比
      tags: rawTask.tags || [] as string[], // 确保tags为数组类型
      due_date: rawTask.due_date || null, // 确保due_date不为空字符串
      start_date: rawTask.start_date || '', // 确保start_date不为空
      completed_at: rawTask.completed_at || '', // 确保completed_at不为空
      created_at: rawTask.created_at || '', // 确保created_at不为空
      updated_at: rawTask.updated_at || '', // 确保updated_at不为空
      version: rawTask.version || 0, // 确保version不为空

      // 兼容旧版本字段
      category: rawTask.category || null, // 任务类型旧版本字段，可能为null
      parent: rawTask.parent || '', // 确保parent不为空
      subtasks: rawTask.subtasks || [], // 确保subtasks为数组类型
      comments: rawTask.comments || [], // 确保comments为数组类型
      attachments: rawTask.attachments || [], // 确保attachments为数组类型
      history: rawTask.history || [], // 确保history为数组类型
      watchers: rawTask.watchers || [] // 确保watchers为数组类型
    }));
    
    // 将任务分配到不同的列
    columns.value.forEach(column => {
      column.tasks = tasks.filter((task: Task) => task.status === column.status);
    });
    
    // 从加载的任务中提取常用标签
    loadCommonTags(tasks);
  } catch (error) {
    console.error('加载任务失败:', error);
    // 清空所有列的任务
    columns.value.forEach(column => {
      column.tasks = [];
    });
    commonTags.value = [];
    ElMessage.error(taskErrorHandler.list.getErrorMessage(error));
  }
};

const refreshTasks = async () => {
  try {
    await loadTasks();
  } catch (error) {
    console.error('刷新任务失败:', error);
    ElMessage.error(taskErrorHandler.list.getErrorMessage(error));
  }
};

// 打开创建任务对话框
const openCreateTaskDialog = async () => {
  // 确保项目和用户数据已加载
  if (projects.value.length === 0 || users.value.length === 0) {
    await Promise.all([loadProjects(), loadUsers()]);
  }
  
  // 重置编辑状态并打开对话框
  editingTask.value = null;
  showCreateDialog.value = true;
};

// 返回功能
const goBack = () => {
  router.go(-1);
};

// 添加全局点击事件监听器，用于关闭右键菜单
const handleGlobalClick = (event: MouseEvent) => {
  // 如果右键菜单可见，且点击的不是右键菜单本身，则关闭右键菜单
  if (contextMenuVisible.value) {
    const contextMenu = document.querySelector('.context-menu');
    if (contextMenu && !contextMenu.contains(event.target as Node)) {
      closeContextMenu();
    }
  }
};

// 处理全局右键菜单事件
const handleGlobalContextMenu = (event: MouseEvent) => {
  // 只有在任务卡片外部点击右键时才关闭菜单
  const taskCards = document.querySelectorAll('.task-card');
  let isOnTaskCard = false;
  
  taskCards.forEach(card => {
    if (card.contains(event.target as Node)) {
      isOnTaskCard = true;
    }
  });
  
  if (!isOnTaskCard) {
    closeContextMenu();
  }
};

onMounted(() => {
  console.log('🚀 TaskBoard 组件已挂载，开始加载数据...');
  // 加载项目、用户和任务数据
  loadProjects();
  loadUsers();
  loadTasks();
  
  // 添加全局点击事件监听器，用于关闭右键菜单
  document.addEventListener('click', handleGlobalClick);
  document.addEventListener('contextmenu', handleGlobalContextMenu);
  
  // 添加全局拖拽事件监听器用于调试
  console.log('🔧 添加全局拖拽事件监听器...');
});

// 组件卸载前移除全局事件监听器
onBeforeUnmount(() => {
  document.removeEventListener('click', handleGlobalClick);
  document.removeEventListener('contextmenu', handleGlobalContextMenu);
});
</script>

<style scoped lang="less">
@import '@/styles/tasks/task-board.less';

/* 右键菜单样式 */
.context-menu {
  position: fixed;
  z-index: 2000;
  background: var(--bg-card, #ffffff);
  border: 1px solid var(--border, #dcdfe6);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  padding: 8px 0;
  min-width: 160px;
  
  .context-menu-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    cursor: pointer;
    transition: background-color 0.2s;
    color: var(--text-1, #303133);
    
    &:hover {
      background-color: var(--hover, #f5f7fa);
    }
    
    .el-icon {
      margin-right: 8px;
      font-size: 16px;
    }
    
    span {
      font-size: 14px;
    }
  }
}

/* 右键菜单遮罩层 */
.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1999;
  background: transparent;
}
</style>
