<template>
  <div class="data-analysis-module">
    <div class="module-header">
      <div v-if="loading" class="loading-indicator">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>加载数据中...</span>
      </div>
    </div>
    
    <!-- 项目模块 -->
    <div class="analysis-section">
      <div class="section-header">
        <h3 class="section-title">
          <el-icon><FolderOpened /></el-icon>
          项目分析
        </h3>
      </div>
      <div class="charts-row">
        <div class="chart-card">
          <div class="chart-header">
            <h4>项目任务数量分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container">
            <div ref="projectTasksChart" class="chart"></div>
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-header">
            <h4>项目分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container">
            <div ref="projectDistributionChart" class="chart"></div>
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-header">
            <h4>项目进度分析</h4>
            <span class="chart-type">直方图</span>
          </div>
          <div class="chart-container">
            <div ref="projectProgressChart" class="chart"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 任务模块 -->
    <div class="analysis-section">
      <div class="section-header">
        <h3 class="section-title">
          <el-icon><List /></el-icon>
          任务分析
        </h3>
      </div>
      <div class="charts-row">
        <div class="chart-card" v-if="isAuthenticated">
          <div class="chart-header">
            <h4>个人任务数量</h4>
            <span class="chart-type">直方图</span>
          </div>
          <div class="chart-container">
            <div ref="personalTasksChart" class="chart"></div>
          </div>
        </div>
        <div class="chart-card" v-else>
          <div class="chart-header">
            <h4>个人任务数量</h4>
            <span class="chart-type">直方图</span>
          </div>
          <div class="chart-container guest-notice">
            <el-empty description="登录后查看个人任务数据" :image-size="100">
              <el-button type="primary" @click="goToLogin">立即登录</el-button>
            </el-empty>
          </div>
        </div>
        <div class="chart-card" v-if="taskAnalytics && taskAnalytics.taskStatusAnalysis && taskAnalytics.taskStatusAnalysis.length > 0">
          <div class="chart-header">
            <h4>任务状态分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container">
            <div ref="taskStatusChart" class="chart"></div>
          </div>
        </div>
        <div class="chart-card" v-else>
          <div class="chart-header">
            <h4>任务状态分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container guest-notice">
            <el-empty description="暂无任务状态数据" :image-size="100"></el-empty>
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-header">
            <h4>任务优先级分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container">
            <div ref="taskPriorityChart" class="chart"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 缺陷模块 -->
    <div class="analysis-section">
      <div class="section-header">
        <h3 class="section-title">
          <el-icon><Warning /></el-icon>
          缺陷分析
        </h3>
      </div>
      <div class="charts-row">
        <div class="chart-card">
          <div class="chart-header">
            <h4>缺陷趋势分析</h4>
            <span class="chart-type">折线图</span>
          </div>
          <div class="chart-container">
            <div ref="defectTrendsChart" class="chart"></div>
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-header">
            <h4>缺陷状态分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container">
            <div ref="defectStatusChart" class="chart"></div>
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-header">
            <h4>缺陷严重程度分布</h4>
            <span class="chart-type">饼图</span>
          </div>
          <div class="chart-container">
            <div ref="defectSeverityChart" class="chart"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch, onBeforeUnmount } from 'vue';
import * as echarts from 'echarts';
import type { DashboardStats } from '@/types/dashboard';
import { TaskStatus } from '@/types/task';
import { FolderOpened, List, Warning, Loading } from '@element-plus/icons-vue';
import { getDashboardAnalytics, getProjectAnalytics, getTaskAnalytics, getDefectAnalytics } from '@/api/analytics';
import type { 
  DashboardAnalyticsData, 
  ProjectAnalyticsResponse, 
  TaskAnalyticsResponse, 
  DefectAnalyticsResponse 
} from '@/api/analytics';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { TASK_STATUS_MAP, TASK_STATUS_COLOR_MAP } from '@/constants';
import { PROJECT_STATUS_MAP, PROJECT_STATUS_COLOR_MAP } from '@/constants/project';

// 获取当前主题下的文字颜色
const getThemeTextColor = () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return isDark ? '#f8fafc' : '#374151';
};

// 获取当前主题下的次要文字颜色
const getThemeSecondaryTextColor = () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return isDark ? '#e2e8f0' : '#6b7280';
};

interface Props {
  dashboardStats: DashboardStats;
  refreshTrigger?: number;
}

const props = withDefaults(defineProps<Props>(), {
  refreshTrigger: 0
});

// Chart refs
const projectTasksChart = ref<HTMLElement>();
const projectDistributionChart = ref<HTMLElement>();
const projectProgressChart = ref<HTMLElement>();
const personalTasksChart = ref<HTMLElement>();
const taskStatusChart = ref<HTMLElement>();
const taskPriorityChart = ref<HTMLElement>();
const defectTrendsChart = ref<HTMLElement>();
const defectStatusChart = ref<HTMLElement>();
const defectSeverityChart = ref<HTMLElement>();

// Chart instances
let projectTasksChartInstance: echarts.ECharts | null = null;
let projectDistributionChartInstance: echarts.ECharts | null = null;
let projectProgressChartInstance: echarts.ECharts | null = null;
let personalTasksChartInstance: echarts.ECharts | null = null;
let taskStatusChartInstance: echarts.ECharts | null = null;
let taskPriorityChartInstance: echarts.ECharts | null = null;
let defectTrendsChartInstance: echarts.ECharts | null = null;
let defectStatusChartInstance: echarts.ECharts | null = null;
let defectSeverityChartInstance: echarts.ECharts | null = null;

// 路由
const router = useRouter();

// 数据存储
const analyticsData = ref<DashboardAnalyticsData | null>(null);
const projectAnalytics = ref<ProjectAnalyticsResponse | null>(null);
const taskAnalytics = ref<TaskAnalyticsResponse | null>(null);
const defectAnalytics = ref<DefectAnalyticsResponse | null>(null);
const loading = ref(false);
const isAuthenticated = ref(true); // 添加用户认证状态

// 根据任务状态获取对应的任务数量
const getTaskStatusCount = (status: TaskStatus, stats: DashboardStats): number => {
  switch (status) {
    case TaskStatus.TODO:
      return stats.todoTasks || 0;
    case TaskStatus.IN_PROGRESS:
      return stats.inProgressTasks || 0;
    case TaskStatus.REVIEW:
      return stats.reviewTasks || 0;
    case TaskStatus.DONE:
      return stats.completedTasks || 0;
    case TaskStatus.CANCELLED:
      return stats.cancelledTasks || 0;
    default:
      return 0;
  }
};

// 跳转到登录页面
const goToLogin = () => {
  router.push('/login');
};

// 数据获取函数
const loadAllData = async () => {
  loading.value = true;
  try {
    const [dashboardRes, projectRes, taskRes, defectRes] = await Promise.allSettled([
      getDashboardAnalytics(),
      getProjectAnalytics(),
      getTaskAnalytics(),
      getDefectAnalytics()
    ]);

    if (dashboardRes.status === 'fulfilled') {
      analyticsData.value = dashboardRes.value.data;
    }
    if (projectRes.status === 'fulfilled') {
      projectAnalytics.value = projectRes.value.data;
    }
    if (taskRes.status === 'fulfilled') {
      taskAnalytics.value = taskRes.value.data;
    }
    if (defectRes.status === 'fulfilled') {
      defectAnalytics.value = defectRes.value.data;
    }
  } catch (error) {
    console.error('加载数据失败:', error);
    ElMessage.error('加载数据失败');
  } finally {
    loading.value = false;
  }
};

// 初始化项目任务数量直方图
const initProjectTasksChart = () => {
  if (!projectTasksChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (projectTasksChartInstance) {
    projectTasksChartInstance.dispose();
    projectTasksChartInstance = null;
  }
  
  projectTasksChartInstance = echarts.init(projectTasksChart.value);
  
  // 使用analytics数据
  const projectTaskData = projectAnalytics.value?.projectTaskDistribution || [];
  const permission_names = projectTaskData.map(item => item.permission_name);
  const taskCounts = projectTaskData.map(item => item.taskCount);
  
  const textColor = getThemeTextColor();
  
  const option = {
    title: {
      text: '',
      textStyle: { fontSize: 14, color: textColor }
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: permission_names.length > 0 ? permission_names : ['暂无项目'],
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '任务数量',
      type: 'bar',
      data: taskCounts.length > 0 ? taskCounts : [0],
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#409EFF' },
          { offset: 1, color: '#79bbff' }
        ])
      }
    }]
  };
  
  projectTasksChartInstance.setOption(option);
};

// 初始化项目分布饼图
const initProjectDistributionChart = () => {
  if (!projectDistributionChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (projectDistributionChartInstance) {
    projectDistributionChartInstance.dispose();
    projectDistributionChartInstance = null;
  }
  
  projectDistributionChartInstance = echarts.init(projectDistributionChart.value);
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '项目分布',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      label: {
        show: false,
        position: 'center'
      },
      emphasis: {
        label: {
          show: true,
          fontSize: '18',
          fontWeight: 'bold'
        }
      },
      labelLine: {
        show: false
      },
      data: projectAnalytics.value?.projectDistribution?.map(item => ({
        value: item.count,
        name: PROJECT_STATUS_MAP[item.status as keyof typeof PROJECT_STATUS_MAP] || item.statusLabel,
        itemStyle: { color: PROJECT_STATUS_COLOR_MAP[item.status as keyof typeof PROJECT_STATUS_COLOR_MAP] || item.color }
      })) || [
        { value: 0, name: '暂无数据', itemStyle: { color: '#E6A23C' } }
      ]
    }]
  };
  
  projectDistributionChartInstance.setOption(option);
};

// 初始化项目进度图表
const initProjectProgressChart = () => {
  if (!projectProgressChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (projectProgressChartInstance) {
    projectProgressChartInstance.dispose();
    projectProgressChartInstance = null;
  }
  
  projectProgressChartInstance = echarts.init(projectProgressChart.value);
  
  // 使用analytics数据
  const projectProgressData = projectAnalytics.value?.projectProgressAnalysis || [];
  const permission_names = projectProgressData.map(item => item.permission_name);
  const progressValues = projectProgressData.map(item => item.progress);
  
  const textColor = getThemeTextColor();
  
  const option = {
    title: {
      text: '',
      textStyle: { fontSize: 14, color: textColor }
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: permission_names.length > 0 ? permission_names : ['暂无项目'],
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: { 
        fontSize: 12,
        formatter: '{value}%',
        color: textColor
      }
    },
    series: [{
      name: '完成进度',
      type: 'bar',
      data: progressValues.length > 0 ? progressValues : [0],
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#67C23A' },
          { offset: 1, color: '#95d475' }
        ])
      }
    }]
  };
  
  projectProgressChartInstance.setOption(option);
};

// 初始化个人任务数量直方图
const initPersonalTasksChart = () => {
  if (!personalTasksChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (personalTasksChartInstance) {
    personalTasksChartInstance.dispose();
    personalTasksChartInstance = null;
  }
  
  personalTasksChartInstance = echarts.init(personalTasksChart.value);
  
  // 使用analytics数据
  const userWorkloadData = taskAnalytics.value?.userTaskWorkload || [];
  const topUsers = userWorkloadData.slice(0, 10); // 取前10个用户
  
  const userNames = topUsers.map(item => item.userName);
  const taskCounts = topUsers.map(item => item.totalTasks);
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: userNames.length > 0 ? userNames : ['暂无数据'],
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '任务数量',
      type: 'bar',
      data: taskCounts.length > 0 ? taskCounts : [0],
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#67C23A' },
          { offset: 1, color: '#95d475' }
        ])
      }
    }]
  };
  
  personalTasksChartInstance.setOption(option);
};

// 初始化任务状态饼图
const initTaskStatusChart = () => {
  if (!taskStatusChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (taskStatusChartInstance) {
    taskStatusChartInstance.dispose();
    taskStatusChartInstance = null;
  }
  
  // 使用analytics数据
  let taskStatusData = taskAnalytics.value?.taskStatusAnalysis || [];
  
  // 如果没有数据，使用默认的任务状态数据
  if (taskStatusData.length === 0) {
    // 使用枚举确保包含所有任务状态
    taskStatusData = Object.values(TaskStatus)
      .filter(status => status !== TaskStatus.ALL) // 排除"全部"选项
      .map(status => ({
        count: 0,
        status: status,
        statusLabel: TASK_STATUS_MAP[status],
        color: TASK_STATUS_COLOR_MAP[status],
        percentage: 0
      }));
  } else {
    // 确保所有状态都存在，如果后端返回的数据缺少某些状态，则添加它们
    const existingStatuses = taskStatusData.map(item => item.status);
    
    Object.values(TaskStatus)
      .filter(status => status !== TaskStatus.ALL && !existingStatuses.includes(status))
      .forEach(missingStatus => {
        taskStatusData.push({
          count: 0,
          status: missingStatus,
          statusLabel: TASK_STATUS_MAP[missingStatus],
          color: TASK_STATUS_COLOR_MAP[missingStatus],
          percentage: 0
        });
      });
  }
  
  // 初始化图表
  taskStatusChartInstance = echarts.init(taskStatusChart.value);
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '任务状态',
      type: 'pie',
      radius: '70%',
      data: taskStatusData.map(item => ({
        value: item.count,
        name: item.statusLabel,
        itemStyle: { color: item.color }
      })),
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  };
  
  taskStatusChartInstance.setOption(option);
};

// 初始化任务优先级饼图
const initTaskPriorityChart = () => {
  if (!taskPriorityChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (taskPriorityChartInstance) {
    taskPriorityChartInstance.dispose();
    taskPriorityChartInstance = null;
  }
  
  taskPriorityChartInstance = echarts.init(taskPriorityChart.value);
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '任务优先级',
      type: 'pie',
      radius: ['40%', '70%'],
      data: taskAnalytics.value?.taskPriorityAnalysis?.map(item => ({
        value: item.count,
        name: item.priorityLabel,
        itemStyle: { color: item.color }
      })) || [
        { value: 0, name: '暂无数据', itemStyle: { color: '#E6A23C' } }
      ],
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  };
  
  taskPriorityChartInstance.setOption(option);
};

// 初始化缺陷趋势折线图
const initDefectTrendsChart = () => {
  if (!defectTrendsChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (defectTrendsChartInstance) {
    defectTrendsChartInstance.dispose();
    defectTrendsChartInstance = null;
  }
  
  defectTrendsChartInstance = echarts.init(defectTrendsChart.value);
  
  // 使用analytics数据
  const defectTrendData = defectAnalytics.value?.defectTrendData || [];
  const months = defectTrendData.map(item => item.period);
  const newDefectsData = defectTrendData.map(item => item.newDefects);
  const fixedDefectsData = defectTrendData.map(item => item.resolvedDefects);
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['新增缺陷', '已解决缺陷'],
      textStyle: { 
        fontSize: 12,
        color: textColor
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: months.length > 0 ? months : ['暂无数据'],
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [
      {
        name: '新增缺陷',
        type: 'line',
        data: newDefectsData.length > 0 ? newDefectsData : [0],
        itemStyle: { color: '#F56C6C' },
        lineStyle: { color: '#F56C6C' }
      },
      {
        name: '已解决缺陷',
        type: 'line',
        data: fixedDefectsData.length > 0 ? fixedDefectsData : [0],
        itemStyle: { color: '#67C23A' },
        lineStyle: { color: '#67C23A' }
      }
    ]
  };
  
  defectTrendsChartInstance.setOption(option);
};

// 初始化缺陷状态饼图
const initDefectStatusChart = () => {
  if (!defectStatusChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (defectStatusChartInstance) {
    defectStatusChartInstance.dispose();
    defectStatusChartInstance = null;
  }
  
  defectStatusChartInstance = echarts.init(defectStatusChart.value);
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '缺陷状态',
      type: 'pie',
      radius: '70%',
      data: defectAnalytics.value?.defectStatusAnalysis?.map(item => ({
        value: item.count,
        name: item.statusLabel,
        itemStyle: { color: item.color }
      })) || [
        { value: 0, name: '暂无数据', itemStyle: { color: '#E6A23C' } }
      ],
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  };
  
  defectStatusChartInstance.setOption(option);
};

// 初始化缺陷严重程度饼图
const initDefectSeverityChart = () => {
  if (!defectSeverityChart.value) return;
  
  // 如果图表实例已存在，先销毁
  if (defectSeverityChartInstance) {
    defectSeverityChartInstance.dispose();
    defectSeverityChartInstance = null;
  }
  
  defectSeverityChartInstance = echarts.init(defectSeverityChart.value);
  
  // 使用analytics数据
  const defectSeverityData = defectAnalytics.value?.defectSeverityAnalysis || [];
  
  const textColor = getThemeTextColor();
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      textStyle: { 
        fontSize: 12,
        color: textColor
      }
    },
    series: [{
      name: '缺陷严重程度',
      type: 'pie',
      radius: ['40%', '70%'],
      data: defectSeverityData.map(item => ({
        value: item.count,
        name: item.severityLabel,
        itemStyle: { color: item.color }
      })),
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  };
  
  defectSeverityChartInstance.setOption(option);
};

// 初始化所有图表
const initAllCharts = async () => {
  await nextTick();
  
  initProjectTasksChart();
  initProjectDistributionChart();
  initProjectProgressChart();
  initPersonalTasksChart();
  initTaskStatusChart();
  initTaskPriorityChart();
  initDefectTrendsChart();
  initDefectStatusChart();
  initDefectSeverityChart();
};

// 更新图表
const updateCharts = () => {
  // 更新项目分布图表
  if (projectDistributionChartInstance) {
    projectDistributionChartInstance.setOption({
      series: [{
        data: [
          { value: props.dashboardStats.activeProjects, name: PROJECT_STATUS_MAP.active, itemStyle: { color: PROJECT_STATUS_COLOR_MAP.active } },
          { value: props.dashboardStats.completedProjects, name: PROJECT_STATUS_MAP.completed, itemStyle: { color: PROJECT_STATUS_COLOR_MAP.completed } },
          { value: props.dashboardStats.totalProjects - props.dashboardStats.activeProjects - props.dashboardStats.completedProjects, name: PROJECT_STATUS_MAP.planning, itemStyle: { color: PROJECT_STATUS_COLOR_MAP.planning } }
        ]
      }]
    });
  }
  
  // 如果有任务状态数据，更新任务状态图表
  if (taskStatusChartInstance && props.dashboardStats) {
    // 使用枚举和常量来更新任务状态图表
    // 确保包含所有任务状态
    const taskStatusData = Object.values(TaskStatus)
      .filter(status => status !== TaskStatus.ALL) // 排除"全部"选项
      .map(status => ({
        value: getTaskStatusCount(status, props.dashboardStats),
        name: TASK_STATUS_MAP[status],
        itemStyle: { color: TASK_STATUS_COLOR_MAP[status] }
      }));
    
    taskStatusChartInstance.setOption({
      series: [{
        data: taskStatusData
      }]
    });
  }
  
  // 更新缺陷状态图表
  if (defectStatusChartInstance) {
    defectStatusChartInstance.setOption({
      series: [{
        data: [
          { value: props.dashboardStats.openDefects, name: '开放', itemStyle: { color: '#F56C6C' } },
          { value: props.dashboardStats.resolvedDefects, name: '已解决', itemStyle: { color: '#67C23A' } },
          { value: props.dashboardStats.overdueDefects, name: '逾期', itemStyle: { color: '#E6A23C' } }
        ]
      }]
    });
  }
};

// 处理窗口大小变化
const handleResize = () => {
  const charts = [
    projectTasksChartInstance,
    projectDistributionChartInstance,
    projectProgressChartInstance,
    personalTasksChartInstance,
    taskStatusChartInstance,
    taskPriorityChartInstance,
    defectTrendsChartInstance,
    defectStatusChartInstance,
    defectSeverityChartInstance
  ];
  
  charts.forEach(chart => {
    if (chart) {
      chart.resize();
    }
  });
};

// 监听dashboardStats变化
watch(() => props.dashboardStats, updateCharts, { deep: true });

watch(() => props.refreshTrigger, async () => {
  await loadAllData();
  initAllCharts();
});

// 监听analytics数据变化，重新初始化图表
watch([taskAnalytics, defectAnalytics], () => {
  // 重新初始化analytics数据的图表
  initTaskStatusChart();
  initTaskPriorityChart();
  initDefectTrendsChart();
  initDefectStatusChart();
  initDefectSeverityChart();
}, { deep: true });

// 监听主题变化，更新图表文字颜色
const updateChartsTheme = () => {
  nextTick(() => {
    initAllCharts();
  });
};

// 监听主题属性变化
const themeObserver = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
      updateChartsTheme();
    }
  });
});

onMounted(async () => {
  await loadAllData();
  await nextTick();
  initAllCharts();
  window.addEventListener('resize', handleResize);
  
  // 开始监听主题变化
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });
});

// 清理
const cleanup = () => {
  window.removeEventListener('resize', handleResize);
  
  // 清理主题监听器
  themeObserver.disconnect();
  
  const charts = [
    projectTasksChartInstance,
    projectDistributionChartInstance,
    projectProgressChartInstance,
    personalTasksChartInstance,
    taskStatusChartInstance,
    taskPriorityChartInstance,
    defectTrendsChartInstance,
    defectStatusChartInstance,
    defectSeverityChartInstance
  ];
  
  charts.forEach(chart => {
    if (chart) {
      chart.dispose();
    }
  });
};

// 组件卸载前清理
onBeforeUnmount(cleanup);
</script>

<style scoped lang="less">
.data-analysis-module {
  padding: 20px;
  background: transparent; /* 去除背景色，使用透明背景 */
  /* border-radius: 12px; 去除圆角 */
  
  .module-header {
    text-align: center;
    margin-bottom: 32px;
    
    h3 {
      font-size: 24px;
      font-weight: 600;
      color: var(--heading-color); /* 使用标准的heading-color变量 */
      margin: 0 0 8px 0;
      
      // 白天模式下使用标准黑色
      .main-layout.daytime & {
        color: var(--heading-color);
      }
      
      // 夜晚模式下使用标准颜色
      .main-layout.nighttime & {
        color: var(--heading-color);
      }
    }
    
    p {
      font-size: 14px;
      color: #c0c4cc;
      margin: 0 0 16px 0;
    }
    
    .loading-indicator {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      color: #409EFF;
      font-size: 14px;
      
      .el-icon {
        font-size: 16px;
      }
    }
  }
  
  .analysis-section {
    margin-bottom: 32px;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    .section-header {
      display: flex;
      align-items: center;
      margin-bottom: 20px;
      
      .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 18px;
        font-weight: 600;
        color: var(--heading-color); /* 使用标准的heading-color变量 */
        margin: 0;
        
        // 白天模式下使用标准黑色
        .main-layout.daytime & {
          color: var(--heading-color);
        }
        
        // 夜晚模式下使用标准颜色
        .main-layout.nighttime & {
          color: var(--heading-color);
        }
        
        .el-icon {
          color: #409EFF;
        }
      }
    }
    
    .charts-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      
      @media (max-width: 1200px) {
        grid-template-columns: repeat(2, 1fr);
      }
      
      @media (max-width: 768px) {
        grid-template-columns: 1fr;
      }
      
      .chart-card {
        border-radius: 16px; // 增大圆角，更现代化
        padding: 20px;
        overflow: hidden;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        cursor: pointer;
        position: relative;
        transform-style: preserve-3d; // 启用3D变换
        perspective: 1000px; // 设置透视效果
        transform: translateY(0) rotateX(1deg) rotateY(-1deg); // 默认状态下的轻微3D效果
        
        // 白天模式样式
        html[data-theme="light"] & {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow: 
            0 8px 32px rgba(0, 0, 0, 0.08),
            0 4px 16px rgba(0, 0, 0, 0.04);
        }
        
        // 夜晚模式样式 - 宇宙星空风格
        html[data-theme="dark"] & {
          background: rgba(31, 41, 55, 0.8);
          backdrop-filter: blur(16px) saturate(150%);
          border: 1px solid rgba(139, 92, 246, 0.2);
          box-shadow: 
            0 8px 32px rgba(0, 0, 0, 0.4),
            0 4px 16px rgba(139, 92, 246, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.1);
        }
        
        &:hover {
          transform: translateY(-8px) scale(1.02) rotateX(5deg) rotateY(-5deg); // 增强3D效果
          
          // 白天模式悬停效果
          html[data-theme="light"] & {
            box-shadow: 
              0 20px 40px rgba(0, 0, 0, 0.12),
              0 8px 16px rgba(0, 0, 0, 0.08);
            border: 1px solid rgba(0, 0, 0, 0.1);
          }
          
          // 夜晚模式悬停效果 - 宇宙星空风格
          html[data-theme="dark"] & {
            background: rgba(31, 41, 55, 0.9);
            box-shadow: 
              0 20px 60px rgba(0, 0, 0, 0.5),
              0 8px 24px rgba(139, 92, 246, 0.2),
              inset 0 1px 0 rgba(255, 255, 255, 0.15);
            border: 1px solid rgba(139, 92, 246, 0.4);
          }
        }
        
        .chart-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          
          h4 {
            font-size: 16px;
            font-weight: 700; // 增加字体重量
            margin: 0;
            
            // 白天模式下的标题颜色
            html[data-theme="light"] & {
              color: #1f2937 !important;
              text-shadow: none;
            }
            
            // 夜晚模式下的标题颜色 - 宇宙星空风格
            html[data-theme="dark"] & {
              color: #f8fafc !important;
              text-shadow: 0 0 8px rgba(139, 92, 246, 0.3);
            }
          }
          
          .chart-type {
            font-size: 12px;
            padding: 4px 8px;
            border-radius: 6px;
            font-weight: 500;
            
            // 白天模式下的标签样式
            html[data-theme="light"] & {
              color: #6b7280;
              background: rgba(0, 0, 0, 0.05);
              border: 1px solid rgba(0, 0, 0, 0.1);
            }
            
            // 夜晚模式下的标签样式 - 宇宙星空风格
            html[data-theme="dark"] & {
              color: #e2e8f0;
              background: rgba(139, 92, 246, 0.2);
              border: 1px solid rgba(139, 92, 246, 0.3);
            }
          }
        }
        
        .chart-container {
          .chart {
            width: 100%;
            height: 300px;
          }
        }
      }
    }
  }
}

// 夜间模式下 - 使用 CSS 变量系统而非媒体查询
.main-layout.nighttime .data-analysis-module {
  background: transparent;
  
  .analysis-section {
    .section-header {
      .section-title {
        color: var(--heading-color);
        
        .el-icon {
          color: #fb923c; // 橘黄色图标
        }
      }
    }
  }
}
</style>
