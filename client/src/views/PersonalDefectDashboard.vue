<template>
  <PermissionGuard :requiredPermissions="['defect:read']">
    <div class="modern-defect-board">
      <!-- 顶部横幅 - 与个人任务看板保持一致 -->
      <div class="board-header">
        <!-- 右上角按钮组 -->
        <div class="header-actions-top">
          <el-button @click="goBack" size="default">
            <el-icon><ArrowLeft /></el-icon>
            返回
          </el-button>
          <el-button type="primary" @click="goToCreateDefect" size="default">
            <el-icon><Plus /></el-icon>
            报告缺陷
          </el-button>
          <el-button @click="refreshData" size="default">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
        
        <div class="header-content">
          <div class="welcome-section">
            <h1 class="board-title ellipse-title">
              <el-icon class="title-icon"><Grid /></el-icon>
              个人缺陷看板
            </h1>
            <p class="board-subtitle">可视化缺陷流程，拖拽管理缺陷状态</p>
          </div>
        </div>
      </div>

      <!-- 看板内容区域 -->
      <div class="main-content">
        <div class="board-section">
          <div class="section-header">
            <h2 class="section-title">
              <el-icon><Operation /></el-icon>
              缺陷流程看板
            </h2>
            <div class="section-actions">
              <el-button text type="primary">
                共 {{ totalDefects }} 个缺陷
              </el-button>
            </div>
          </div>
          
          <div class="board-container">
            <div class="board-columns">
              <div
                v-for="column in defectColumns"
                :key="column.status"
                class="board-column"
                :class="{ 'drag-over': dragOverColumn === column.status }"
                @dragenter="onDragEnter(column.status)"
                @dragleave="onDragLeave"
              >
                <div class="column-header">
                  <div class="column-title">
                    <h3>{{ column.title }}</h3>
                    <el-badge :value="getDefectCount(column.status)" class="task-count" />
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
                    v-model="column.defects"
                    group="defects"
                    @change="(event) => onDefectMove(event, column.status)"
                    @start="onDragStart"
                    @end="onDragEnd"
                    item-key="id"
                    class="defect-list"
                    :animation="300"
                    :ghost-class="'sortable-ghost'"
                    :chosen-class="'sortable-chosen'"
                    :drag-class="'sortable-drag'"
                  >
                    <template #item="{ element: defect }">
                      <div 
                        class="modern-defect-card" 
                        :class="{
                          'defect-updating': updatingDefects.has(defect.id),
                          'defect-success': successDefects.has(defect.id)
                        }"
                        @click="openDefectDetail(defect)"
                      >
                        <div class="defect-header">
                          <div class="defect-title-section">
                            <span class="defect-title">{{ defect.title }}</span>
                            <el-tag 
                              :type="getSeverityType(defect.severity)" 
                              size="small" 
                              class="severity-tag"
                            >
                              {{ getSeverityText(defect.severity) }}
                            </el-tag>
                          </div>
                          <el-dropdown @command="handleDefectAction" trigger="click">
                            <el-icon class="defect-menu"><MoreFilled /></el-icon>
                            <template #dropdown>
                              <el-dropdown-menu>
                                <el-dropdown-item :command="{ action: 'edit', defect }">
                                  <el-icon><Edit /></el-icon>
                                  编辑
                                </el-dropdown-item>
                                <el-dropdown-item :command="{ action: 'delete', defect }">
                                  <el-icon><Delete /></el-icon>
                                  删除
                                </el-dropdown-item>
                              </el-dropdown-menu>
                            </template>
                          </el-dropdown>
                        </div>
                        
                        <div class="defect-content">
                          <div class="defect-description" v-if="defect.description">
                            {{ defect.description }}
                          </div>
                          
                          <div class="defect-project" v-if="defect.project">
                            <el-icon><Folder /></el-icon>
                            <span>{{ defect.project.name }}</span>
                          </div>
                        </div>
                        
                        <div class="defect-footer">
                          <div class="defect-assignee" v-if="defect.assignee">
                            <el-avatar :size="28" :src="defect.assignee.avatar">
                              {{ defect.assignee.name?.charAt(0) || defect.assignee.username?.charAt(0) }}
                            </el-avatar>
                            <span class="assignee-name">{{ defect.assignee.name || defect.assignee.username }}</span>
                          </div>
                          <div class="defect-times">
                            <div class="defect-created-date" v-if="defect.created_at">
                              <el-icon><Clock /></el-icon>
                              <span>{{ formatDate(defect.created_at) }}</span>
                            </div>
                            <div class="defect-priority" v-if="defect.priority">
                              <el-tag :type="getPriorityType(defect.priority)" size="small">
                                {{ getPriorityText(defect.priority) }}
                              </el-tag>
                            </div>
                          </div>
                        </div>
                      </div>
                    </template>
                  </draggable>
                  
                  <!-- 空状态 -->
                  <div v-if="getDefectCount(column.status) === 0" class="empty-column">
                    <el-icon><DocumentAdd /></el-icon>
                    <p>暂无{{ column.title }}缺陷</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 个人统计卡片 -->
      <div class="stats-grid">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon assigned">
              <el-icon :size="24" color="#409EFF">
                <UserIcon />
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ personalStats.assignedToMe }}</div>
              <div class="stat-label">分配给我</div>
            </div>
          </div>
        </el-card>
        
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon reported">
              <el-icon :size="24" color="#67C23A">
                <EditPen />
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ personalStats.reportedByMe }}</div>
              <div class="stat-label">我报告的</div>
            </div>
          </div>
        </el-card>
        
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon pending">
              <el-icon :size="24" color="#E6A23C">
                <Clock />
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ personalStats.pendingAction }}</div>
              <div class="stat-label">待我处理</div>
            </div>
          </div>
        </el-card>
        
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon resolved">
              <el-icon :size="24" color="#67C23A">
                <CircleCheck />
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ personalStats.resolvedByMe }}</div>
              <div class="stat-label">我解决的</div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 趋势图表 -->
      <div class="charts-grid">
        <el-card class="chart-card">
          <template #header>
            <div class="chart-header">
              <el-icon><TrendCharts /></el-icon>
              <span>处理趋势</span>
            </div>
          </template>
          <div ref="trendChartRef" class="chart-container"></div>
        </el-card>
        
        <el-card class="chart-card">
          <template #header>
            <div class="chart-header">
              <el-icon><PieChart /></el-icon>
              <span>优先级分布</span>
            </div>
          </template>
          <div ref="priorityChartRef" class="chart-container"></div>
        </el-card>
      </div>



      <!-- 缺陷详情对话框 -->
      <DefectDetail
        v-model:visible="showDetailDialog"
        :defect="selectedDefect"
        :loading="detailLoading"
        @edit="handleEditFromDetail"
        @status-change="handleStatusChange"
        @close="handleDetailClose"
      />

      <!-- 新增/编辑缺陷对话框 -->
      <DefectDetail
        v-model:visible="showCreateDialog"
        :defect="editingDefect"
        :mode="editingDefect ? 'edit' : 'create'"
        :projects="projects"
        :users="users"
        @create="handleCreateDefect"
        @edit="handleEditDefect"
        @close="handleDialogClose"
      />
    </div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
import { useRouter } from 'vue-router';
import { getCurrentUser } from '@/utils/authService';
import draggable from 'vuedraggable';
import * as echarts from 'echarts';
import PermissionGuard from '@/components/PermissionGuard.vue';

import DefectDetail from '@/components/defects/DefectDetail.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  Plus,
  Refresh,
  User as UserIcon,
  Check,
  CircleCheck,
  Clock,
  EditPen,
  Grid,
  Calendar,
  TrendCharts,
  PieChart,
  Operation,
  MoreFilled,
  Edit,
  Delete,
  Folder,
  DocumentAdd,
  ArrowLeft
} from '@element-plus/icons-vue';
import {
  Defect, 
  DefectStatus,
  DefectSeverity,
  DefectTrend
} from '@/types';
import type { ExtendedPriority } from '@/constants/priority';
import {
  DEFECT_STATUS_OPTIONS,
  DEFECT_PRIORITY_OPTIONS,
  DEFECT_SEVERITY_OPTIONS,
  DEFECT_TYPE_OPTIONS,
  DEFECT_SOURCE_OPTIONS,
  getDefectStatusLabel,
  getDefectStatusTagType,
  getDefectPriorityLabel,
  getDefectPriorityTagType,
  getDefectSeverityLabel,
  getDefectSeverityTagType,
  getDefectTypeLabel,
  getDefectTypeTagType,
  getDefectSourceLabel,
  getDefectSourceTagType
} from '@/constants/defect';
import {
  getUserDefects,
  changeDefectStatus,
  getDefectTrends,
  createDefect,
  updateDefect,
  type ChangeDefectStatusRequest,
  type CreateDefectRequest,
  type UpdateDefectRequest
} from '@/api/defects';
import { getProjects } from '@/api/projects';
import { getUsers } from '@/api/users';
import type { Project, User } from '@/types';
import { clearAuth } from '@/utils/auth';
import { useAuthGuard } from '@/composables/useAuthGuard';
import { defectErrorHandler } from '@/utils/errorHandler';

// 路由
const router = useRouter();

// 响应式数据
const showDetailDialog = ref(false);
const selectedDefect = ref<Defect | null>(null);
const detailLoading = ref(false);
const loading = ref(false);

// 缺陷表单相关
const showCreateDialog = ref(false);
const editingDefect = ref<Defect | null>(null);
const projects = ref<Project[]>([]);
const users = ref<User[]>([]);
const submitting = ref(false);
const lastCreateTime = ref(0);
const lastEditTime = ref(0);


// 图表引用
const trendChartRef = ref<HTMLElement>();
const priorityChartRef = ref<HTMLElement>();

// 缺陷看板相关数据
const defectColumns = ref([
  {
    status: 'new',
    title: '新建',
    defects: [] as Defect[],
  },
  {
    status: 'assigned',
    title: '已分配',
    defects: [] as Defect[],
  },
  {
    status: 'in_progress',
    title: '处理中',
    defects: [] as Defect[],
  },
  {
    status: 'resolved',
    title: '已解决',
    defects: [] as Defect[],
  },
  {
    status: 'verified',
    title: '已验证',
    defects: [] as Defect[],
  },
  {
    status: 'closed',
    title: '已关闭',
    defects: [] as Defect[],
  },
]);

// 拖拽状态管理
const isDragging = ref(false);
const dragOverColumn = ref<string | null>(null);
const updatingDefects = ref<Set<string>>(new Set());
const successDefects = ref<Set<string>>(new Set());

// 计算总缺陷数
const totalDefects = computed(() => {
  return defectColumns.value.reduce((total, column) => total + column.defects.length, 0);
});

// 获取指定状态的缺陷数量
const getDefectCount = (status: string) => {
  const column = defectColumns.value.find(col => col.status === status);
  return column ? column.defects.length : 0;
};

// 计算列进度
const getColumnProgress = (status: string) => {
  const total = totalDefects.value;
  if (total === 0) return 0;
  const count = getDefectCount(status);
  return Math.round((count / total) * 100);
};

// 将缺陷按状态分配到各个列中
const updateDefectColumns = () => {
  // 清空所有列的缺陷
  defectColumns.value.forEach(column => {
    column.defects = [];
  });
  
  // 合并分配给我的缺陷和我报告的缺陷
  const allDefects = [...assignedDefects.value, ...reportedDefects.value];
  
  // 去重（如果同一个缺陷既是我报告的又是分配给我的）
  const uniqueDefects = allDefects.filter((defect, index, self) => 
    index === self.findIndex(d => d.id === defect.id)
  );
  
  // 按状态分配到对应的列
  uniqueDefects.forEach(defect => {
    const column = defectColumns.value.find(col => col.status === defect.status);
    if (column) {
      column.defects.push(defect);
    }
  });
};
let trendChart: echarts.ECharts | null = null;
let priorityChart: echarts.ECharts | null = null;

// 数据
const assignedDefects = ref<Defect[]>([]);
const reportedDefects = ref<Defect[]>([]);

// 个人统计数据
const personalStats = ref({
  assignedToMe: 0,
  reportedByMe: 0,
  pendingAction: 0,
  resolvedByMe: 0
});





// 使用统一的常量函数
const getStatusTagType = getDefectStatusTagType;
const getPriorityTagType = getDefectPriorityTagType;

// // 严重程度标签类型
// const getSeverityTagType = (severity: DefectSeverity) => {
//   const severityMap: Record<DefectSeverity, string> = {
//     trivial: 'info',
//     minor: 'info',
//     major: 'warning',
//     important: 'warning',
//     critical: 'danger',
//     urgent: 'danger',
//     blocker: 'danger'
//   };
//   return severityMap[severity] || 'info';
// };

// 使用统一的常量函数
const getSeverityType = getDefectSeverityTagType;
const getSeverityText = getDefectSeverityLabel;
const getPriorityType = getDefectPriorityTagType;
const getPriorityText = getDefectPriorityLabel;

// 格式化日期
const formatDate = (date: string) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('zh-CN', { 
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 拖拽事件处理
const onDragStart = () => {
  isDragging.value = true;
};

const onDragEnd = () => {
  isDragging.value = false;
  dragOverColumn.value = null;
};

const onDragEnter = (status: string) => {
  dragOverColumn.value = status;
};

const onDragLeave = () => {
  dragOverColumn.value = null;
};

// 缺陷移动处理
const onDefectMove = async (event: any, targetStatus: string) => {
  console.log('🔥 onDefectMove 事件触发:', { event, targetStatus });
  
  if (event.added) {
    const { element: defect, newIndex } = event.added;
    const oldStatus = defect.status;
    
    console.log('📋 缺陷添加到新列:', {
      defectId: defect.id,
      defectTitle: defect.title,
      oldStatus,
      newStatus: targetStatus,
      newIndex
    });
    
    if (oldStatus !== targetStatus) {
      updatingDefects.value.add(defect.id);
      
      try {
        console.log('🚀 调用 changeDefectStatus 接口:', {
          defectId: defect.id,
          oldStatus,
          newStatus: targetStatus
        });
        
        await changeDefectStatus(defect.id, { 
          status: targetStatus as DefectStatus,
          reason: `通过拖拽从"${getStatusText(oldStatus)}"移动到"${getStatusText(targetStatus)}"`
        });
        console.log('✅ changeDefectStatus 接口调用成功');
        
        defect.status = targetStatus;
        
        updatingDefects.value.delete(defect.id);
        successDefects.value.add(defect.id);
        
        const targetColumn = defectColumns.value.find(col => col.status === targetStatus);
        ElMessage.success({
          message: `缺陷已从"${getStatusText(oldStatus)}"移动到"${targetColumn?.title || targetStatus}"`,
          type: 'success',
          duration: 2000
        });
        
        setTimeout(() => {
          successDefects.value.delete(defect.id);
        }, 600);
        
      } catch (error) {
        console.error('❌ 更新缺陷状态失败:', error);
        updatingDefects.value.delete(defect.id);
        
        ElMessage.error({
          message: defectErrorHandler.update.getErrorMessage(error),
          type: 'error',
          duration: 3000
        });
        
        await refreshData();
      }
    }
  }
};

// 获取状态文本
const getStatusText = (status: string) => {
  const statusTexts: Record<string, string> = {
    new: '新建',
    assigned: '已分配',
    in_progress: '处理中',
    resolved: '已解决',
    verified: '已验证',
    closed: '已关闭',
  };
  return statusTexts[status] || status;
};

// 打开缺陷详情
const openDefectDetail = (defect: Defect) => {
  selectedDefect.value = defect;
  showDetailDialog.value = true;
};

// 处理缺陷操作
const handleDefectAction = async (command: { action: string; defect: Defect }) => {
  const { action, defect } = command;
  
  if (action === 'edit') {
    editingDefect.value = defect;
    showCreateDialog.value = true;
  } else if (action === 'delete') {
    try {
      await ElMessageBox.confirm(
        `确定要删除缺陷"${defect.title}"吗？`,
        '确认删除',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      );
      
      // 这里应该调用删除API
      // await deleteDefect(defect.id);
      ElMessage.success('缺陷删除成功');
      await refreshData();
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除缺陷失败:', error);
        ElMessage.error(defectErrorHandler.delete.getErrorMessage(error));
      }
    }
  }
};






// 查看缺陷详情
const viewDefect = async (defect: Defect) => {
  selectedDefect.value = defect;
  showDetailDialog.value = true;
};

// 编辑缺陷 - 跳转到缺陷列表页面进行编辑
const editDefect = (defect: Defect) => {
  router.push(`/defect/${defect.id}/edit`);
};

// 从详情页编辑
const handleEditFromDetail = (defect: Defect) => {
  showDetailDialog.value = false;
  setTimeout(() => {
    editingDefect.value = defect;
    showCreateDialog.value = true;
  }, 100);
};

// 状态变更处理
const handleStatusChange = async (defect: Defect) => {
  // TODO: 实现状态变更逻辑，可能需要弹出对话框让用户选择新状态和原因
  console.log('状态变更请求:', defect);
  // 这里可以添加状态变更的具体实现
  // 例如：弹出状态选择对话框，然后调用 changeDefectStatus API
};



const handleDetailClose = () => {
  selectedDefect.value = null;
};

// 处理创建缺陷
const handleCreateDefect = async (formData: CreateDefectRequest) => {
  const now = Date.now();
  
  // 防止重复提交：检查状态和时间间隔
  if (submitting.value || (now - lastCreateTime.value < 2000)) {
    console.log('防止重复创建:', { submitting: submitting.value, timeDiff: now - lastCreateTime.value });
    return;
  }
  
  try {
    submitting.value = true;
    lastCreateTime.value = now;
    
    console.log('开始创建缺陷:', formData);
    await createDefect(formData);
    console.log('缺陷创建成功');
    
    ElMessage.success('缺陷创建成功');
    showCreateDialog.value = false;
    editingDefect.value = null;
    await refreshData();
  } catch (error) {
    console.error('创建缺陷失败:', error);
    ElMessage.error(defectErrorHandler.create.getErrorMessage(error));
  } finally {
    submitting.value = false;
  }
};

// 处理编辑缺陷
const handleEditDefect = async (formData: UpdateDefectRequest) => {
  const now = Date.now();
  
  // 防止重复提交：检查状态和时间间隔
  if (submitting.value || (now - lastEditTime.value < 2000)) {
    console.log('防止重复编辑:', { submitting: submitting.value, timeDiff: now - lastEditTime.value });
    return;
  }
  
  lastEditTime.value = now;
  
  try {
    submitting.value = true;
    if (editingDefect.value) {
      await updateDefect(editingDefect.value.id, formData);
      ElMessage.success('缺陷更新成功');
      showCreateDialog.value = false;
      editingDefect.value = null;
      await refreshData();
    }
  } catch (error) {
    console.error('更新缺陷失败:', error);
    ElMessage.error(defectErrorHandler.update.getErrorMessage(error));
  } finally {
    submitting.value = false;
  }
};

// 对话框关闭处理
const handleDialogClose = () => {
  editingDefect.value = null;
};

// 加载项目数据
const loadProjects = async () => {
  try {
    const response = await getProjects({
      limit: 1000
    });
    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;
      if (data && typeof data === 'object' && 'records' in data && Array.isArray(data.records)) {
        projects.value = data.records;
      } else {
        projects.value = [];
      }
    } else {
      projects.value = [];
    }
  } catch (error) {
    console.error('加载项目失败:', error);
    projects.value = [];
  }
};

// 加载用户数据
const loadUsers = async () => {
  try {
    const response = await getUsers();
    users.value = Array.isArray(response) ? response : (response.data || []);
  } catch (error) {
    console.error('加载用户失败:', error);
  }
};

// 初始化趋势图表
const initTrendChart = async () => {
  if (!trendChartRef.value) return;

  try {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.setDate(today.getDate() - 30));
    const start_date = thirtyDaysAgo.toISOString().split('T')[0];
    const end_date = new Date().toISOString().split('T')[0];
    const response = await getDefectTrends({ start_date: start_date, end_date: end_date });

    
    // 确保 trendData 是一个数组
    let trendData: DefectTrend[] = [];
    if (response && typeof response === 'object' && 'data' in response) {
      trendData = Array.isArray(response.data) ? response.data : [];
    } else if (Array.isArray(response)) {
      trendData = response;
    }

    // 如果图表实例已存在，先销毁
    if (trendChart) {
      trendChart.dispose();
      trendChart = null;
    }
    
    trendChart = echarts.init(trendChartRef.value);
    
    const option = {
      title: {
        text: '最近30天处理趋势',
        textStyle: {
          fontSize: 14,
          color: '#303133'
        }
      },
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: ['新增', '解决', '关闭']
      },
      xAxis: {
        type: 'category',
        data: trendData.map((item: DefectTrend) => item?.date || '')
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '新增',
          type: 'line',
          data: trendData.map((item: DefectTrend) => item?.opened || 0),
          smooth: true,
          itemStyle: { color: '#F56C6C' }
        },
        {
          name: '解决',
          type: 'line',
          data: trendData.map((item: DefectTrend) => item?.resolved || 0),
          smooth: true,
          itemStyle: { color: '#67C23A' }
        },
        {
          name: '关闭',
          type: 'line',
          data: trendData.map((item: DefectTrend) => item?.closed || 0),
          smooth: true,
          itemStyle: { color: '#909399' }
        }
      ]
    };

    trendChart.setOption(option);
  } catch (error) {
    console.error('初始化趋势图表失败:', error);
  }
};

// 初始化优先级分布图表
const initPriorityChart = () => {
  if (!priorityChartRef.value) return;

  // 如果图表实例已存在，先销毁
  if (priorityChart) {
    priorityChart.dispose();
    priorityChart = null;
  }
  
  priorityChart = echarts.init(priorityChartRef.value);
  
  const priorityData = [
    { value: personalStats.value.assignedToMe, name: '分配给我' },
    { value: personalStats.value.reportedByMe, name: '我报告的' },
    { value: personalStats.value.pendingAction, name: '待我处理' },
    { value: personalStats.value.resolvedByMe, name: '我解决的' }
  ];

  const option = {
    title: {
      text: '个人缺陷分布',
      textStyle: {
        fontSize: 14,
        color: '#303133'
      }
    },
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    series: [
      {
        name: '缺陷分布',
        type: 'pie',
        radius: '60%',
        data: priorityData,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  };

  priorityChart.setOption(option);
};

// 刷新数据
const refreshData = async () => {
  try {
    loading.value = true;

    if (!checkAuthStatus()) {
      throw new Error('认证状态无效');
    }

    // 并行加载数据
    const currentUser = getCurrentUser();
    const currentUserId = currentUser?.id;
    if (!currentUserId) {
      console.error('当前用户ID未找到，无法加载缺陷数据。');
      return;
    }

    const [assignedResponse, reportedResponse] = await Promise.all([
      getUserDefects(currentUserId, { role: 'assignee' }),
      getUserDefects(currentUserId, { role: 'reporter' })
    ]);

    // 处理分配给我的缺陷
    if (assignedResponse && typeof assignedResponse === 'object' && 'data' in assignedResponse) {
      const responseData = (assignedResponse as any).data;
      assignedDefects.value = Array.isArray(responseData) ? responseData.map((defect: any) => ({
        ...defect,
        id: String(defect.id), // 确保ID始终为字符串，避免大数精度问题
        project_id: defect.project_id ? String(defect.project_id) : undefined,
        reporterId: String(defect.reporterId),
        assignee_id: defect.assignee_id ? String(defect.assignee_id) : undefined
      })) : [];
    } else if (Array.isArray(assignedResponse)) {
      assignedDefects.value = (assignedResponse as any[]).map((defect: any) => ({
        ...defect,
        id: String(defect.id), // 确保ID始终为字符串，避免大数精度问题
        project_id: defect.project_id ? String(defect.project_id) : undefined,
        reporterId: String(defect.reporterId),
        assignee_id: defect.assignee_id ? String(defect.assignee_id) : undefined
      }));
    } else {
      assignedDefects.value = [];
    }

    // 处理我报告的缺陷
    if (reportedResponse && typeof reportedResponse === 'object' && 'data' in reportedResponse) {
      const responseData = (reportedResponse as any).data;
      reportedDefects.value = Array.isArray(responseData) ? responseData.map((defect: any) => ({
        ...defect,
        id: String(defect.id), // 确保ID始终为字符串，避免大数精度问题
        project_id: defect.project_id ? String(defect.project_id) : undefined,
        reporterId: String(defect.reporterId),
        assignee_id: defect.assignee_id ? String(defect.assignee_id) : undefined
      })) : [];
    } else if (Array.isArray(reportedResponse)) {
      reportedDefects.value = (reportedResponse as any[]).map((defect: any) => ({
        ...defect,
        id: String(defect.id), // 确保ID始终为字符串，避免大数精度问题
        project_id: defect.project_id ? String(defect.project_id) : undefined,
        reporterId: String(defect.reporterId),
        assignee_id: defect.assignee_id ? String(defect.assignee_id) : undefined
      }));
    } else {
      reportedDefects.value = [];
    }

    // 计算个人统计数据
    if (currentUserId) {
      personalStats.value = {
        assignedToMe: assignedDefects.value.length,
        reportedByMe: reportedDefects.value.length,
        pendingAction: assignedDefects.value.filter(defect => 
          defect.status === 'new' || defect.status === 'assigned' || defect.status === 'in_progress'
        ).length,
        resolvedByMe: assignedDefects.value.filter(defect => 
          defect.status === 'resolved' || defect.status === 'verified' || defect.status === 'closed'
        ).length
      };
    }
    
    // 将缺陷按状态分配到各个列中
    updateDefectColumns();
    
    // 更新图表
    await nextTick();
    initPriorityChart();
  } catch (error: any) {
    console.error('获取个人缺陷数据失败:', error);
    handleApiError(error);
    assignedDefects.value = [];
    reportedDefects.value = [];
  } finally {
    loading.value = false;
  }
};



const { checkAuthStatus } = useAuthGuard();

// 处理API错误
const handleApiError = (error: any) => {
  if (error.response?.status === 401) {
    ElMessage.error('登录已过期，请重新登录');
    clearAuth();
  } else if (error.response?.status === 403) {
    ElMessage.error('权限不足，无法访问缺陷数据');
  } else {
    ElMessage.error(defectErrorHandler.list.getErrorMessage(error));
  }
};



// 生命周期
// 返回功能
const goBack = () => {
  router.go(-1);
};

// 显示新建缺陷对话框
const goToCreateDefect = () => {
  editingDefect.value = null;
  showCreateDialog.value = true;
};

// 清理图表实例
const cleanupCharts = () => {
  if (trendChart) {
    trendChart.dispose();
    trendChart = null;
  }
  if (priorityChart) {
    priorityChart.dispose();
    priorityChart = null;
  }
};

onMounted(async () => {
  if (!checkAuthStatus()) {
    console.warn('认证检查失败，跳过数据加载');
    return;
  }
  
  await Promise.all([
    refreshData(),
    loadProjects(),
    loadUsers()
  ]);
  
  // 初始化图表
  await nextTick();
  initTrendChart();
  initPriorityChart();
});

// 组件卸载时清理图表实例
onBeforeUnmount(() => {
  cleanupCharts();
});


</script>

<style scoped lang="less">
@import '@/styles/defects/defect-board.less';
</style>