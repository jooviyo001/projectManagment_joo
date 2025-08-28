<template>
  <el-dialog
    :model-value="visible"
    width="1200px"
    @update:model-value="(val) => emit('update:visible', val)"
    @close="handleClose"
    :class="['modern-task-detail-dialog', { 'dark-mode': isDarkMode }]"
    :show-close="false"
  >
    <template #header>
      <div class="modern-dialog-header">
        <div class="header-main">
          <div class="task-icon">
            <el-icon><Document /></el-icon>
          </div>
          <div class="task-title-section">
            <h1 class="task-title">{{ task?.title || '任务详情' }}</h1>
            <div class="task-meta">
              <span class="task-id">#{{ task?.id }}</span>
              <el-divider direction="vertical" />
              <span class="created-time">创建于 {{ formatDate(task?.created_at) }}</span>
            </div>
          </div>
        </div>
        <div class="header-actions">
          <div class="status-badge" :class="`status-${task?.status}`">
            <el-icon v-if="task?.status === 'done'">
              <CircleCheck />
            </el-icon>
            <el-icon v-else-if="task?.status === 'in_progress'">
              <Loading />
            </el-icon>
            <el-icon v-else><Clock /></el-icon>
            <span>{{ getStatusText(task?.status || '') }}</span>
          </div>
          <el-button type="primary" @click="handleEdit" v-if="canEdit" size="large" class="edit-btn">
            <el-icon><Edit /></el-icon>
            编辑任务
          </el-button>
          <el-button @click="handleClose" size="large" class="close-btn">
            <el-icon><Close /></el-icon>
          </el-button>
        </div>
      </div>
    </template>

    <div v-if="task" class="modern-task-detail-content">
      <div class="content-layout">
        <!-- 左侧主要内容 -->
        <div class="main-content">
          <!-- 任务描述卡片 -->
          <div class="detail-card description-card">
            <div class="card-header">
              <div class="card-title">
                <el-icon><Document /></el-icon>
                <span>任务描述</span>
              </div>
            </div>
            <div class="card-content">
              <div 
                class="description-content"
                v-html="task.description || '<div class=&quot;empty-description&quot;><el-icon><InfoFilled /></el-icon><span>暂无任务描述</span></div>'"
              ></div>
            </div>
          </div>

          <!-- 时间轴卡片 -->
          <div class="detail-card timeline-card">
            <div class="card-header">
              <div class="card-title">
                <el-icon><Calendar /></el-icon>
                <span>时间安排</span>
              </div>
            </div>
            <div class="card-content">
              <div class="timeline-container">
                <div class="timeline-item">
                  <div class="timeline-dot start"></div>
                  <div class="timeline-content">
                    <div class="timeline-label">开始时间</div>
                    <div class="timeline-value">{{ formatDateTime(task.start_date) }}</div>
                  </div>
                </div>
                <div class="timeline-item">
                  <div class="timeline-dot due" :class="{ 'overdue': isOverdue(task.due_date) }"></div>
                  <div class="timeline-content">
                    <div class="timeline-label">截止时间</div>
                    <div class="timeline-value" :class="{ 'overdue-text': isOverdue(task.due_date) }">
                      {{ formatDateTime(task.due_date) }}
                      <el-tag v-if="isOverdue(task.due_date)" type="danger" size="small" class="overdue-tag">
                        <el-icon><Warning /></el-icon>
                        已逾期
                      </el-tag>
                    </div>
                  </div>
                </div>
                <div class="timeline-item">
                  <div class="timeline-dot created"></div>
                  <div class="timeline-content">
                    <div class="timeline-label">创建时间</div>
                    <div class="timeline-value">{{ formatDateTime(task.created_at) }}</div>
                  </div>
                </div>
                <div class="timeline-item">
                  <div class="timeline-dot updated"></div>
                  <div class="timeline-content">
                    <div class="timeline-label">更新时间</div>
                    <div class="timeline-value">{{ formatDateTime(task.updated_at) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 标签卡片 -->
          <div v-if="task.tags && task.tags.length > 0" class="detail-card tags-card">
            <div class="card-header">
              <div class="card-title">
                <el-icon><PriceTag /></el-icon>
                <span>任务标签</span>
              </div>
            </div>
            <div class="card-content">
              <div class="tags-container">
                <el-tag
                  v-for="(tag, index) in task.tags"
                  :key="index"
                  class="task-tag"
                  size="large"
                  type="primary"
                  effect="light"
                >
                  {{ tag }}
                </el-tag>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧信息面板 -->
        <div class="side-panel">
          <!-- 基本属性卡片 -->
          <div class="detail-card properties-card">
            <div class="card-header">
              <div class="card-title">
                <el-icon><InfoFilled /></el-icon>
                <span>基本属性</span>
              </div>
            </div>
            <div class="card-content">
              <div class="property-list">
                <div class="property-item">
                  <div class="property-label">
                    <el-icon><Flag /></el-icon>
                    <span>优先级</span>
                  </div>
                  <div class="property-value">
                    <el-tag 
                      :type="getPriorityType(task.priority)" 
                      :class="getPriorityClass(task.priority)"
                      size="large"
                      effect="dark"
                    >
                      <el-icon><Flag /></el-icon>
                      {{ getPriorityText(task.priority) }}
                    </el-tag>
                  </div>
                </div>
                
                <div class="property-item">
                  <div class="property-label">
                    <el-icon><Timer /></el-icon>
                    <span>预估工时</span>
                  </div>
                  <div class="property-value">
                    <span class="hours-value">
                      {{ task.estimated_hours ? `${task.estimated_hours} 小时` : '未设置' }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 分配信息卡片 -->
          <div class="detail-card assignment-card">
            <div class="card-header">
              <div class="card-title">
                <el-icon><UserIcon /></el-icon>
                <span>分配信息</span>
              </div>
            </div>
            <div class="card-content">
              <div class="assignment-list">
                <div class="assignment-item">
                  <div class="assignment-label">
                    <el-icon><UserIcon /></el-icon>
                    <span>当前责任人</span>
                  </div>
                  <div class="assignment-value">
                    <div class="user-info">
                      <el-avatar :size="32" class="user-avatar">
                        {{ getassignee_name().charAt(0) }}
                      </el-avatar>
                      <span class="user-name">{{ getassignee_name() }}</span>
                    </div>
                  </div>
                </div>
                
                <div class="assignment-item">
                  <div class="assignment-label">
                    <el-icon><Folder /></el-icon>
                    <span>所属项目</span>
                  </div>
                  <div class="assignment-value">
                    <div class="project-info">
                      <el-icon class="project-icon"><Folder /></el-icon>
                      <span class="project-name">{{ getpermission_name() }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 项目详情卡片 -->
          <div v-if="projectInfo" class="detail-card project-card">
            <div class="card-header">
              <div class="card-title">
                <el-icon><Folder /></el-icon>
                <span>项目详情</span>
              </div>
            </div>
            <div class="card-content">
              <div class="project-details">
                <div class="project-name">{{ projectInfo.name }}</div>
                <div v-if="projectInfo.description" class="project-description">
                  {{ projectInfo.description }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose" size="large">
          <el-icon><Close /></el-icon>
          关闭
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { 
  Document, 
  Flag, 
  EditPen, 
  CircleCheck, 
  Loading, 
  Clock, 
  Warning, 
  InfoFilled, 
  User as UserIcon, 
  Folder, 
  Calendar, 
  Timer, 
  PriceTag, 
  Close, 
  Edit,
  Check
} from '@element-plus/icons-vue';
import type { Task } from '@/api/tasks';
import type { Project, User } from '@/types';

interface Props {
  visible: boolean;
  task?: Task | null;
  projects: Project[] | any;  // 允许任何类型，我们会在内部处理
  users: User[] | any;        // 允许任何类型，我们会在内部处理
  canEdit?: boolean;
}

interface Emits {
  'update:visible': [visible: boolean];
  edit: [task: Task];
  close: [];
}

const props = withDefaults(defineProps<Props>(), {
  canEdit: true
});
const emit = defineEmits<Emits>();

// 检测夜间模式
const isDarkMode = inject('isDarkMode', false);

// 计算属性：确保 projects 和 users 是数组
const projectsArray = computed(() => {
  return Array.isArray(props.projects) ? props.projects : [];
});

const usersArray = computed(() => {
  return Array.isArray(props.users) ? props.users : [];
});

// 计算属性
const projectInfo = computed(() => {
  if (!props.task) return null;
  
  // 使用 project_id 从 projects 列表中查找，或者直接使用 permission_name
  const project_id = props.task.project_id;
  if (project_id && projectsArray.value.length > 0) {
    return projectsArray.value.find(p => p.id === project_id);
  }
  
  // 如果有 permission_name，创建一个简单的项目对象
  if (props.task.project_name) {
    return { 
      id: project_id || '', 
      name: props.task.project_name,
      description: undefined,
      status: 'active' as const,
      priority: 'medium' as const,
      created_at: '',
      updated_at: ''
    } as Project;
  }
  
  return null;
});

const assigneeInfo = computed(() => {
  if (!props.task) return null;
  
  // 使用 assignee_id 从 users 列表中查找，或者直接使用 assignee_name
  const assignee_id = props.task.assignee_id;
  if (assignee_id && usersArray.value.length > 0) {
    return usersArray.value.find(u => u.id === assignee_id);
  }
  
  // 如果有 assignee_name，创建一个简单的用户对象
  if (props.task.assignee_name) {
    return { id: assignee_id || '', username: props.task.assignee_name, name: props.task.assignee_name };
  }
  
  return null;
});

// 工具函数
const getassignee_name = () => {
  if (!props.task) return '未分配';
  
  // 优先使用计算属性的结果
  if (assigneeInfo.value) {
    return assigneeInfo.value.name || assigneeInfo.value.username || '未知用户';
  }
  
  // 如果计算属性没有结果，尝试直接从任务数据获取
  if (props.task.assignee_name) {
    return props.task.assignee_name;
  }
  
  return '未分配';
};

const getpermission_name = () => {
  if (!props.task) return '未设置';
  
  // 优先使用计算属性的结果
  if (projectInfo.value) {
    return projectInfo.value.name || '未知项目';
  }
  
  // 如果计算属性没有结果，尝试直接从任务数据获取
  if (props.task.project_name) {
    return props.task.project_name;
  }
  
  return '未设置';
};

const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    todo: '',
    in_progress: 'warning',
    review: 'primary',
    done: 'success',
    cancelled: 'danger'
  };
  return statusMap[status] || '';
};

const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    review: '审核中',
    done: '已完成',
    cancelled: '已取消'
  };
  return statusMap[status] || status;
};

const getPriorityType = (priority: string) => {
  const priorityMap: Record<string, string> = {
    low: 'info',
    medium: '',
    high: 'warning',
    urgent: 'danger'
  };
  return priorityMap[priority] || '';
};

const getPriorityText = (priority: string) => {
  const priorityMap: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急'
  };
  return priorityMap[priority] || priority;
};

const getPriorityClass = (priority: string) => {
  const priorityMap: Record<string, string> = {
    low: 'priority-low',
    medium: 'priority-medium',
    high: 'priority-high',
    urgent: 'priority-urgent'
  };
  return priorityMap[priority] || 'priority-medium';
};

const isOverdue = (due_date?: string | null) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

const formatDate = (date?: string | Date | null) => {
  if (!date) return '未设置';
  return new Date(date).toLocaleDateString('zh-CN');
};

const formatDateTime = (date?: string | Date | null) => {
  if (!date) return '未设置';
  return new Date(date).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

// 事件处理
const handleClose = () => {
  emit('update:visible', false);
  emit('close');
};

const handleEdit = () => {
  if (props.task) {
    emit('edit', props.task);
  }
};
</script>

<style scoped lang="less">
@import '@/styles/tasks/TaskDetail.less';
</style>