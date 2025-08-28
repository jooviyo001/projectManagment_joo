<template>
  <el-dialog
    :model-value="visible"
    :title="editingTask ? '编辑任务' : '新建任务'"
    width="1200px"
    :before-close="handleClose"
    @update:model-value="(val) => emit('update:visible', val)"
    class="task-dialog"
    destroy-on-close
  >
    <div class="create-task-form">
      <!-- 基本信息 -->
      <div class="form-section">
        <div class="section-header">
          <div class="section-icon">
            <el-icon><DocumentAdd /></el-icon>
          </div>
          <div class="section-title">
            <h3>基本信息</h3>
            <p>填写任务的基本信息和描述</p>
          </div>
        </div>
        
        <el-form
          ref="basicFormRef"
          :model="form"
          :rules="basicRules"
          label-position="top"
          class="form-content"
          hide-required-asterisk
        >
          <div class="form-grid">
            <el-form-item prop="title" class="form-item full-width">
              <template #label>
                <div class="form-label">
                  <el-icon><Edit /></el-icon>
                  <span>任务标题</span>
                  <span class="required">*</span>
                </div>
              </template>
              <el-input
                v-model="form.title"
                placeholder="请输入任务标题"
                size="default"
                clearable
              />
            </el-form-item>
          </div>
          
          <div class="form-grid">
            <el-form-item prop="project_id" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><Collection /></el-icon>
                  <span>所属项目</span>
                  <span class="required">*</span>
                </div>
              </template>
              <el-select
                v-model="form.project_id"
                placeholder="请选择所属项目"
                :loading="loadingProjects"
                filterable
                size="large"
                style="width: 100%"
              >
                <template v-if="projectsArray && projectsArray.length > 0">
                  <el-option
                    v-for="project in projectsArray"
                    :key="project.id || ''"
                    :label="project.name || ''"
                    :value="project.id || ''"
                  >
                    <div class="project-option">
                      <el-icon><Collection /></el-icon>
                      <span>{{ project.name || '未命名项目' }}</span>
                    </div>
                  </el-option>
                </template>
                <template v-else>
                  <el-option
                    :value="''"
                    label="暂无可选项目"
                    disabled
                  />
                </template>
              </el-select>
            </el-form-item>
            
            <el-form-item prop="assignee_id" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><UserIcon /></el-icon>
                  <span>当前责任人</span>
                </div>
              </template>
              <el-select
                v-model="form.assignee_id"
                :placeholder="isPersonalTaskBoard ? '当前登录用户' : '请选择当前责任人'"
                :disabled="isPersonalTaskBoard"
                size="large"
                style="width: 100%"
              >
                <!-- 个人任务看板：只显示当前用户 -->
                <template v-if="isPersonalTaskBoard">
                  <el-option
                    :key="currentUser?.id || ''"
                    :label="currentUser?.name || currentUser?.username || '当前用户'"
                    :value="currentUser?.id || ''"
                  >
                    <div class="user-option">
                      <div class="user-avatar-container">
                        <UserAvatar :user="currentUser" size="small" />
                        <span class="user-name">{{ currentUser?.name || currentUser?.username }}</span>
                      </div>
                      <span class="user-info">{{ currentUser?.department_name || '未分配部门' }} - {{ currentUser?.role || '成员' }}</span>
                    </div>
                  </el-option>
                </template>
                <!-- 其他页面：显示所有用户供选择 -->
                <template v-else>
                  <el-option
                    v-for="user in usersArray"
                    :key="user.id || ''"
                    :label="user.name || user.username || user.id || ''"
                    :value="user.id || ''"
                  >
                    <div class="user-option">
                      <div class="user-avatar-container">
                        <UserAvatar :user="user" size="small" />
                        <span class="user-name">{{ user.name || user.username }}</span>
                      </div>
                      <span class="user-info">{{ user.department_name || '未分配部门' }} - {{ user.role || '成员' }}</span>
                    </div>
                  </el-option>
                </template>
              </el-select>
            </el-form-item>
          </div>
          
          <div class="form-grid">
            <el-form-item prop="description" class="form-item full-width">
              <template #label>
                <div class="form-label">
                  <el-icon><ChatLineRound /></el-icon>
                  <span>任务描述</span>
                </div>
              </template>
              <RichTextEditor
                v-model="form.description"
                placeholder="请输入任务描述"
                height="300px"
              />
            </el-form-item>
          </div>
        </el-form>
      </div>
      
      <!-- 任务属性 -->
      <div class="form-section">
        <div class="section-header">
          <div class="section-icon">
            <el-icon><Operation /></el-icon>
          </div>
          <div class="section-title">
            <h3>任务属性</h3>
            <p>设置任务的状态、优先级和分类</p>
          </div>
        </div>
        
        <el-form
          ref="attributeFormRef"
          :model="form"
          :rules="attributeRules"
          label-position="top"
          class="form-content"
          hide-required-asterisk
        >
          <div class="form-grid">
            <el-form-item prop="status" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><Operation /></el-icon>
                  <span>任务状态</span>
                  <span class="required">*</span>
                </div>
              </template>
              <el-select
                v-model="form.status"
                placeholder="请选择任务状态"
                size="large"
                style="width: 100%"
              >
                <el-option label="待办" value="todo">
                  <div class="status-option">
                    <el-icon><Clock /></el-icon>
                    <div class="status-content">
                      <span class="status-name">待办</span>
                      <span class="status-desc">任务尚未开始</span>
                    </div>
                  </div>
                </el-option>
                <el-option label="进行中" value="in_progress">
                  <div class="status-option">
                    <el-icon><Timer /></el-icon>
                    <div class="status-content">
                      <span class="status-name">进行中</span>
                      <span class="status-desc">任务正在执行</span>
                    </div>
                  </div>
                </el-option>
                <el-option label="已完成" value="done">
                  <div class="status-option">
                    <el-icon><Check /></el-icon>
                    <div class="status-content">
                      <span class="status-name">已完成</span>
                      <span class="status-desc">任务已经完成</span>
                    </div>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
            
            <el-form-item prop="priority" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><Warning /></el-icon>
                  <span>优先级</span>
                  <span class="required">*</span>
                </div>
              </template>
              <el-select
                v-model="form.priority"
                placeholder="请选择优先级"
                size="large"
                style="width: 100%"
              >
                <el-option label="低" value="low">
                  <div class="priority-option">
                    <el-icon><Flag /></el-icon>
                    <div class="priority-content">
                      <span class="priority-name">低</span>
                      <span class="priority-desc">不紧急的任务</span>
                    </div>
                  </div>
                </el-option>
                <el-option label="中" value="medium">
                  <div class="priority-option">
                    <el-icon><Flag /></el-icon>
                    <div class="priority-content">
                      <span class="priority-name">中</span>
                      <span class="priority-desc">正常优先级</span>
                    </div>
                  </div>
                </el-option>
                <el-option label="高" value="high">
                  <div class="priority-option">
                    <el-icon><Flag /></el-icon>
                    <div class="priority-content">
                      <span class="priority-name">高</span>
                      <span class="priority-desc">重要任务</span>
                    </div>
                  </div>
                </el-option>
                <el-option label="紧急" value="urgent">
                  <div class="priority-option">
                    <el-icon><Warning /></el-icon>
                    <div class="priority-content">
                      <span class="priority-name">紧急</span>
                      <span class="priority-desc">需要立即处理</span>
                    </div>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </div>
          
          <div class="form-grid">
            <el-form-item prop="category" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><PriceTag /></el-icon>
                  <span>任务类型</span>
                </div>
              </template>
              <el-select
                v-model="form.category"
                placeholder="请选择任务类型"
                size="large"
                style="width: 100%"
                clearable
              >
                <el-option label="开发" value="development">
                  <div class="category-option">
                    <el-icon><Document /></el-icon>
                    <span>开发</span>
                  </div>
                </el-option>
                <el-option label="测试" value="testing">
                  <div class="category-option">
                    <el-icon><Operation /></el-icon>
                    <span>测试</span>
                  </div>
                </el-option>
                <el-option label="设计" value="design">
                  <div class="category-option">
                    <el-icon><PriceTag /></el-icon>
                    <span>设计</span>
                  </div>
                </el-option>
                <el-option label="文档" value="documentation">
                  <div class="category-option">
                    <el-icon><Document /></el-icon>
                    <span>文档</span>
                  </div>
                </el-option>
                <el-option label="会议" value="meeting">
                  <div class="category-option">
                    <el-icon><ChatLineRound /></el-icon>
                    <span>会议</span>
                  </div>
                </el-option>
                <el-option label="其他" value="other">
                  <div class="category-option">
                    <el-icon><Folder /></el-icon>
                    <span>其他</span>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
            
            <el-form-item prop="tags" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><CollectionTag /></el-icon>
                  <span>标签</span>
                </div>
              </template>
              <el-select
                v-model="form.tags"
                multiple
                filterable
                allow-create
                placeholder="选择或输入标签"
                size="large"
                style="width: 100%"
              >
                <el-option
                  v-for="tag in commonTagsArray"
                  :key="tag"
                  :label="tag"
                  :value="tag"
                />
              </el-select>
            </el-form-item>
          </div>
        </el-form>
      </div>
      
      <!-- 时间安排 -->
      <div class="form-section">
        <div class="section-header">
          <div class="section-icon">
            <el-icon><Calendar /></el-icon>
          </div>
          <div class="section-title">
            <h3>时间安排</h3>
          </div>
        </div>
        
        <el-form
          ref="timeFormRef"
          :model="form"
          :rules="timeRules"
          label-position="top"
          class="form-content"
          hide-required-asterisk
        >
          <div class="form-grid time-grid">
            <el-form-item prop="start_date" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><Calendar /></el-icon>
                  <span>开始时间</span>
                </div>
              </template>
              <el-date-picker
                v-model="form.start_date"
                type="datetime"
                placeholder="选择开始时间"
                size="large"
                style="width: 100%"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                :default-time="new Date(2000, 1, 1, 9, 0, 0)"
              />
            </el-form-item>
            
            <el-form-item prop="due_date" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><Calendar /></el-icon>
                  <span>截止时间</span>
                </div>
              </template>
              <el-date-picker
                v-model="form.due_date"
                type="datetime"
                placeholder="选择截止时间"
                size="large"
                style="width: 100%"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                :default-time="new Date(2000, 1, 1, 18, 0, 0)"
              />
            </el-form-item>
            
            <el-form-item prop="estimatedHours" class="form-item">
              <template #label>
                <div class="form-label">
                  <el-icon><Timer /></el-icon>
                  <span>预估工时</span>
                </div>
              </template>
              <el-input-number
                v-model="form.estimated_hours"
                :min="0.5"
                :max="1000"
                :step="0.5"
                :precision="1"
                placeholder="输入工时"
                size="large"
                style="width: 100%"
              >
                <template #append>小时</template>
              </el-input-number>
            </el-form-item>
          </div>
          
          <div class="time-tips">
            <div class="time-tip">
              <el-icon><InfoFilled /></el-icon>
              <span>开始时间默认为当前日期09:00，需要同时输入开始时间和截止时间才能计算预估工时</span>
            </div>
            <div class="time-tip">
              <el-icon><InfoFilled /></el-icon>
              <span>预估工时会根据开始时间和截止时间自动计算（工作日按8小时/天计算），您也可以手动调整</span>
            </div>
            <div class="time-tip">
              <el-icon><Timer /></el-icon>
              <span>同一天内按实际小时数计算，跨天按工作日计算（排除周末）</span>
            </div>
          </div>
        </el-form>
      </div>
      
      <!-- 表单操作按钮 -->
      <div class="form-actions">
        <el-button @click="handleClose" size="large">
          <el-icon><Close /></el-icon>
          取消
        </el-button>
        <el-button type="primary" @click="handleSubmit" :loading="loading" size="large">
          <el-icon v-if="!loading"><Check /></el-icon>
          {{ editingTask ? '更新任务' : '创建任务' }}
        </el-button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, nextTick, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { useRoute } from 'vue-router';
import {
  DocumentAdd,
  Document,
  Edit,
  ChatLineRound,
  Folder,
  Collection,
  User as UserIcon,
  Flag,
  Operation,
  Warning,
  Clock,
  Calendar,
  Timer,
  PriceTag,
  CollectionTag,
  Close,
  Check,
  InfoFilled
} from '@element-plus/icons-vue';
import type { Task } from '@/api/tasks';
import type { Project, User } from '@/types';
import UserAvatar from '@/components/users/UserAvatar.vue';
import RichTextEditor from '@/components/common/RichTextEditor.vue';
import { useStore } from 'vuex';

interface TaskForm {
  title: string;
  description: string;
  project_id: string | null;
  status: string;
  priority: string;
  assignee_id: string | null;
  start_date: Date | null;
  due_date: Date | null;
  estimated_hours: number | null;
  tags: string[];
  category: string | null;
}

interface Props {
  visible: boolean;
  editingTask?: Task | null;
  users: User[] | any;        // 允许任何类型，我们会在内部处理
  projects: { id: string; name: string }[] | any; // 简化的项目列表，只包含ID和名称
  commonTags: string[] | any; // 允许任何类型，我们会在内部处理
  loadingUsers: boolean;
  loading: boolean;
}

interface Emits {
  'update:visible': [visible: boolean];
  submit: [form: TaskForm];
  close: [];
}

const props = withDefaults(defineProps<Props>(), {
  users: () => [],
  projects: () => [],
  commonTags: () => [],
  loadingUsers: false,
  loading: false
});

// 项目列表状态 - 使用父组件传入的数据
const loadingProjects = ref(false);
const emit = defineEmits<Emits>();

// Store实例
const store = useStore();

// 路由实例
const route = useRoute();

// 计算属性：获取当前用户
const currentUser = computed(() => store.getters.currentUser);

// 计算属性：判断是否在个人任务看板
const isPersonalTaskBoard = computed(() => route.path === '/task-board');

// 计算属性：确保项目数据是数组类型
const projectsArray = computed(() => {
  return Array.isArray(props.projects) ? props.projects : [];
});

const usersArray = computed(() => {
  return Array.isArray(props.users) ? props.users : [];
});

const commonTagsArray = computed(() => {
  return Array.isArray(props.commonTags) ? props.commonTags : [];
});

// 表单引用
const basicFormRef = ref<FormInstance>();
const attributeFormRef = ref<FormInstance>();
const timeFormRef = ref<FormInstance>();

// 响应式数据
const form = reactive<TaskForm>({
  title: '',
  description: '',
  project_id: null,
  status: 'todo',
  priority: 'medium',
  assignee_id: null, // 初始为空，在重置表单时根据页面类型设置
  start_date: new Date(), // 默认为当前日期
  due_date: null,
  estimated_hours: null,
  tags: [],
  category: null
});

// 基本信息验证规则
const basicRules: FormRules = {
  title: [
    { required: true, message: '请输入任务标题', trigger: 'blur' },
    { min: 2, max: 100, message: '标题长度在 2 到 100 个字符', trigger: 'blur' }
  ],
  description: [
    { max: 500, message: '描述不能超过 500 个字符', trigger: 'blur' }
  ],
  project_id: [
    { required: true, message: '请选择所属项目', trigger: 'change' }
  ]
};

// 任务属性验证规则
const attributeRules: FormRules = {
  status: [
    { required: true, message: '请选择任务状态', trigger: 'change' }
  ],
  priority: [
    { required: true, message: '请选择优先级', trigger: 'change' }
  ],
  category: [
    { max: 50, message: '类型名称不能超过 50 个字符', trigger: 'blur' }
  ]
};

// 计算预估工时的函数
const calculateEstimatedHours = () => {
  if (form.start_date && form.due_date) {
    const start_date = new Date(form.start_date);
    const due_date = new Date(form.due_date);
    
    // 确保截止时间不早于开始时间
    if (due_date <= start_date) {
      return;
    }
    
    // 计算总的时间差（毫秒）
    const timeDiff = due_date.getTime() - start_date.getTime();
    
    // 计算总天数
    const totalDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    
    // 计算工作日天数（排除周末）
    let workDays = 0;
    const currentDate = new Date(start_date);
    
    // 遍历从开始日期到截止日期的每一天
    for (let i = 0; i < totalDays; i++) {
      const dayOfWeek = currentDate.getDay(); // 0=周日, 1=周一, ..., 6=周六
      
      // 如果是工作日（周一到周五）
      if (dayOfWeek >= 1 && dayOfWeek <= 5) {
        workDays++;
      }
      
      // 移动到下一天
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    // 如果是同一天，按实际小时数计算
    if (totalDays <= 1) {
      const hoursDiff = timeDiff / (1000 * 60 * 60);
      // 限制在工作时间内（8小时/天）
      const estimatedHours = Math.min(hoursDiff, 8);
      form.estimated_hours = Math.max(0.5, Math.round(estimatedHours * 2) / 2); // 四舍五入到0.5小时
    } else {
      // 按每天8小时工作时间计算预估工时
      const estimatedHours = workDays * 8;
      form.estimated_hours = Math.min(estimatedHours, 1000); // 限制最大值为1000小时
    }
  }
};

// 时间安排验证规则
const timeRules: FormRules = {
  start_date: [
    {
      type: 'date',
      validator: (rule, value, callback) => {
        if (value && form.due_date && new Date(value) > new Date(form.due_date)) {
          callback(new Error('开始时间不能晚于截止时间'));
        } else {
          callback();
        }
      },
      trigger: 'change'
    }
  ],
  due_date: [
    {
      type: 'date',
      validator: (rule, value, callback) => {
        if (value && form.start_date && new Date(value) < new Date(form.start_date)) {
          callback(new Error('截止时间不能早于开始时间'));
        } else {
          callback();
        }
      },
      trigger: 'change'
    }
  ],
  estimated_hours: [
    { type: 'number', min: 0.5, message: '预估工时不能少于 0.5 小时', trigger: 'blur' },
    { type: 'number', max: 1000, message: '预估工时不能超过 1000 小时', trigger: 'blur' }
  ]
};

// 监听开始日期和截止日期变化，自动计算预估工时
watch([() => form.start_date, () => form.due_date], () => {
  // 当开始时间或截止时间发生变化时，如果当前没有预估工时或为0，则自动计算
  if (!form.estimated_hours || form.estimated_hours === 0) {
    calculateEstimatedHours();
  }
}, { deep: true });

// 监听编辑任务变化
watch(() => props.editingTask, (task) => {
  if (task) {
    // 保存原有的预估工时值
    const originalEstimatedHours = task.estimated_hours;
    
    Object.assign(form, {
      title: task.title || '',
      description: task.description || '',
      project_id: task.project_id || null,
      status: task.status || 'todo',
      priority: task.priority || 'medium',
      assignee_id: task.assignee_id || null,
      start_date: task.start_date ? new Date(task.start_date) : null,
      due_date: task.due_date ? new Date(task.due_date) : null,
      estimated_hours: originalEstimatedHours || null,
      tags: task.tags || [],
      category: task.category || null
    });
    
    // 如果没有预估工时，则尝试自动计算
    if (!originalEstimatedHours && form.start_date && form.due_date) {
      calculateEstimatedHours();
    }
  }
}, { immediate: true });

// 重置表单
const resetForm = () => {
  // 根据页面类型决定默认当前责任人
  const currentUser = store.getters.currentUser;
  const defaultAssigneeId = isPersonalTaskBoard.value ? (currentUser?.id || null) : null;
  
  Object.assign(form, {
    title: '',
    description: '',
    project_id: null,
    status: 'todo',
    priority: 'medium',
    assignee_id: defaultAssigneeId, // 个人任务看板设置当前用户，其他页面为空
    start_date: new Date(), // 重置为当前时间（09:00:00）
    due_date: null,
    estimated_hours: null,
    tags: [],
    category: null
  });
  nextTick(() => {
    basicFormRef.value?.clearValidate();
    attributeFormRef.value?.clearValidate();
    timeFormRef.value?.clearValidate();
    // 重置后尝试计算预估工时
    calculateEstimatedHours();
  });
};

// 监听对话框显示状态
watch(() => props.visible, (visible) => {
  if (visible && !props.editingTask) {
    resetForm();
  }
});

// 事件处理
const handleClose = () => {
  emit('update:visible', false);
  emit('close');
};

const handleSubmit = async () => {
  try {
    // 验证所有表单部分
    const validationPromises: Promise<boolean>[] = [];
    
    if (basicFormRef.value) {
      validationPromises.push(basicFormRef.value.validate());
    }
    if (attributeFormRef.value) {
      validationPromises.push(attributeFormRef.value.validate());
    }
    if (timeFormRef.value) {
      validationPromises.push(timeFormRef.value.validate());
    }
    
    await Promise.all(validationPromises);
    emit('submit', { ...form });
  } catch (error) {
    console.error('表单验证失败:', error);
    // 可以添加错误提示
    ElMessage.error('请检查表单填写是否正确');
  }
};
</script>

<style scoped lang="less">
@import '@/styles/tasks/task-form.less';
@import '@/styles/tasks/task-form-theme.less';
</style>
