<template>
  <div class="modern-task-table">
    <!-- 批量操作工具栏 -->
    <div v-if="showBatchActions" class="batch-actions-bar">
      <div class="batch-info">
        <div class="selection-badge">
          <span class="count">{{ selectedTasks.length }}</span>
          <span class="text">个任务已选择</span>
        </div>
        <el-button link type="primary" @click="clearSelection" class="clear-btn">
          <el-icon><Close /></el-icon>
          清除选择
        </el-button>
      </div>
      <div class="batch-buttons">
        <el-dropdown @command="batchUpdateStatus" class="modern-dropdown">
          <el-button type="primary" class="modern-btn">
            <el-icon><Edit /></el-icon>
            批量更改状态
            <el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu class="modern-dropdown-menu">
              <el-dropdown-item command="todo">
                <div class="status-item">
                  <div class="status-dot todo"></div>
                  待办
                </div>
              </el-dropdown-item>
              <el-dropdown-item command="in_progress">
                <div class="status-item">
                  <div class="status-dot in-progress"></div>
                  进行中
                </div>
              </el-dropdown-item>
              <el-dropdown-item command="review">
                <div class="status-item">
                  <div class="status-dot review"></div>
                  审核中
                </div>
              </el-dropdown-item>
              <el-dropdown-item command="done">
                <div class="status-item">
                  <div class="status-dot done"></div>
                  已完成
                </div>
              </el-dropdown-item>
              <el-dropdown-item command="cancelled">
                <div class="status-item">
                  <div class="status-dot cancelled"></div>
                  已取消
                </div>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-dropdown @command="batchAssignTasks" class="modern-dropdown">
          <el-button type="success" class="modern-btn">
            <el-icon><User /></el-icon>
            批量分配
            <el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu class="modern-dropdown-menu">
              <div class="user-search-container">
                <el-input
                  v-model="userSearchKeyword"
                  placeholder="搜索成员..."
                  size="small"
                  clearable
                  @click.stop
                >
                  <template #prefix>
                    <el-icon><User /></el-icon>
                  </template>
                </el-input>
              </div>
              <div class="user-list-container">
                <el-dropdown-item v-for="user in filteredUsers" :key="user.id" :command="user.id">
                  <div class="user-option">
                    <div class="user-avatar">
                      {{ getUserInitial(user.name || user.username) }}
                    </div>
                    <div class="user-info">
                      <span class="user-name">{{ user.name || user.username }}</span>
                      <span class="user-role">{{ getRoleText(user.role) }}</span>
                    </div>
                  </div>
                </el-dropdown-item>
                <div v-if="filteredUsers.length === 0" class="no-users-found">
                  <span>未找到匹配的成员</span>
                </div>
              </div>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button type="danger" @click="batchDeleteTasks" class="modern-btn danger">
          <el-icon><Delete /></el-icon>
          批量删除
        </el-button>
      </div>
    </div>

    <!-- 任务表格 -->
    <div class="table-container">
      <el-table
        ref="tableRef"
        :data="tasks"
        v-loading="loading"
        element-loading-text="加载任务中..."
        element-loading-background="rgba(255, 255, 255, 0.8)"
        @row-click="handleRowClick"
        @selection-change="handleSelectionChange"
        :fit="true"
        :table-layout="'fixed'"
        class="modern-table"
        :row-class-name="getRowClassName"
      >
        <el-table-column type="selection" width="50" />
        
        <el-table-column prop="title" label="任务标题" min-width="150" max-width="280" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="task-title-cell">
              <div class="title-content">
                <h4 class="task-title clickable-title" @click.stop="viewTaskDetail(row)">
                  {{ row.title }}
                  <el-icon class="detail-icon"><View /></el-icon>
                </h4>
                <div class="task-meta">
                  <el-tag
                    v-if="isOverdue(row.due_date)"
                    type="danger"
                    size="default"
                    class="overdue-tag"
                    effect="dark"
                  >
                    <el-icon><Warning /></el-icon>
                    逾期
                  </el-tag>
                </div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="permission_name" label="项目" min-width="100" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="project-cell">
              <div class="project-icon">
                <el-icon><Folder /></el-icon>
              </div>
              <span class="project-name">{{ row.permission_name || '-' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="assignee_name" label="当前责任人" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div v-if="row.assignee_name" class="assignee-cell">
              <el-avatar :size="28" class="modern-avatar">
                {{ getAssigneeInitial(row.assignee_name) }}
              </el-avatar>
              <div class="assignee-info">
                <span class="assignee-name">{{ row.assignee_name }}</span>
                <span class="assignee-role">成员</span>
              </div>
            </div>
            <div v-else class="unassigned-cell">
              <el-avatar :size="28" class="unassigned-avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <span class="text-placeholder">未分配</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="reporter_name" label="创建人" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div v-if="row.reporter_name" class="reporter-cell">
              <el-avatar :size="28" class="modern-avatar reporter-avatar">
                {{ getReporterInitial(row.reporter_name) }}
              </el-avatar>
              <div class="reporter-info">
                <span class="reporter-name">{{ row.reporter_name }}</span>
                <span class="reporter-role">创建者</span>
              </div>
            </div>
            <div v-else class="unknown-reporter-cell">
              <el-avatar :size="28" class="unknown-avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <span class="text-placeholder">未知</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="priority" label="优先级" width="100">
          <template #default="{ row }">
            <div class="priority-cell">
              <div class="priority-indicator" :class="getPriorityClass(row.priority)">
                <div class="priority-dot"></div>
                <span class="priority-text">{{ getPriorityText(row.priority) }}</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="tags" label="标签" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="tags-cell">
              <div v-if="row.tags && row.tags.length > 0" class="tags-container">
                <el-tag
                  v-for="(tag, index) in row.tags.slice(0, 2)"
                  :key="index"
                  size="small"
                  class="tag-item"
                  :type="getTagType(tag)"
                >
                  {{ tag }}
                </el-tag>
                <el-tooltip
                  v-if="row.tags.length > 2"
                  :content="row.tags.slice(2).join(', ')"
                  placement="top"
                >
                  <el-tag size="small" class="tag-more">
                    +{{ row.tags.length - 2 }}
                  </el-tag>
                </el-tooltip>
              </div>
              <span v-else class="no-tags">无标签</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="状态" width="130">
          <template #default="{ row }">
            <el-dropdown @command="(status) => quickChangeStatus(row, status)" trigger="click" class="status-dropdown">
              <div class="status-cell" :class="getStatusClass(row.status)">
                <div class="status-indicator">
                  <div class="status-dot"></div>
                  <span class="status-text">{{ getStatusText(row.status) }}</span>
                  <el-icon class="dropdown-icon"><ArrowDown /></el-icon>
                </div>
              </div>
              <template #dropdown>
                <el-dropdown-menu class="modern-dropdown-menu">
                  <el-dropdown-item command="todo" :disabled="row.status === 'todo'">
                    <div class="status-item">
                      <div class="status-dot todo"></div>
                      待办
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="in_progress" :disabled="row.status === 'in_progress'">
                    <div class="status-item">
                      <div class="status-dot in-progress"></div>
                      进行中
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="review" :disabled="row.status === 'review'">
                    <div class="status-item">
                      <div class="status-dot review"></div>
                      审核中
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="done" :disabled="row.status === 'done'">
                    <div class="status-item">
                      <div class="status-dot done"></div>
                      已完成
                    </div>
                  </el-dropdown-item>
                  <el-dropdown-item command="cancelled" :disabled="row.status === 'cancelled'">
                    <div class="status-item">
                      <div class="status-dot cancelled"></div>
                      已取消
                    </div>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>

        <el-table-column prop="start_date" label="开始时间" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="date-cell">
              <el-icon class="date-icon"><Clock /></el-icon>
              <div class="date-content">
                <span class="date-text">
                  {{ formatDateWithTime(row.start_date) }}
                </span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="due_date" label="截止时间" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="date-cell">
              <el-icon class="date-icon"><Calendar /></el-icon>
              <div class="date-content">
                <span class="date-text" :class="{ 'overdue': isOverdue(row.due_date) }">
                  {{ formatDateWithTime(row.due_date) }}
                </span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="创建时间" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="date-cell">
              <el-icon class="date-icon"><Clock /></el-icon>
              <span class="date-text">{{ formatDateWithTime(row.created_at) }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-tooltip content="分配责任人" placement="top">
                <el-dropdown @command="(userId) => assignTask(row, userId)" class="assign-dropdown">
                  <el-button size="default" type="success" class="action-btn assign-btn">
                    <el-icon><User /></el-icon>
                    分配
                    <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu class="assign-dropdown-menu">
                      <div class="user-search-container">
                        <el-input
                          v-model="userSearchKeyword"
                          placeholder="搜索成员..."
                          size="small"
                          clearable
                          prefix-icon="Search"
                          class="user-search-input"
                        />
                      </div>
                      <div class="user-list-container">
                        <el-dropdown-item v-for="user in filteredUsers" :key="user.id" :command="user.id">
                          <div class="user-option">
                            <div class="user-avatar">
                              {{ getUserInitial(user.name || user.username) }}
                            </div>
                            <div class="user-info">
                              <span class="user-name">{{ user.name || user.username }}</span>
                              <span class="user-role">{{ getRoleText(user.role) }}</span>
                            </div>
                          </div>
                        </el-dropdown-item>
                        <div v-if="filteredUsers.length === 0" class="no-users-found">
                          <span>未找到匹配的成员</span>
                        </div>
                      </div>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </el-tooltip>
              <el-tooltip content="编辑任务" placement="top">
                <el-button size="default" type="primary" @click.stop="editTask(row)" class="action-btn edit-btn">
                  <el-icon><Edit /></el-icon>
                  编辑
                </el-button>
              </el-tooltip>
              <el-tooltip content="删除任务" placement="top">
                <el-button size="default" type="danger" @click.stop="deleteTask(row)" class="action-btn delete-btn">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页和统计信息 -->
    <div class="pagination-container">
      <div class="pagination-info">
        <div class="info-stats">
          <span class="total-count">共 {{ total }} 条记录</span>
          <span class="page-info">第 {{ currentPage }} 页，每页 {{ limit }} 条</span>
          <span v-if="hasSelectedTasks" class="selected-info">已选择 {{ selectedTasks.length }} 条</span>
        </div>
      </div>
      <el-pagination
        :current-page="currentPage"
        :page-size="limit"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        :disabled="loading"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        class="modern-pagination"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessageBox, ElMessage } from 'element-plus';
import { ArrowDown, View, User, Edit, Delete, Close, Warning, Folder, Calendar, Clock } from '@element-plus/icons-vue';
import { formatDate as utilFormatDate } from '@/utils/date';
import type { Task } from '@/api/tasks';
import { tasksApi } from '@/api/tasks';
import { TaskStatus } from '@/types/task';
import type { ElTable } from 'element-plus';
import { usersApi } from '@/api/users';

interface Props {
  tasks: Task[];
  loading: boolean;
  total: number;
  currentPage: number;
  limit: number;
}

interface Emits {
  'row-click': [task: Task];
  'view-detail': [task: Task];
  'edit-task': [task: Task];
  'delete-task': [task: Task];
  'quick-change-status': [task: Task, status: string];
  'batch-status-update': [tasks: Task[], status: string];
  'batch-delete': [tasks: Task[]];
  'refresh-tasks': [];
  'size-change': [size: number];
  'current-change': [page: number];
  'update:currentPage': [page: number];
  'update:limit': [size: number];
}

defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const selectedTasks = ref<Task[]>([]);
const tableRef = ref<InstanceType<typeof ElTable>>();
const users = ref<any[]>([]);
const userSearchKeyword = ref<string>('');

// 获取用户列表
const fetchUsers = async () => {
  try {
    const response = await usersApi.getUsers();
    users.value = response.data || [];
  } catch (error) {
    console.error('获取用户列表失败:', error);
    users.value = [];
  }
};

// 组件挂载时获取用户列表
onMounted(() => {
  fetchUsers();
});

// 用户相关工具函数
const getUserInitial = (name: string) => {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
};

const getRoleText = (role: string) => {
  const roleTexts: Record<string, string> = {
    super_admin: '超级管理员',
    admin: '管理员',
    manager: '项目经理',
    member: '普通成员',
    user: '注册用户',
  };
  return roleTexts[role] || '成员';
};

// 分配任务方法
const assignTask = async (task: Task, userId: string) => {
  try {
    const user = users.value.find(u => u.id === userId);
    const userName = user?.name || user?.username || '未知用户';
    
    await ElMessageBox.confirm(
      `确定要将任务"${task.title}"分配给 ${userName} 吗？`,
      '分配任务确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info'
      }
    );
    
    // 调用API分配任务
    await tasksApi.updateTask(task.id, { assignee_id: userId });
    ElMessage.success(`任务已成功分配给 ${userName}`);
    
    // 刷新任务列表
    emit('refresh-tasks');
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('分配任务失败:', error);
      ElMessage.error('分配任务失败，请重试');
    }
  }
};

// 计算属性
const showBatchActions = computed(() => selectedTasks.value.length > 0);
const hasSelectedTasks = computed(() => selectedTasks.value.length > 0);

// 筛选用户列表
const filteredUsers = computed(() => {
  if (!userSearchKeyword.value.trim()) {
    return users.value;
  }
  
  const keyword = userSearchKeyword.value.toLowerCase().trim();
  return users.value.filter(user => {
    const name = (user.name || user.username || '').toLowerCase();
    const username = (user.username || '').toLowerCase();
    const role = getRoleText(user.role).toLowerCase();
    
    return name.includes(keyword) || 
           username.includes(keyword) || 
           role.includes(keyword);
  });
});

// 工具函数
const isOverdue = (due_date: string | undefined) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

const formatDate = (date: string | undefined) => {
  if (!date) return '-';
  return utilFormatDate(date, 'YYYY-MM-DD');
};

const formatDateWithTime = (date: string | undefined) => {
  if (!date) return '-';
  return utilFormatDate(date, 'YYYY-MM-DD HH:mm:ss');
};

const getPriorityType = (priority: string) => {
  const types: Record<string, string> = {
    low: 'info',
    medium: 'primary',
    high: 'warning',
    urgent: 'danger'
  };
  return types[priority] || 'default';
};

const getPriorityClass = (priority: string) => {
  const classes: Record<string, string> = {
    low: 'low',
    medium: 'medium',
    high: 'high',
    urgent: 'urgent'
  };
  return classes[priority] || 'medium';
};

const getPriorityText = (priority: string) => {
  const texts: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急'
  };
  return texts[priority] || priority;
};

const getStatusType = (status: string) => {
  const types: Record<string, string> = {
    todo: 'info',
    in_progress: 'warning',
    review: 'primary',
    done: 'success',
    cancelled: 'danger'
  };
  return types[status] || 'default';
};

const getStatusClass = (status: string) => {
  const classes: Record<string, string> = {
    todo: 'todo',
    in_progress: 'in_progress',
    'in-progress': 'in-progress',
    review: 'review',
    done: 'done',
    cancelled: 'cancelled'
  };
  return classes[status] || 'todo';
};

const getRowClassName = ({ row }: { row: Task }) => {
  const classes: string[] = [];
  
  // 根据状态添加类名
  if (row.status === TaskStatus.DONE) {
    classes.push('completed-row');
  } else if (row.status === TaskStatus.IN_PROGRESS) {
    classes.push('in-progress-row');
  }
  
  // 根据是否逾期添加类名
  if (isOverdue(row.due_date)) {
    classes.push('overdue-row');
  }
  
  return classes.join(' ');
};

const getStatusText = (status: string) => {
  const texts: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    review: '审核中',
    done: '已完成',
    cancelled: '已取消'
  };
  return texts[status] || status;
};

const getTagType = (tag: string) => {
  // 根据标签内容返回不同的颜色类型
  const tagTypes: Record<string, string> = {
    '前端': 'primary',
    '后端': 'success',
    '测试': 'warning',
    '设计': 'danger',
    '文档': 'info',
    '优化': 'primary',
    '修复': 'warning',
    '新功能': 'success',
    '重构': 'info'
  };
  
  // 如果是预定义的标签，返回对应类型
  if (tagTypes[tag]) {
    return tagTypes[tag];
  }
  
  // 根据标签长度或首字符返回默认类型
  const hash = tag.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const types = ['primary', 'success', 'info', 'warning'];
  return types[hash % types.length];
};

const getassignee_name = (assignee_name: string | undefined) => {
  return assignee_name || '';
};

const getAssigneeInitial = (assignee_name: string | undefined) => {
  if (!assignee_name) return '?';
  return assignee_name.charAt(0).toUpperCase() || '?';
};

const getReporterInitial = (reporterName: string | undefined) => {
  if (!reporterName) return '?';
  return reporterName.charAt(0).toUpperCase() || '?';
};

// 事件处理
const handleRowClick = (task: Task) => {
  emit('row-click', task);
};

const viewTaskDetail = (task: Task) => {
  emit('view-detail', task);
};

const handleSelectionChange = (tasks: Task[]) => {
  selectedTasks.value = tasks;
};

const clearSelection = () => {
  selectedTasks.value = [];
  // 清除表格的选择状态
  if (tableRef.value) {
    tableRef.value.clearSelection();
  }
};

const editTask = (task: Task) => {
  emit('edit-task', task);
};

const deleteTask = (task: Task) => {
  emit('delete-task', task);
};

const quickChangeStatus = (task: Task, status: string) => {
  emit('quick-change-status', task, status);
};

const batchUpdateStatus = async (status: string) => {
  const statusText = getStatusText(status);
  const selectedCount = selectedTasks.value.length;
  
  if (selectedCount === 0) {
    ElMessage.warning('请先选择要更新的任务');
    return;
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要将选中的 ${selectedCount} 个任务的状态更改为"${statusText}"吗？`,
      '批量状态更改确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
        center: true
      }
    );
    
    // 用户确认后，直接调用API接口
    const taskIds = selectedTasks.value.map(task => task.id);
    
    try {
      await tasksApi.batchUpdateTaskStatus(taskIds, status as TaskStatus);
      ElMessage.success(`成功更新 ${selectedCount} 个任务的状态为"${statusText}"`);
      
      // 清除选择
      clearSelection();
      
      // 发出刷新事件，通知父组件重新加载数据
      emit('refresh-tasks');
    } catch (error) {
      console.error('批量更新任务状态失败', error);
      ElMessage.error('批量更新任务状态失败，请重试');
    }
  } catch {
    // 用户取消操作，不做任何处理
  }
};

const batchAssignTasks = async (userId: string) => {
  const selectedCount = selectedTasks.value.length;
  
  if (selectedCount === 0) {
    ElMessage.warning('请先选择要分配的任务');
    return;
  }
  
  const user = users.value.find(u => u.id === userId);
  const userName = user?.name || user?.username || '未知用户';
  
  try {
    await ElMessageBox.confirm(
      `确定要将选中的 ${selectedCount} 个任务分配给 "${userName}" 吗？`,
      '批量分配确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'info',
        center: true
      }
    );
    
    // 用户确认后，批量分配任务
    const taskIds = selectedTasks.value.map(task => task.id);
    
    try {
      // 批量更新任务的当前责任人
      await Promise.all(
        taskIds.map(taskId => 
          tasksApi.updateTask(taskId, { assignee_id: userId })
        )
      );
      
      ElMessage.success(`成功将 ${selectedCount} 个任务分配给 "${userName}"`);
      
      // 清除选择
      clearSelection();
      
      // 发出刷新事件，通知父组件重新加载数据
      emit('refresh-tasks');
    } catch (error) {
      console.error('批量分配任务失败:', error);
      ElMessage.error('批量分配任务失败，请重试');
    }
  } catch {
    // 用户取消操作，不做任何处理
  }
};

const batchDeleteTasks = () => {
  emit('batch-delete', selectedTasks.value);
  clearSelection();
};

const handleSizeChange = (size: number) => {
  emit('size-change', size);
  emit('update:limit', size);
};

const handleCurrentChange = (page: number) => {
  emit('current-change', page);
  emit('update:currentPage', page);
};
</script>

<style scoped lang="less">
.modern-task-table {
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;

  .batch-actions-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    background: linear-gradient(135deg, #f8f9ff 0%, #f0f2ff 100%);
    border-bottom: 1px solid #e4e7ed;

    .batch-info {
      display: flex;
      align-items: center;
      gap: 12px;

      .selection-badge {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        background: #409eff;
        color: white;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 500;

        .count {
          font-weight: 600;
        }
      }

      .clear-btn {
        font-size: 13px;
        padding: 4px 8px;
      }
    }

    .batch-buttons {
      display: flex;
      gap: 8px;

      .modern-btn {
        border-radius: 8px;
        font-weight: 500;
        transition: all 0.3s ease;

        &:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        &.danger {
          background: #f56565;
          border-color: #f56565;

          &:hover {
            background: #e53e3e;
            border-color: #e53e3e;
          }
        }
      }
    }
  }

  .table-container {
    .modern-table {
      .el-table__header {
        background: #fafbfc;

        th {
          background: #fafbfc !important;
          color: #606266;
          font-weight: 600;
          font-size: 13px;
          border-bottom: 2px solid #e4e7ed;
        }
      }

      .el-table__row {
        transition: all 0.3s ease;

        &:hover {
          background: #f8f9ff !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        &.completed-row {
          background: #f0f9ff;
          opacity: 0.8;
        }

        &.in-progress-row {
          background: #fffbf0;
        }

        &.overdue-row {
          background: #fef2f2;
        }
      }

      .task-title-cell {
        .title-content {
          .clickable-title {
            display: flex;
            align-items: center;
            gap: 6px;
            margin: 0;
            font-size: 14px;
            font-weight: 600;
            color: #303133;
            cursor: pointer;
            transition: all 0.3s ease;

            &:hover {
              color: #409eff;

              .detail-icon {
                opacity: 1;
                transform: translateX(2px);
              }
            }

            .detail-icon {
              opacity: 0;
              transition: all 0.3s ease;
              font-size: 12px;
            }
          }

          .task-meta {
            margin-top: 4px;

            .overdue-tag {
              font-size: 11px;
              padding: 2px 6px;
            }
          }
        }
      }

      .project-cell {
        display: flex;
        align-items: center;
        gap: 8px;

        .project-icon {
          color: #909399;
          font-size: 14px;
        }

        .project-name {
          font-size: 13px;
          color: #606266;
        }
      }

      .assignee-cell, .reporter-cell {
        display: flex;
        align-items: center;
        gap: 10px;

        .modern-avatar {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          font-weight: 600;
          font-size: 12px;
        }

        .reporter-avatar {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        }

        .assignee-info, .reporter-info {
          display: flex;
          flex-direction: column;

          .assignee-name, .reporter-name {
            font-size: 13px;
            font-weight: 500;
            color: #303133;
          }

          .assignee-role, .reporter-role {
            font-size: 11px;
            color: #909399;
          }
        }
      }

      .unassigned-cell, .unknown-reporter-cell {
        display: flex;
        align-items: center;
        gap: 10px;

        .unassigned-avatar, .unknown-avatar {
          background: #f5f7fa;
          color: #c0c4cc;
        }

        .text-placeholder {
          font-size: 13px;
          color: #c0c4cc;
          font-style: italic;
        }
      }

      .priority-cell {
        .priority-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;

          .priority-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
          }

          &.low {
            background: #e8f4fd;
            color: #409eff;

            .priority-dot {
              background: #409eff;
            }
          }

          &.medium {
            background: #f0f9ff;
            color: #67c23a;

            .priority-dot {
              background: #67c23a;
            }
          }

          &.high {
            background: #fdf6ec;
            color: #e6a23c;

            .priority-dot {
              background: #e6a23c;
            }
          }

          &.urgent {
            background: #fef0f0;
            color: #f56c6c;

            .priority-dot {
              background: #f56c6c;
            }
          }
        }
      }

      .tags-cell {
        .tags-container {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;

          .tag-item {
            font-size: 11px;
            padding: 2px 6px;
            border-radius: 10px;
          }

          .tag-more {
            background: #f4f4f5;
            color: #909399;
            font-size: 10px;
            padding: 2px 5px;
          }
        }

        .no-tags {
          font-size: 12px;
          color: #c0c4cc;
          font-style: italic;
        }
      }

      .status-cell {
        cursor: pointer;
        transition: all 0.3s ease;

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border-radius: 16px;
          font-size: 12px;
          font-weight: 500;
          transition: all 0.3s ease;

          .status-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
          }

          .dropdown-icon {
            font-size: 10px;
            opacity: 0.7;
            transition: all 0.3s ease;
          }
        }

        &:hover .status-indicator {
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);

          .dropdown-icon {
            opacity: 1;
          }
        }

        &.todo .status-indicator {
          background: #f0f2f5;
          color: #606266;

          .status-dot {
            background: #909399;
          }
        }

        &.in_progress .status-indicator,
        &.in-progress .status-indicator {
          background: #fdf6ec;
          color: #e6a23c;

          .status-dot {
            background: #e6a23c;
          }
        }

        &.review .status-indicator {
          background: #e8f4fd;
          color: #409eff;

          .status-dot {
            background: #409eff;
          }
        }

        &.done .status-indicator {
          background: #f0f9ff;
          color: #67c23a;

          .status-dot {
            background: #67c23a;
          }
        }

        &.cancelled .status-indicator {
          background: #fef0f0;
          color: #f56c6c;

          .status-dot {
            background: #f56c6c;
          }
        }
      }

      .date-cell {
        display: flex;
        align-items: center;
        gap: 6px;

        .date-icon {
          color: #909399;
          font-size: 12px;
        }

        .date-content {
          .date-text {
            font-size: 12px;
            color: #606266;

            &.overdue {
              color: #f56c6c;
              font-weight: 500;
            }
          }
        }
      }

      .action-buttons {
        display: flex;
        gap: 6px;

        .action-btn {
          border-radius: 6px;
          font-size: 12px;
          padding: 6px 10px;
          transition: all 0.3s ease;

          &:hover {
            transform: translateY(-1px);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
          }

          &.assign-btn {
            background: #67c23a;
            border-color: #67c23a;
          }

          &.edit-btn {
            background: #409eff;
            border-color: #409eff;
          }

          &.delete-btn {
            background: #f56c6c;
            border-color: #f56c6c;
          }
        }
      }
    }
  }

  .pagination-container {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px;
    background: #fafbfc;
    border-top: 1px solid #e4e7ed;

    .pagination-info {
      .info-stats {
        display: flex;
        gap: 16px;
        font-size: 13px;
        color: #606266;

        .total-count {
          font-weight: 500;
        }

        .selected-info {
          color: #409eff;
          font-weight: 500;
        }
      }
    }

    .modern-pagination {
      :deep(.el-pagination__total) {
        font-size: 13px;
        color: #606266;
      }

      :deep(.el-pagination__sizes) {
        .el-select {
          .el-input__inner {
            font-size: 13px;
          }
        }
      }

      :deep(.el-pager) {
        li {
          border-radius: 6px;
          margin: 0 2px;
          transition: all 0.3s ease;

          &:hover {
            transform: translateY(-1px);
          }

          &.active {
            background: #409eff;
            color: white;
          }
        }
      }
    }
  }
}

// 下拉菜单样式
.modern-dropdown-menu {
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  border: 1px solid #e4e7ed;
  padding: 8px 0;

  .status-item {
    display: flex;
    align-items: center;
    gap: 8px;

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;

      &.todo {
        background: #909399;
      }

      &.in-progress {
        background: #e6a23c;
      }

      &.review {
        background: #409eff;
      }

      &.done {
        background: #67c23a;
      }

      &.cancelled {
        background: #f56c6c;
      }
    }
  }

  .user-search-container {
    padding: 8px 12px;
    border-bottom: 1px solid #e4e7ed;
    margin-bottom: 4px;

    .user-search-input {
      width: 100%;
    }
  }

  .user-list-container {
    max-height: 200px;
    overflow-y: auto;

    .user-option {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;

      .user-avatar {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 600;
      }

      .user-info {
        display: flex;
        flex-direction: column;

        .user-name {
          font-size: 13px;
          font-weight: 500;
          color: #303133;
        }

        .user-role {
          font-size: 11px;
          color: #909399;
        }
      }
    }

    .no-users-found {
      padding: 12px;
      text-align: center;
      color: #909399;
      font-size: 12px;
    }
  }
}

.assign-dropdown-menu {
  .user-search-container {
    padding: 8px 12px;
    border-bottom: 1px solid #e4e7ed;
    margin-bottom: 4px;
  }

  .user-list-container {
    max-height: 200px;
    overflow-y: auto;
  }
}
</style>
