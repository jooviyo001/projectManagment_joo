<template>
  <div class="task-management">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-left">
        <el-button 
          class="back-button" 
          @click="goBack"
          :icon="ArrowLeft"
          text
        >
          返回
        </el-button>
        <h1 class="page-title">
          {{ getPageTitle() }}
        </h1>
      </div>
      <div class="header-right" v-if="mode === 'view'">
        <el-button type="primary" @click="switchToEdit" :disabled="!canEdit">
          <el-icon><Edit /></el-icon>
          编辑任务
        </el-button>
      </div>
    </div>

    <!-- 任务表单/详情内容 -->
    <div class="page-content" v-loading="loading">
      <!-- 新增/编辑模式 -->
      <div v-if="mode === 'create' || mode === 'edit'" class="task-form-container">
        <el-form
          ref="formRef"
          :model="form"
          :rules="formRules"
          label-width="120px"
          class="task-form"
          size="large"
        >
          <!-- 基本信息 -->
          <div class="form-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><InfoFilled /></el-icon>
                基本信息
              </h3>
            </div>
            
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item label="任务标题" prop="title">
                  <el-input
                    v-model="form.title"
                    placeholder="请输入任务标题"
                    clearable
                  />
                </el-form-item>
              </el-col>
              
              <el-col :span="24">
                <el-form-item label="任务描述" prop="description">
                  <RichTextEditor
                    v-model="form.description"
                    placeholder="请输入任务描述"
                    height="200px"
                  />
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <!-- 任务属性 -->
          <div class="form-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><Operation /></el-icon>
                任务属性
              </h3>
            </div>
            
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item label="所属项目" prop="project_id">
                  <el-select
                    v-model="form.project_id"
                    placeholder="请选择所属项目"
                    filterable
                    style="width: 100%"
                  >
                    <el-option
                      v-for="project in projects"
                      :key="project.id"
                      :label="project.name"
                      :value="project.id"
                    >
                      <div class="option-item">
                        <el-icon><Folder /></el-icon>
                        <span>{{ project.name }}</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              
              <el-col :span="12">
                <el-form-item label="当前责任人" prop="assignee_id">
                  <el-select
                    v-model="form.assignee_id"
                    placeholder="请选择当前责任人"
                    filterable
                    clearable
                    style="width: 100%"
                  >
                    <el-option
                      v-for="user in users"
                      :key="user.id"
                      :label="user.name || user.username"
                      :value="user.id"
                    >
                      <div class="option-item">
                        <el-icon><User /></el-icon>
                        <span>{{ user.name || user.username }}</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              
              <el-col :span="12">
                <el-form-item label="任务状态" prop="status">
                  <el-select
                    v-model="form.status"
                    placeholder="请选择任务状态"
                    style="width: 100%"
                  >
                    <el-option label="待办" value="todo">
                      <div class="status-option">
                        <el-icon><Clock /></el-icon>
                        <span>待办</span>
                      </div>
                    </el-option>
                    <el-option label="进行中" value="in_progress">
                      <div class="status-option">
                        <el-icon><Loading /></el-icon>
                        <span>进行中</span>
                      </div>
                    </el-option>
                    <el-option label="审核中" value="review">
                      <div class="status-option">
                        <el-icon><View /></el-icon>
                        <span>审核中</span>
                      </div>
                    </el-option>
                    <el-option label="已完成" value="done">
                      <div class="status-option">
                        <el-icon><CircleCheck /></el-icon>
                        <span>已完成</span>
                      </div>
                    </el-option>
                    <el-option label="已取消" value="cancelled">
                      <div class="status-option">
                        <el-icon><CloseBold /></el-icon>
                        <span>已取消</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              
              <el-col :span="12">
                <el-form-item label="优先级" prop="priority">
                  <el-select
                    v-model="form.priority"
                    placeholder="请选择优先级"
                    style="width: 100%"
                  >
                    <el-option label="低" value="low">
                      <div class="priority-option priority-low">
                        <el-icon><Flag /></el-icon>
                        <span>低</span>
                      </div>
                    </el-option>
                    <el-option label="中" value="medium">
                      <div class="priority-option priority-medium">
                        <el-icon><Flag /></el-icon>
                        <span>中</span>
                      </div>
                    </el-option>
                    <el-option label="高" value="high">
                      <div class="priority-option priority-high">
                        <el-icon><Flag /></el-icon>
                        <span>高</span>
                      </div>
                    </el-option>
                    <el-option label="紧急" value="urgent">
                      <div class="priority-option priority-urgent">
                        <el-icon><Warning /></el-icon>
                        <span>紧急</span>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <!-- 时间安排 -->
          <div class="form-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><Calendar /></el-icon>
                时间安排
              </h3>
            </div>
            
            <el-row :gutter="24">
              <el-col :span="8">
                <el-form-item label="开始时间" prop="start_date">
                  <el-date-picker
                    v-model="form.start_date"
                    type="datetime"
                    placeholder="选择开始时间"
                    style="width: 100%"
                    format="YYYY-MM-DD HH:mm:ss"
                    value-format="YYYY-MM-DD HH:mm:ss"
                  />
                </el-form-item>
              </el-col>
              
              <el-col :span="8">
                <el-form-item label="截止时间" prop="due_date">
                  <el-date-picker
                    v-model="form.due_date"
                    type="datetime"
                    placeholder="选择截止时间"
                    style="width: 100%"
                    format="YYYY-MM-DD HH:mm:ss"
                    value-format="YYYY-MM-DD HH:mm:ss"
                    :default-time="new Date(2000, 1, 1, 18, 0, 0)"
                  />
                </el-form-item>
              </el-col>
              
              <el-col :span="8">
                <el-form-item label="预估工时" prop="estimated_hours">
                  <el-input-number
                    v-model="form.estimated_hours"
                    :min="0.5"
                    :max="1000"
                    :step="0.5"
                    :precision="1"
                    placeholder="输入工时"
                    style="width: 100%"
                  >
                    <template #append>小时</template>
                  </el-input-number>
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <!-- 标签信息 -->
          <div class="form-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><PriceTag /></el-icon>
                标签信息
              </h3>
            </div>
            
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item label="任务标签" prop="tags">
                  <el-select
                    v-model="form.tags"
                    multiple
                    filterable
                    allow-create
                    placeholder="选择或输入标签"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="tag in commonTags"
                      :key="tag"
                      :label="tag"
                      :value="tag"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
          </div>

          <!-- 操作按钮 -->
          <div class="form-actions">
            <el-button @click="handleCancel" size="large">
              <el-icon><Close /></el-icon>
              取消
            </el-button>
            <el-button type="primary" @click="handleSubmit" :loading="submitting" size="large">
              <el-icon><Check /></el-icon>
              {{ mode === 'create' ? '创建任务' : '更新任务' }}
            </el-button>
          </div>
        </el-form>
      </div>

      <!-- 查看模式 -->
      <div v-else-if="mode === 'view'" class="task-detail-container">
        <div v-if="task" class="task-detail">
          <!-- 基本信息 -->
          <div class="detail-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><InfoFilled /></el-icon>
                基本信息
              </h3>
              <el-tag 
                :type="getStatusType(task.status)" 
                size="large"
                class="status-tag"
              >
                <el-icon v-if="task.status === 'done'">
                  <CircleCheck />
                </el-icon>
                <el-icon v-else-if="task.status === 'in_progress'">
                  <Loading />
                </el-icon>
                <el-icon v-else><Clock /></el-icon>
                {{ getStatusText(task.status) }}
              </el-tag>
            </div>
            
            <div class="detail-content">
              <el-row :gutter="24">
                <el-col :span="24">
                  <div class="detail-item">
                    <label>任务标题：</label>
                    <span class="value">{{ task.title }}</span>
                  </div>
                </el-col>
                
                <el-col :span="24" v-if="task.description">
                  <div class="detail-item">
                    <label>任务描述：</label>
                    <div class="value description" v-html="task.description"></div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </div>

          <!-- 任务属性 -->
          <div class="detail-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><Operation /></el-icon>
                任务属性
              </h3>
            </div>
            
            <div class="detail-content">
              <el-row :gutter="24">
                <el-col :span="12">
                  <div class="detail-item">
                    <label>所属项目：</label>
                    <span class="value">{{ getpermission_name() }}</span>
                  </div>
                </el-col>
                
                <el-col :span="12">
                  <div class="detail-item">
                    <label>当前责任人：</label>
                    <span class="value">{{ getassignee_name() }}</span>
                  </div>
                </el-col>
                
                <el-col :span="12">
                  <div class="detail-item">
                    <label>优先级：</label>
                    <el-tag 
                      :type="getPriorityType(task.priority)" 
                      size="default"
                      :class="getPriorityClass(task.priority)"
                    >
                      <el-icon><Flag /></el-icon>
                      {{ getPriorityText(task.priority) }}
                    </el-tag>
                  </div>
                </el-col>
                
                <el-col :span="12">
                  <div class="detail-item">
                    <label>任务状态：</label>
                    <el-tag 
                      :type="getStatusType(task.status)" 
                      size="default"
                    >
                      {{ getStatusText(task.status) }}
                    </el-tag>
                  </div>
                </el-col>
              </el-row>
            </div>
          </div>

          <!-- 时间信息 -->
          <div class="detail-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><Calendar /></el-icon>
                时间安排
              </h3>
            </div>
            
            <div class="detail-content">
              <el-row :gutter="24">
                <el-col :span="8">
                  <div class="detail-item">
                    <label>开始时间：</label>
                    <span class="value">{{ formatDateTime(task.start_date) }}</span>
                  </div>
                </el-col>
                
                <el-col :span="8">
                  <div class="detail-item">
                    <label>截止时间：</label>
                    <span class="value" :class="{ 'overdue': isOverdue(task.due_date) }">
                      {{ formatDateTime(task.due_date) }}
                    </span>
                  </div>
                </el-col>
                
                <el-col :span="8">
                  <div class="detail-item">
                    <label>预估工时：</label>
                    <span class="value">
                      {{ task.estimated_hours ? `${task.estimated_hours} 小时` : '未设置' }}
                    </span>
                  </div>
                </el-col>
              </el-row>
              
              <el-row :gutter="24" style="margin-top: 16px;">
                <el-col :span="8">
                  <div class="detail-item">
                    <label>创建时间：</label>
                    <span class="value">{{ formatDateTime(task.created_at) }}</span>
                  </div>
                </el-col>
                
                <el-col :span="8">
                  <div class="detail-item">
                    <label>更新时间：</label>
                    <span class="value">{{ formatDateTime(task.updated_at) }}</span>
                  </div>
                </el-col>
                
                <el-col :span="8">
                  <!-- 空列，保持对齐 -->
                </el-col>
              </el-row>
            </div>
          </div>

          <!-- 标签信息 -->
          <div v-if="task.tags && task.tags.length > 0" class="detail-section">
            <div class="section-header">
              <h3 class="section-title">
                <el-icon><PriceTag /></el-icon>
                标签信息
              </h3>
            </div>
            
            <div class="detail-content">
              <div class="tags-container">
                <el-tag
                  v-for="(tag, index) in task.tags"
                  :key="index"
                  class="tag-item"
                  size="default"
                  type="info"
                >
                  {{ tag }}
                </el-tag>
              </div>
            </div>
          </div>
        </div>
        
        <div v-else class="empty-state">
          <el-empty description="任务不存在或已被删除" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import {
  Edit,
  InfoFilled,
  Operation,
  Calendar,
  PriceTag,
  Close,
  Check,
  Folder,
  User,
  Clock,
  Loading,
  CircleCheck,
  Flag,
  Warning,
  ArrowLeft,
  View,
  CloseBold
} from '@element-plus/icons-vue';
import type { Task } from '@/api/tasks';
import type { Project, User as UserType } from '@/types';
import { getTaskById, createTask, updateTask } from '@/api/tasks';
import { getProjects } from '@/api/projects';
import { getUsers } from '@/api/users';
import RichTextEditor from '@/components/common/RichTextEditor.vue';

// 任务状态映射
const statusMap = {
  todo: '待办',
  in_progress: '进行中',
  done: '已完成'
};

// 任务优先级映射
const priorityMap = {
  high: '高',
  medium: '中',
  low: '低'
};

// 任务表单字段
interface TaskForm {
  title: string; // 任务标题
  description: string; // 任务描述
  project_id: string; // 所属项目ID
  assignee_id: string; // 当前责任人ID
  status: string; // 任务状态
  priority: string; // 任务优先级
  start_date: Date | null; // 开始时间
  due_date: Date | null; // 截止时间
  estimated_hours: number | null; // 预估工时
  tags: string[]; // 标签
}

// 组件属性
interface Props {
  mode?: 'create' | 'edit' | 'view';
  taskId?: string;
  canEdit?: boolean;
}

// 组件事件
interface Emits {
  'task-created': [task: Task];
  'task-updated': [task: Task];
  'mode-changed': [mode: string];
}

// 组件参数
const props = withDefaults(defineProps<Props>(), {
  mode: 'create',
  canEdit: true
});

const emit = defineEmits<Emits>();

const route = useRoute();
const router = useRouter();

// 响应式数据
const loading = ref(false);
const submitting = ref(false);
const task = ref<Task | null>(null);
const projects = ref<Project[]>([]);
const users = ref<UserType[]>([]);
const commonTags = ref<string[]>(['前端', '后端', '测试', '设计', '文档', '优化', '修复']);

// 表单相关
const formRef = ref<FormInstance>();
const form = reactive<TaskForm>({
  title: '',
  description: '',
  project_id: '',
  assignee_id: '',
  status: 'todo',
  priority: 'medium',
  start_date: null,
  due_date: null,
  estimated_hours: null,
  tags: []
});

// 表单验证规则
const formRules: FormRules = {
  title: [
    { required: true, message: '请输入任务标题', trigger: 'blur' },
    { min: 2, max: 100, message: '标题长度在 2 到 100 个字符', trigger: 'blur' }
  ],
  project_id: [
    { required: true, message: '请选择所属项目', trigger: 'change' }
  ],
  status: [
    { required: true, message: '请选择任务状态', trigger: 'change' }
  ],
  priority: [
    { required: true, message: '请选择优先级', trigger: 'change' }
  ]
};

// 计算属性
const mode = computed(() => {
  if (route.query.mode) {
    return route.query.mode as string;
  }
  return props.mode;
});

// 工具函数
const getPageTitle = () => {
  switch (mode.value) {
    case 'create':
      return '新建任务';
    case 'edit':
      return '编辑任务';
    case 'view':
      return '任务详情';
    default:
      return '任务管理';
  }
};

const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    todo: 'info',
    in_progress: 'warning',
    review: 'primary',
    done: 'success',
    cancelled: 'danger'
  };
  return statusMap[status] || 'info';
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
    medium: 'primary',
    high: 'warning',
    urgent: 'danger'
  };
  return priorityMap[priority] || 'primary';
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

const getpermission_name = () => {
  if (!task.value) return '未设置';
  const project = projects.value.find(p => p.id === task.value?.project_id);
  return project?.name || task.value.project_name || '未设置';
};

const getassignee_name = () => {
  if (!task.value) return '未分配';
  const user = users.value.find(u => u.id === task.value?.assignee_id);
  return user?.name || user?.username || task.value.assignee_name || '未分配';
};

const isOverdue = (due_date?: string | null) => {
  if (!due_date) return false;
  return new Date(due_date) < new Date();
};

const formatDateTime = (date?: string | Date | null) => {
  if (!date) return '未设置';
  return new Date(date).toLocaleString('zh-CN');
};

// 数据加载
const loadTask = async (id: string) => {
  try {
    loading.value = true;
    const response = await getTaskById(id);
    task.value = response.data;
    
    if (mode.value === 'edit' && task.value) {
      // 填充表单数据
      form.title = task.value.title || '';
      form.description = task.value.description || '';
      form.project_id = task.value.project_id || '';
      form.assignee_id = task.value.assignee_id || '';
      form.status = task.value.status || 'todo';
      form.priority = task.value.priority || 'medium';
      form.start_date = task.value.start_date ? new Date(task.value.start_date) : null;
      form.due_date = task.value.due_date ? new Date(task.value.due_date) : null;
      form.estimated_hours = task.value.estimated_hours || null;
      form.tags = task.value.tags || [];
    }
  } catch (error) {
    console.error('加载任务详情失败:', error);
    ElMessage.error('加载任务详情失败');
  } finally {
    loading.value = false;
  }
};

const loadProjects = async () => {
  try {
    const response = await getProjects();
    
    // 处理直接返回数组的响应
    if (response.data && Array.isArray(response.data)) {
      // SimpleProject 类型只包含 id 和 name 属性，但需要添加必要的 Project 类型属性
      projects.value = response.data.map(project => ({
        id: project.id,
        name: project.name,
        status: 'active', // 添加必要的 Project 类型属性
        priority: 'medium', // 添加必要的 Project 类型属性
        created_at: new Date().toISOString(), // 添加必要的 Project 类型属性
        updated_at: new Date().toISOString() // 添加必要的 Project 类型属性
      }));
    }
    // 其他情况，使用空数组
    else {
      console.warn('项目数据格式不正确，已转换为空数组', response.data);
      projects.value = [];
    }
  } catch (error) {
    console.error('加载项目失败:', error);
  }
};

const loadUsers = async () => {
  try {
    const response = await getUsers({ page: 1, limit: 100 });
    users.value = response.data || [];
  } catch (error) {
    console.error('加载用户失败:', error);
  }
};

// 事件处理

// 返回上一页
const goBack = () => {
  const source = route.query.source as string;
  
  if (mode.value === 'create') {
    // 新建任务页面返回
    if (source === 'task-board') {
      router.push({ name: 'TaskBoard' });
    } else if (source === 'project') {
      const projectId = route.query.projectId as string;
      if (projectId) {
        router.push({ name: 'ProjectDetail', params: { id: projectId } });
      } else {
        router.push({ name: 'Tasks' });
      }
    } else {
      router.push({ name: 'Tasks' });
    }
  } else if (mode.value === 'edit') {
    // 编辑任务页面直接返回到来源页面
    if (source === 'task-board') {
      router.push({ name: 'TaskBoard' });
    } else if (source === 'project') {
      const projectId = route.query.projectId as string;
      if (projectId) {
        router.push({ name: 'ProjectDetail', params: { id: projectId } });
      } else {
        router.push({ name: 'Tasks' });
      }
    } else {
      // 默认返回任务列表
      router.push({ name: 'Tasks' });
    }
  } else {
    // 查看任务页面返回
    if (source === 'task-board') {
      router.push({ name: 'TaskBoard' });
    } else if (source === 'project') {
      const projectId = route.query.projectId as string;
      if (projectId) {
        router.push({ name: 'ProjectDetail', params: { id: projectId } });
      } else {
        router.push({ name: 'Tasks' });
      }
    } else {
      router.push({ name: 'Tasks' });
    }
  }
};

const switchToEdit = () => {
  router.push({ 
    path: route.path, 
    query: { ...route.query, mode: 'edit' } 
  });
};

const handleCancel = async () => {
  if (mode.value === 'create') {
    // 新建任务取消时，确认后返回任务列表
    try {
      await ElMessageBox.confirm('确定要取消新建任务吗？', '确认取消', {
        confirmButtonText: '确定',
        cancelButtonText: '继续编辑',
        type: 'warning'
      });
      router.push({ name: 'Tasks' });
    } catch {
      // 用户取消
    }
  } else if (mode.value === 'edit') {
    try {
      await ElMessageBox.confirm('确定要取消编辑吗？未保存的更改将丢失。', '确认取消', {
        confirmButtonText: '确定',
        cancelButtonText: '继续编辑',
        type: 'warning'
      });
      router.push({ 
        path: route.path, 
        query: { ...route.query, mode: 'view' } 
      });
    } catch {
      // 用户取消
    }
  }
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  
  try {
    await formRef.value.validate();
    submitting.value = true;
    
    const taskData = {
        title: form.title,
        description: form.description,
        priority: form.priority as any,
        type: 'feature' as any,
        project_id: form.project_id,
        assignee_id: form.assignee_id || undefined,
        estimated_hours: form.estimated_hours || undefined,
        tags: form.tags,
        due_date: form.due_date ? (form.due_date instanceof Date ? form.due_date.toISOString().split('T')[0] : form.due_date) : undefined,
        start_date: form.start_date ? (form.start_date instanceof Date ? form.start_date.toISOString().split('T')[0] : form.start_date) : undefined
    };
    
    if (mode.value === 'create') {
      const response = await createTask(taskData);
      ElMessage.success('任务创建成功');
      emit('task-created', response.data);
      router.push({ 
        name: 'TaskDetail', 
        params: { id: response.data.id }, 
        query: { mode: 'view' } 
      });
    } else if (mode.value === 'edit' && task.value) {
      const response = await updateTask(task.value.id, taskData);
      ElMessage.success('任务更新成功');
      emit('task-updated', response.data);
      router.push({ 
        path: route.path, 
        query: { ...route.query, mode: 'view' } 
      });
    }
  } catch (error) {
    console.error('提交失败:', error);
    ElMessage.error('操作失败，请重试');
  } finally {
    submitting.value = false;
  }
};

// 监听路由变化
watch(() => route.query.mode, (newMode) => {
  try {
    if (newMode && task.value && newMode === 'edit') {
      // 切换到编辑模式时重新填充表单
      Object.assign(form, {
        title: task.value.title || '',
        description: task.value.description || '',
        project_id: task.value.project_id || '',
        assignee_id: task.value.assignee_id || '',
        status: task.value.status || 'todo',
        priority: task.value.priority || 'medium',
        start_date: task.value.start_date ? new Date(task.value.start_date) : null,
        due_date: task.value.due_date ? new Date(task.value.due_date) : null,
        estimated_hours: task.value.estimated_hours || null,
        tags: task.value.tags || []
      });
    }
  } catch (error) {
    console.error('切换编辑模式失败:', error);
    ElMessage.error('切换编辑模式失败');
  }
});

// 初始化
onMounted(async () => {
  try {
    await Promise.all([loadProjects(), loadUsers()]);
    
    const taskId = route.params.id as string;
    if (taskId && (mode.value === 'view' || mode.value === 'edit')) {
      await loadTask(taskId);
    }
  } catch (error) {
    console.error('组件初始化失败:', error);
    ElMessage.error('页面加载失败，请刷新重试');
  }
});
</script>

<style scoped lang="less">
@import 'src/styles/tasks/task_management.less';
</style>
