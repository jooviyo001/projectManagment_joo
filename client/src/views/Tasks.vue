<template>
  <PermissionGuard :requiredPermissions="['task:read']">
    <div class="tasks-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-left">
          <div class="header-text">
            <h1 class="ellipse-title">任务管理</h1>
            <p>高效管理和跟踪您的任务进度</p>
          </div>
        </div>
        <div class="header-right">
          <el-button type="primary" @click="goToTaskBoard" size="default">
            <el-icon><Grid /></el-icon>
            个人任务看板
          </el-button>
        </div>
      </div>
    </div>

    <!-- 任务统计 -->
    <div class="task-stats">
      <div class="stats-item" @click="handleStatsFilter('')">
        <div class="stats-number">{{ tasks.length }}</div>
        <div class="stats-label">
          <el-icon><Document /></el-icon>
          全部任务
        </div>
      </div>
      <div class="stats-item" @click="handleStatsFilter('todo')">
        <div class="stats-number">{{ tasks.filter(t => t.status === TaskStatus.TODO).length }}</div>
        <div class="stats-label">
          <el-icon><Clock /></el-icon>
          待处理
        </div>
      </div>
      <div class="stats-item" @click="handleStatsFilter('in_progress')">
        <div class="stats-number">{{ tasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length }}</div>
        <div class="stats-label">
          <el-icon><Loading /></el-icon>
          进行中
        </div>
      </div>
      <div class="stats-item" @click="handleStatsFilter('done')">
        <div class="stats-number">{{ tasks.filter(t => t.status === TaskStatus.DONE).length }}</div>
        <div class="stats-label">
          <el-icon><Check /></el-icon>
          已完成
        </div>
      </div>
    </div>

    <!-- 搜索和筛选区域 -->
    <div class="search-bar">
      <TaskFilters
        v-model:searchQuery="searchQuery"
        v-model:statusFilter="statusFilter"
        v-model:priorityFilter="priorityFilter"
        v-model:projectFilter="projectFilter"
        v-model:assigneeFilter="assigneeFilter"
        v-model:showAdvancedSearch="showAdvancedSearch"
        v-model:advancedFilters="advancedFilters"
        :projects="projects"
        :users="users"
        :common-tags="commonTags"
        :loading-projects="loadingProjects"
        :loading-users="loadingUsers"
        @search="handleSearch"
        @filter="handleFilter"
        @advancedFilter="applyAdvancedSearch"
        @reset-advanced-search="resetAdvancedSearch"
      />
    </div>

    <!-- 任务列表 -->
    <div class="tasks-section">
      <div class="section-header">
        <h2 class="section-title">
          <el-icon><List /></el-icon>
          任务列表
          <span class="task-count">({{ filteredTasks.length }})</span>
        </h2>
        <div class="section-actions">
          <div class="view-toggle">
            <el-button-group>
              <el-button 
                :type="viewMode === 'table' ? 'primary' : 'default'"
                @click="viewMode = 'table'"
                size="small"
              >
                <el-icon><Grid /></el-icon>
                表格
              </el-button>
              <el-button 
                :type="viewMode === 'card' ? 'primary' : 'default'"
                @click="viewMode = 'card'"
                size="small"
              >
                <el-icon><Menu /></el-icon>
                卡片
              </el-button>
            </el-button-group>
          </div>
          <el-button type="primary" @click="openCreateDialog">
            <el-icon><Plus /></el-icon>
            新建任务
          </el-button>
        </div>
      </div>
      
      <div class="tasks-content">
        <TaskTable
          v-if="viewMode === 'table'"
          :tasks="filteredTasks"
          :loading="loading"
          :selectedTasks="selectedTasks"
          :showBatchActions="showBatchActions"
          :projects="projects"
          :users="users"
          :currentPage="currentPage"
          :limit="limit"
          :total="total"
          @selection-change="handleSelectionChange"
          @clear-selection="clearSelection"
          @batch-update-status="batchUpdateStatus"
          @batch-delete="batchDeleteTasks"
          @refresh-tasks="refreshTasks"
          @quick-change-status="quickChangeStatus"
          @view-detail="openTaskDetail"
          @edit-task="editTask"
          @delete-task="deleteTask"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          class="task-table-enhanced"
        />
        
        <!-- 卡片视图 -->
        <div v-else class="tasks-grid">
          <div 
            v-for="task in paginatedTasks" 
            :key="task.id" 
            class="task-card"
            :class="{ 'task-overdue': isOverdue(task.due_date) }"
          >
            <div class="task-header">
              <div class="task-title">
                <h3 @click="openTaskDetail(task)">{{ task.title }}</h3>
                <el-dropdown @command="handleTaskAction" trigger="click">
                  <el-icon class="task-menu"><MoreFilled /></el-icon>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="{ action: 'assign', task }">
                        <el-icon><UserIcon /></el-icon>
                        分配
                      </el-dropdown-item>
                      <el-dropdown-item :command="{ action: 'edit', task }">
                        <el-icon><Edit /></el-icon>
                        编辑
                      </el-dropdown-item>
                      <el-dropdown-item :command="{ action: 'delete', task }" divided>
                        <el-icon><Delete /></el-icon>
                        删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              <div class="task-meta">
                <div class="task-tags">
                  <el-tag 
                    :type="getStatusType(task.status)" 
                    size="small"
                  >
                    {{ getStatusText(task.status) }}
                  </el-tag>
                  <el-tag 
                    :type="getPriorityType(task.priority)" 
                    size="small"
                  >
                    {{ getPriorityText(task.priority) }}
                  </el-tag>
                  <el-tag 
                    v-if="isOverdue(task.due_date)" 
                    type="danger" 
                    size="small"
                    class="overdue-tag"
                  >
                    已逾期
                  </el-tag>
                </div>
              </div>
            </div>
            
            <div class="task-body">
              <div class="task-description" v-if="task.description">
                {{ task.description }}
              </div>
              
              <div class="task-info-grid">
                <div class="info-item" v-if="task.project_name">
                  <el-icon><Folder /></el-icon>
                  <span class="label">项目:</span>
                  <span class="value">{{ task.project_name }}</span>  
                </div>
                
                <div class="info-item" v-if="task.assignee_name">
                   <el-icon><UserIcon /></el-icon>
                   <span class="label">当前责任人:</span>
                   <span class="value">{{ task.assignee_name }}</span>
                 </div>
                
                <div class="info-item" v-if="task.reporter_name">
                   <el-icon><UserIcon /></el-icon>
                   <span class="label">创建人:</span>
                   <span class="value">{{ task.reporter_name }}</span>
                 </div>
                
                <div class="info-item" v-if="task.start_date">
                  <el-icon><Clock /></el-icon>
                  <span class="label">开始时间:</span>
                  <span class="value">{{ formatDate(task.start_date) }}</span>
                </div>
                
                <div class="info-item" v-if="task.due_date">
                  <el-icon><Calendar /></el-icon>
                  <span class="label">截止时间:</span>
                  <span class="value">{{ formatDate(task.due_date) }}</span>
                </div>
                
                <div class="info-item" v-if="task.estimated_hours">
                  <el-icon><Timer /></el-icon>
                  <span class="label">预估工时:</span>
                  <span class="value">{{ task.estimated_hours }}h</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 分页 -->
        <div class="pagination" v-if="viewMode === 'card'">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="limit"
            :page-sizes="[10, 20, 50, 100]"
            :total="filteredTasks.length"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>
    </div>

    <!-- 任务表单对话框 -->
    <TaskForm
      v-model:visible="showCreateDialog"
      :editingTask="editingTask"
      :projects="projects"
      :users="users"
      :commonTags="commonTags"
      :loadingProjects="loadingProjects"
      :loadingUsers="loadingUsers"
      :loading="false"
      @submit="createTask"
      @close="resetTaskForm"
    />

    <!-- 任务详情对话框 -->
    <TaskDetail
      v-model:visible="showDetailDialog"
      :task="selectedTask"
      :projects="projects"
      :users="users"
      @edit="handleEditFromDetail"
      @close="showDetailDialog = false"
    />
  </div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { tasksApi } from '@/api/tasks';
import {
  Plus,
  Refresh,
  Filter,
  List,
  Grid,
  Menu,
  Document,
  Clock,
  Loading,
  Check,
  MoreFilled,
  Edit,
  Delete,
  Folder,
  User as UserIcon,
  Calendar,
  Timer,
} from '@element-plus/icons-vue';
import { Task } from '@/api/tasks';
import { TaskStatus, TaskType } from '@/types';
import { Priority, PRIORITY } from '@/constants/priority';
type TaskPriority = Priority;
import { Project, User, TaskForm as TaskFormType } from '@/types';
import { getProjects as getProjectsList, getProjectsPagination, type ProjectFilter } from '@/api/projects';
import { getUsers } from '@/api/users';
import { getUser, getCurrentUser as fetchCurrentUser } from '@/utils/auth';
import http from '@/utils/http';
import { taskErrorHandler } from '@/utils/errorHandler';
import TaskFilters from '@/components/tasks/TaskFilters.vue';
import TaskTable from '@/components/tasks/TaskTable.vue';
import TaskForm from '@/components/tasks/TaskForm.vue';
import TaskDetail from '@/components/tasks/TaskDetail.vue';
import PermissionGuard from '@/components/PermissionGuard.vue';
import { formatDate as utilFormatDate } from '@/utils/date';

const route = useRoute();
const router = useRouter();

const showCreateDialog = ref(false);
const showDetailDialog = ref(false);
const selectedTask = ref<Task | null>(null);
const searchQuery = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');
const projectFilter = ref('');
const assigneeFilter = ref('');
const currentPage = ref(1);
const limit = ref(20);
const total = ref(0);
const loading = ref(false);
const loadingProjects = ref(false);
const loadingUsers = ref(false);
const tasks = ref<Task[]>([]);
const projects = ref<Project[]>([]);
const users = ref<User[]>([]);
const commonTags = ref(['前端', '后端', '设计', '测试', '文档', '优化']);
const editingTask = ref<Task | null>(null);
const viewMode = ref<'table' | 'card'>('table');

// 批量操作相关
const selectedTasks = ref<Task[]>([]);


// 高级搜索相关
const showAdvancedSearch = ref(false);
const advancedFilters = reactive({
  reporter_id: '',
  due_date_range: null as [string, string] | null,
  created_date_range: null as [string, string] | null,
  tags: [] as string[],
  min_estimated_hours: null as number | null,
  max_estimated_hours: null as number | null,
  is_overdue: '',
});

// 计算属性
const filteredTasks = computed(() => {
  let filtered = tasks.value;

  // 搜索筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(task =>
      task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.project_name?.toLowerCase().includes(query) ||
      task.assignee_name?.toLowerCase().includes(query)
    );
  }

  // 状态筛选
  if (statusFilter.value) {
    filtered = filtered.filter(task => task.status === statusFilter.value);
  }

  // 优先级筛选
  if (priorityFilter.value) {
    filtered = filtered.filter(task => task.priority === priorityFilter.value);
  }

  // 项目筛选
  if (projectFilter.value) {
    filtered = filtered.filter(task => task.project_id === projectFilter.value);
  }

  // 当前责任人筛选
  if (assigneeFilter.value) {
    filtered = filtered.filter(task => task.assignee_id === assigneeFilter.value);
  }

  // 高级搜索筛选
  // 报告人筛选
  if (advancedFilters.reporter_id) {
    filtered = filtered.filter(task => task.reporter_id === advancedFilters.reporter_id);
  }

  // 截止日期范围筛选
  if (advancedFilters.due_date_range && advancedFilters.due_date_range.length === 2) {
    const [start_date, end_date] = advancedFilters.due_date_range;
    filtered = filtered.filter(task => {
      const due_date = task.due_date;
      if (!due_date) return false;
      const taskDate = new Date(due_date);
      return taskDate >= new Date(start_date) && taskDate <= new Date(end_date);
    });
  }

  // 创建日期范围筛选
  if (advancedFilters.created_date_range && advancedFilters.created_date_range.length === 2) {
    const [start_date, end_date] = advancedFilters.created_date_range;
    filtered = filtered.filter(task => {
      const createdDate = task.created_at;
      if (!createdDate) return false;
      const taskDate = new Date(createdDate);
      return taskDate >= new Date(start_date) && taskDate <= new Date(end_date);
    });
  }

  // 标签筛选
  if (advancedFilters.tags && advancedFilters.tags.length > 0) {
    filtered = filtered.filter(task => {
      const taskTags = task.tags || [];
      return advancedFilters.tags.some(tag => taskTags.includes(tag));
    });
  }

  // 工时范围筛选
  if (advancedFilters.min_estimated_hours !== null) {
    filtered = filtered.filter(task => {
      const hours = task.estimated_hours || 0;
      return hours >= advancedFilters.min_estimated_hours!;
    });
  }

  if (advancedFilters.max_estimated_hours !== null) {
    filtered = filtered.filter(task => {
      const hours = task.estimated_hours || 0;
      return hours <= advancedFilters.max_estimated_hours!;
    });
  }

  // 逾期状态筛选
  if (advancedFilters.is_overdue === 'true') {
    filtered = filtered.filter(task => {
      const due_date = task.due_date;
      return due_date && new Date(due_date) < new Date();
    });
  } else if (advancedFilters.is_overdue === 'false') {
    filtered = filtered.filter(task => {
      const due_date = task.due_date;
      return !due_date || new Date(due_date) >= new Date();
    });
  }

  return filtered;
});

const hasSelectedTasks = computed(() => selectedTasks.value.length > 0);
const showBatchActions = computed(() => hasSelectedTasks.value);
const selectedTaskIds = computed(() => selectedTasks.value.map(task => task.id));

// 卡片视图分页
const paginatedTasks = computed(() => {
  if (viewMode.value === 'table') return filteredTasks.value;
  
  const start = (currentPage.value - 1) * limit.value;
  const end = start + limit.value;
  return filteredTasks.value.slice(start, end);
});

// 分配任务方法
const assignTask = async (task: Task) => {
  try {
    const { value: userId } = await ElMessageBox.prompt(
      `请选择要分配给的用户（任务：${task.title}）`,
      '分配任务',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputType: 'text',
        inputPlaceholder: '请输入用户ID或选择用户',
        beforeClose: (action, instance, done) => {
          if (action === 'confirm') {
            if (!instance.inputValue) {
              ElMessage.error('请选择用户');
              return;
            }
          }
          done();
        }
      }
    );
    
    const user = users.value.find(u => u.id === userId || u.username === userId);
    if (!user) {
      ElMessage.error('用户不存在');
      return;
    }
    
    await ElMessageBox.confirm(
      `确定要将任务"${task.title}"分配给 ${user.name || user.username} 吗？`,
      '分配任务确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    
    // 调用API分配任务
    await tasksApi.updateTask(task.id, { assignee_id: user.id });
    ElMessage.success(`任务已成功分配给 ${user.name || user.username}`);
    
    // 刷新任务列表
    await refreshTasks();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('分配任务失败:', error);
      const errorMessage = taskErrorHandler.assignTask(error);
      ElMessage.error(errorMessage);
    }
  }
};

// 任务操作处理
const handleTaskAction = (command: { action: string; task: Task }) => {
  const { action, task } = command;
  
  if (action === 'edit') {
    editTask(task);
  } else if (action === 'delete') {
    deleteTask(task);
  } else if (action === 'assign') {
    assignTask(task);
  }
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

const getStatusType = (status: string) => {
  const types: Record<string, string> = {
    todo: 'info',
    in_progress: 'warning',
    review: 'primary',
    done: 'success',
    pending: 'info',
    cancelled: 'danger',
  };
  return types[status] || 'info';
};

const getStatusText = (status: string) => {
  const texts: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    review: '审核中',
    done: '已完成',
    cancelled: '已取消',
  };
  return texts[status] || status;
};

const formatDate = (date: string | undefined) => {
  if (!date) return '';
  return utilFormatDate(date, 'YYYY-MM-DD HH:mm:ss');
};

const isOverdue = (due_date: string | undefined) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};



// 跳转到新建任务页面
const goToCreateTask = () => {
  router.push({ name: 'TaskCreate' });
};

// 搜索防抖
let searchTimeout: number | null = null;

const handleSearch = () => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
  searchTimeout = setTimeout(() => {
    currentPage.value = 1;
    refreshTasks();
  }, 300);
};

const handleFilter = () => {
  currentPage.value = 1;
  refreshTasks();
};

const handleSizeChange = (size: number) => {
  limit.value = size;
  currentPage.value = 1;
  refreshTasks();
};

const handleCurrentChange = (page: number) => {
  currentPage.value = page;
  refreshTasks();
};

const openTaskDetail = (task: Task) => {
  selectedTask.value = task;
  showDetailDialog.value = true;
};

const editTask = async (task: Task) => {
  // 确保项目和用户数据已加载
  if (projects.value.length === 0 || users.value.length === 0) {
    await Promise.all([loadProjects(), loadUsers()]);
  }

  editingTask.value = task;
  showCreateDialog.value = true;
};

// 从任务详情对话框编辑任务
const handleEditFromDetail = async (task: Task) => {
  // 先关闭详情对话框
  showDetailDialog.value = false;
  // 然后打开编辑对话框
  await editTask(task);
};

const deleteTask = async (task: Task) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除任务"${task.title}"吗？此操作不可恢复。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    await tasksApi.deleteTask(task.id);
    ElMessage.success('任务删除成功');

    if (tasks.value.length === 1 && currentPage.value > 1) {
      currentPage.value--;
    }

    refreshTasks();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除任务失败:', error);
      const errorMessage = taskErrorHandler.deleteTask(error);
      ElMessage.error(errorMessage);
    }
  }
};

/* 创建或更新任务：规范化日期，确保必填字段 */
const createTask = async (formData: any) => {
  // 日期标准化工具
  const pad = (n: number) => String(n).padStart(2, '0');
  const toLocalISO = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const normalizeDate = (v: any): string | undefined => {
    if (!v) return undefined;
    if (v instanceof Date) return toLocalISO(v);
    if (typeof v === 'string') {
      const s = v.trim();
      // 支持 "YYYY-MM-DD HH:mm[:ss]" 或 "YYYY-MM-DDTHH:mm[:ss]"
      const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(:\d{2})?)$/);
      if (m) {
        const withT = s.replace(' ', 'T');
        return withT.length === 16 ? withT + ':00' : withT;
      }
      const d = new Date(s);
      if (!isNaN(d.getTime())) return toLocalISO(d);
      return undefined;
    }
    return undefined;
  };

  const startAt = normalizeDate((formData as any).start_date ?? (formData as any).startDate);
  const dueAt = normalizeDate((formData as any).due_date ?? (formData as any).dueDate);
  if (!dueAt) {
    ElMessage.error('请选择截止时间');
    return;
  }

  // 当前用户信息用于创建人/更新人字段（多重兜底 + 远程刷新）
  const getCurrentLocalUser = () => {
    try { return typeof getUser === 'function' ? (getUser() as any) : undefined; } catch { return undefined; }
  };
  let __u = getCurrentLocalUser();
  let currentId =
    __u?.id ||
    __u?.user?.id ||
    (window as any)?.__STORE__?.state?.user?.id ||
    localStorage.getItem('user_id') ||
    localStorage.getItem('uid') ||
    (formData?.assignee_id ?? '');
  let currentName =
    __u?.name ||
    __u?.username ||
    __u?.user?.name ||
    __u?.user?.username ||
    (users.value.find(u => u.id === currentId)?.name) ||
    '';

  if (!currentId) {
    try {
      const fetched = await fetchCurrentUser();
      __u = fetched as any;
      currentId = __u?.id || __u?.user?.id || '';
      currentName = __u?.name || __u?.username || __u?.user?.name || __u?.user?.username || '';
    } catch {}
  }

  if (!currentId) {
    ElMessage.error('无法获取当前用户ID，请重新登录后重试');
    return;
  }

  try {
    const taskData = {
      title: formData.title,
      description: formData.description,
      priority: formData.priority,
      type: formData.type || 'feature', // 添加必需的type属性
      status: (formData.status || TaskStatus.TODO) as TaskStatus,
      project_id: formData.project_id, // 修复字段名映射
      creator_id: currentId,
      creator_name: currentName,
      updater_id: currentId,
      updater_name: currentName,
      assignee_id: formData.assignee_id || undefined,
      start_date: startAt,
      due_date: dueAt,
      estimated_hours: Number(formData.estimatedHours ?? 0),
      tags: formData.tags || [],
      // 父任务ID，兼容多种表单字段命名
      parent_task_id: formData.parent_task_id || formData.parent_id || formData.parentTaskId || null,
    };

    if (editingTask.value) {
      await tasksApi.updateTask(editingTask.value.id, taskData);
      ElMessage.success('任务更新成功');
    } else {
      await tasksApi.createTask(taskData);
      ElMessage.success('任务创建成功');
    }

    showCreateDialog.value = false;
    resetTaskForm();
    refreshTasks();
  } catch (error: any) {
    console.error('任务操作失败:', error);
    const errorMessage = editingTask.value 
      ? taskErrorHandler.updateTask(error)
      : taskErrorHandler.createTask(error);
    ElMessage.error(errorMessage);
  }
};

// 重置任务表单
const resetTaskForm = () => {
  editingTask.value = null;
};

// 打开创建任务对话框
const openCreateDialog = async () => {
  if (projects.value.length === 0 || users.value.length === 0) {
    await Promise.all([loadProjects(), loadUsers()]);
  }

  resetTaskForm();
  showCreateDialog.value = true;
};

// 快速更改任务状态
const quickChangeStatus = async (task: Task, newStatus: string) => {
  try {
    await tasksApi.updateTaskStatus(task.id, newStatus as TaskStatus);
    ElMessage.success('任务状态更新成功');

    const taskIndex = tasks.value.findIndex(t => t.id === task.id);
    if (taskIndex !== -1) {
      tasks.value[taskIndex] = {
        ...tasks.value[taskIndex],
        status: newStatus as TaskStatus
      };
    }
  } catch (error: any) {
    console.error('更新任务状态失败:', error);
    const errorMessage = taskErrorHandler.updateTask(error);
    ElMessage.error(errorMessage);
  }
};

// 批量选择任务
const handleSelectionChange = (selection: Task[]) => {
  selectedTasks.value = selection;
  // showBatchActions 现在是计算属性，会自动更新
};

// 批量更新状态
const batchUpdateStatus = async (status: string) => {
  if (selectedTasks.value.length === 0) {
    ElMessage.warning('请先选择要操作的任务');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要将选中的 ${selectedTasks.value.length} 个任务状态更改为"${getStatusText(status)}"吗？`,
      '批量操作确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    await tasksApi.batchUpdateTaskStatus(selectedTaskIds.value, status as TaskStatus);
    ElMessage.success(`成功更新 ${selectedTasks.value.length} 个任务的状态`);

    selectedTasks.value = [];
    // showBatchActions 现在是计算属性，会自动更新
    refreshTasks();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('批量更新状态失败:', error);
      const errorMessage = taskErrorHandler.batchUpdate(error);
      ElMessage.error(errorMessage);
    }
  }
};

// 批量删除任务
const batchDeleteTasks = async () => {
  if (selectedTasks.value.length === 0) {
    ElMessage.warning('请先选择要删除的任务');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedTasks.value.length} 个任务吗？此操作不可恢复。`,
      '批量删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    const deletePromises = selectedTaskIds.value.map(id => tasksApi.deleteTask(id));
    await Promise.all(deletePromises);

    ElMessage.success(`成功删除 ${selectedTasks.value.length} 个任务`);

    selectedTasks.value = [];
    // showBatchActions 现在是计算属性，会自动更新
    refreshTasks();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error);
      const errorMessage = taskErrorHandler.batchDelete(error);
      ElMessage.error(errorMessage);
    }
  }
};

// 清除选择
const clearSelection = () => {
  selectedTasks.value = [];
  // showBatchActions 现在是计算属性，会自动更新
};

// 切换高级搜索面板
const toggleAdvancedSearch = () => {
  showAdvancedSearch.value = !showAdvancedSearch.value;
};

// 应用高级搜索
const applyAdvancedSearch = () => {
  currentPage.value = 1;
  refreshTasks();
};

// 重置高级搜索
const resetAdvancedSearch = () => {
  Object.assign(advancedFilters, {
    reporter_id: '',
    due_date_range: null,
    created_date_range: null,
    tags: [],
    min_estimated_hours: null,
    max_estimated_hours: null,
    is_overdue: '',
  });

  searchQuery.value = '';
  statusFilter.value = '';
  priorityFilter.value = '';
  projectFilter.value = '';
  assigneeFilter.value = '';

  currentPage.value = 1;
  refreshTasks();
};

// 快速筛选状态
const quickFilterStatus = (status: string) => {
  statusFilter.value = status;
  currentPage.value = 1;
  refreshTasks();
};

// 快速筛选优先级
const quickFilterPriority = (priority: string) => {
  priorityFilter.value = priority;
  currentPage.value = 1;
  refreshTasks();
};

// 统计筛选处理
const handleStatsFilter = (status: string) => {
  statusFilter.value = status;
  currentPage.value = 1;
  refreshTasks();
};

const refreshTasks = async () => {
  try {
    loading.value = true;
    console.log('刷新任务列表...');

    // 获取当前登录用户信息
    const currentUser = getUser();
    // const currentUserId = currentUser?.id;

    const params: any = {
       page: currentPage.value,
       limit: limit.value,
     };

     // 不需要默认传递当前用户ID作为assignee_id参数
     // if (currentUserId) {
     //   params.assignee_id = currentUserId;
     // }
     
     if (searchQuery.value?.trim()) {
       params.keyword = searchQuery.value.trim();
     }
     if (statusFilter.value) {
       params.status = statusFilter.value as TaskStatus;
     }
     if (priorityFilter.value) {
       params.priority = priorityFilter.value as TaskPriority;
     }
     if (projectFilter.value) {
       params.project_id = projectFilter.value;
     }
     // 如果用户手动选择了当前责任人筛选，则覆盖默认的assignee_id
     if (assigneeFilter.value) {
       params.assignee_id = assigneeFilter.value;
     }
     if (advancedFilters.reporter_id) {
       params.reporter_id = advancedFilters.reporter_id;
     }
     if (advancedFilters.due_date_range && advancedFilters.due_date_range.length === 2) {
       params.due_dateFrom = advancedFilters.due_date_range[0];
       params.due_dateTo = advancedFilters.due_date_range[1];
     }
     if (advancedFilters.created_date_range && advancedFilters.created_date_range.length === 2) {
       params.created_atFrom = advancedFilters.created_date_range[0];
       params.created_atTo = advancedFilters.created_date_range[1];
     }
     if (advancedFilters.tags && advancedFilters.tags.length > 0) {
       params.tags = advancedFilters.tags;
     }
     if (advancedFilters.min_estimated_hours !== undefined && advancedFilters.min_estimated_hours !== null) {
       params.minEstimatedHours = advancedFilters.min_estimated_hours;
     }
     if (advancedFilters.max_estimated_hours !== undefined && advancedFilters.max_estimated_hours !== null) {
       params.maxEstimatedHours = advancedFilters.max_estimated_hours;
     }
     if (advancedFilters.is_overdue) {
       params.isOverdue = advancedFilters.is_overdue;
     }

     console.log('任务查询参数:', params);

     const response = await tasksApi.getTasksPagination(params);
    console.log('任务列表API响应:', response);

    if (response && response.data) {
      let rawTasks: any[] = [];
      let totalCount = 0;

      // 处理分页数据结构
      if (response.data.records && Array.isArray(response.data.records)) {
        rawTasks = response.data.records;
        totalCount = response.data.total || rawTasks.length;
        console.log(`任务数据加载完成: ${rawTasks.length} 条记录，总计 ${totalCount} 条`);
      } else if (Array.isArray(response.data)) {
        rawTasks = response.data;
        totalCount = response.data.length;
        console.log(`任务数据加载完成: ${rawTasks.length} 条记录`);
      } else {
        console.warn('未识别的任务数据格式:', response.data);
        tasks.value = [];
        total.value = 0;
        return;
      }

      total.value = totalCount;
      await nextTick();

      tasks.value = rawTasks.map(rawTask => {
        const convertedTask: Task = {
          id: String(rawTask.id),
          title: rawTask.title,
          description: rawTask.description || '',
          status: rawTask.status as TaskStatus,
          priority: rawTask.priority as TaskPriority,
          type: (rawTask.type || 'feature') as TaskType,
          project_id: rawTask.project_id || rawTask.projectId,
          project_name: rawTask.project?.name || rawTask.permission_name || rawTask.project_name || '',
          assignee_id: rawTask.assignee_id || rawTask.assigneeId,
          assignee_name: rawTask.assignee?.name || rawTask.assignee?.username || rawTask.assignee_name || rawTask.assignee_name || '',
          assignee_avatar: rawTask.assignee?.avatar || rawTask.assigneeAvatar,
          reporter_id: rawTask.reporter_id || rawTask.reporterId,
          reporter_name: rawTask.reporter?.name || rawTask.reporter?.username || rawTask.reporterName || rawTask.reporter_name || '',
          parent_task_id: rawTask.parent_task_id || rawTask.parentTaskId, 
          estimated_hours: rawTask.estimated_hours || rawTask.estimatedHours,
          actual_hours: rawTask.actual_hours || rawTask.actual_hours,
          progress: rawTask.progress || 0,
          tags: rawTask.tags || [],
          due_date: rawTask.due_date || rawTask.due_date,
          start_date: rawTask.start_date || rawTask.start_date,
          completed_at: rawTask.completed_at || rawTask.completedAt,
          created_at: rawTask.created_at || rawTask.created_at,
          updated_at: rawTask.updated_at || rawTask.updated_at,
          version: rawTask.version || 0,
          
          // 添加 TaskTable 组件需要的字段别名
          permission_name: rawTask.project?.name || rawTask.permission_name || rawTask.project_name || '',
        };

        return convertedTask;
      });

      tasks.value.forEach((task, index) => {
        console.log(`任务 ${index + 1}:`, {
          id: task.id,
          title: task.title,
          status: task.status,
          priority: task.priority,
          project_name: task.project_name,
          assignee_name: task.assignee_name,
          due_date: task.due_date,
          start_date: task.start_date,
          completed_at: task.completed_at,
          created_at: task.created_at,
          updated_at: task.updated_at,
          version: task.version,
        });
      });
    } else {
      console.warn('任务API响应格式异常:', response);
      tasks.value = [];
      total.value = 0;
    }

    // 如果没有获取到任务数据，显示空状态
    if (tasks.value.length === 0) {
      console.log('没有获取到任务数据');
    }
  } catch (error: any) {
    console.error('加载任务失败:', error);
    tasks.value = [];
    total.value = 0;
    
    const errorMessage = taskErrorHandler.list.getErrorMessage(error);
    ElMessage.error(errorMessage);
  } finally {
    loading.value = false;
  }
};

 // 加载项目数据
const loadProjects = async () => {
  try {
    loadingProjects.value = true;
    console.log('=== 开始加载项目数据 ===');

    // 直接使用非分页接口，获取简化的项目列表（只包含ID和名称）
    try {
      const response = await getProjectsList({ limit: 100 });
      console.log('项目非分页API响应:', response);
      
      if (response.data && Array.isArray(response.data)) {
        // 简化的项目对象数组，只包含id和name
        projects.value = response.data.map(project => ({
          id: String(project.id),
          name: project.name || '未命名项目',
          // 添加任务表格组件所需的最小字段集
          description: '',
          status: 'active',
          priority: 'medium',
          progress: 0,
          owner_id: '',
          created_at: '',
          updated_at: ''
        }));
      } else {
        console.warn('项目数据格式不正确:', response.data);
        projects.value = [];
      }
    } catch (error) {
      console.error('项目列表接口调用失败:', error);
      projects.value = [];
    }

    console.log('处理后的项目列表:', projects.value);

    if (projects.value.length === 0) {
      console.log('没有获取到有效的项目数据');
      console.log('当前没有可用的项目');
    } else {
      console.log(`=== 项目数据加载完成: ${projects.value.length} 个项目 ===`);
    }
  } catch (error: any) {
    console.error('=== 加载项目数据失败 ===');
    console.error('错误详情:', error);

    projects.value = [];
    console.log('项目数据加载失败，设置为空数组');
    
    const errorMessage = taskErrorHandler.loadProjects.getErrorMessage(error);
    ElMessage.error(errorMessage);
  } finally {
    loadingProjects.value = false;
  }
};

// 加载用户数据
const loadUsers = async () => {
  if (loadingUsers.value) { console.log('用户加载中，跳过重复请求'); return; }
  if (users.value.length > 0) { return; }
  try {
    loadingUsers.value = true;
    console.log('=== 开始加载用户数据 ===');

    const response = await getUsers({
      status: 'active'
    });
    console.log('用户API响应:', response);

    if (response && response.data) {
      let userList: User[] = [];

      if (Array.isArray(response.data)) {
        userList = response.data;
        console.log('使用数组格式，用户数量:', userList.length);
      } else {
        console.warn('未识别的用户数据格式:', response.data);
        userList = [];
      }

      users.value = userList.map((user: any) => ({
        id: user.id,
        name: user.name || user.username || '未知用户',
        username: user.username || '',
        email: user.email || '',
        role: user.role || 'member',
        status: user.status || 'active',
        avatar: user.avatar || '',
        department_name: user.department || '',
        created_at: user.created_at || user.created_at || '',
        updated_at: user.updated_at || user.updated_at || '',
        ...(user && typeof user === 'object' ? user : {})
      }));

      console.log('处理后的用户列表:', users.value);
    } else {
      console.warn('用户API响应格式异常:', response);
      users.value = [];
    }

    console.log(`=== 用户数据加载完成: ${users.value.length} 个用户 ===`);

    if (users.value.length === 0) {
      console.log('没有获取到用户数据');
    }
  } catch (error: any) {
    console.error('=== 加载用户数据失败 ===');
    console.error('错误详情:', error);

    users.value = [];
    console.log('用户数据加载失败，设置为空数组');
    
    const errorMessage = taskErrorHandler.loadUsers.getErrorMessage(error);
    ElMessage.error(errorMessage);
  } finally {
    loadingUsers.value = false;
  }
};

// 跳转到个人任务看板
const goToTaskBoard = () => {
  router.push('/task-board');
};

onMounted(async () => {
  // 先加载项目和用户数据
  await Promise.all([
    loadProjects(),
    loadUsers()
  ]);

  // 处理URL参数 - 在项目数据加载完成后设置
  const project_id = route.query.project_id as string;
  if (project_id && projects.value.some(p => p.id === project_id)) {
    projectFilter.value = project_id;
    console.log('从URL参数设置项目筛选:', project_id);
  }

  // 最后加载任务数据
  await refreshTasks();
});
</script>

<style scoped lang="less">
@import '@/styles/tasks/TasksPage.less';
</style>
