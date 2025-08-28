<template>
  <div class="modern-charts-grid">
    <!-- 项目进度图表 -->
    <div class="modern-chart-card">
      <div class="chart-header">
        <div class="chart-title">
          <el-icon class="title-icon"><TrendCharts /></el-icon>
          <span>项目进度分析</span>
        </div>
        <div class="chart-actions">
          <el-button text type="primary" :icon="FullScreen" size="small" @click="openFullScreen('projectProgress')">
            全屏
          </el-button>
        </div>
      </div>
      
      <div class="chart-content">
        <div class="chart-stats">
          <div class="stat-item">
            <span class="stat-label">进行中</span>
            <span class="stat-value progress">8</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">已完成</span>
            <span class="stat-value completed">12</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">总计</span>
            <span class="stat-value total">20</span>
          </div>
        </div>
        
        <div class="chart-container">
          <div class="progress-ring">
            <svg class="progress-svg" viewBox="0 0 120 120">
              <circle
                class="progress-bg"
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#e5e7eb"
                stroke-width="8"
              />
              <circle
                class="progress-bar"
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="url(#gradient1)"
                stroke-width="8"
                stroke-linecap="round"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="progressOffset"
              />
              <defs>
                <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#667eea" />
                  <stop offset="100%" stop-color="#764ba2" />
                </linearGradient>
              </defs>
            </svg>
            <div class="progress-text">
              <span class="progress-percentage">{{ completionRate }}%</span>
              <span class="progress-label">完成率</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 任务状态图表 -->
    <div class="modern-chart-card">
      <div class="chart-header">
        <div class="chart-title">
          <el-icon class="title-icon"><PieChart /></el-icon>
          <span>任务状态分布</span>
        </div>
        <div class="chart-actions">
          <el-button text type="primary" :icon="FullScreen" size="small" @click="openFullScreen('taskDistribution')">
            全屏
          </el-button>
        </div>
      </div>
      
      <div class="chart-content">
        <div class="task-distribution">
          <div class="distribution-item" v-for="item in taskDistribution" :key="item.status">
            <div class="item-indicator" :style="{ backgroundColor: item.color }"></div>
            <div class="item-info">
              <span class="item-label">{{ item.label }}</span>
              <span class="item-count">{{ item.count }}</span>
            </div>
            <div class="item-percentage">{{ item.percentage }}%</div>
          </div>
        </div>
        
        <div class="chart-visual">
          <div class="donut-chart">
            <svg viewBox="0 0 100 100" class="donut-svg">
              <circle
                v-for="(segment, index) in donutSegments"
                :key="index"
                cx="50"
                cy="50"
                r="30"
                fill="none"
                :stroke="segment.color"
                stroke-width="12"
                :stroke-dasharray="segment.dashArray"
                :stroke-dashoffset="segment.dashOffset"
                stroke-linecap="round"
                class="donut-segment"
              />
            </svg>
            <div class="donut-center">
              <span class="total-tasks">{{ totalTasks }}</span>
              <span class="total-label">总任务</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 全屏图表对话框 -->
  <el-dialog
    v-model="dialogVisible"
    :title="currentChart === 'projectProgress' ? '项目进度分析' : '任务状态分布'"
    fullscreen
    destroy-on-close
  >
    <div v-if="currentChart === 'projectProgress'" class="full-screen-chart-content">
      <!-- 项目进度图表内容 -->
      <div class="chart-stats">
        <div class="stat-item">
          <span class="stat-label">进行中</span>
          <span class="stat-value progress">{{ projectsInProgress }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">已完成</span>
          <span class="stat-value completed">{{ projectsCompleted }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">总计</span>
          <span class="stat-value total">{{ totalProjects }}</span>
        </div>
      </div>
      <div class="chart-container">
        <div class="progress-ring">
          <svg class="progress-svg" viewBox="0 0 120 120">
            <circle
              class="progress-bg"
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#e5e7eb"
              stroke-width="8"
            />
            <circle
              class="progress-bar"
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="url(#gradient1)"
              stroke-width="8"
              stroke-linecap="round"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="progressOffset"
            />
            <defs>
              <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#667eea" />
                <stop offset="100%" stop-color="#764ba2" />
              </linearGradient>
            </defs>
          </svg>
          <div class="progress-text">
            <span class="progress-percentage">{{ completionRate }}%</span>
            <span class="progress-label">完成率</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="currentChart === 'taskDistribution'" class="full-screen-chart-content">
      <!-- 任务状态分布图表内容 -->
      <div class="task-distribution">
        <div class="distribution-item" v-for="item in taskDistribution" :key="item.status">
          <div class="item-indicator" :style="{ backgroundColor: item.color }"></div>
          <div class="item-info">
            <span class="item-label">{{ item.label }}</span>
            <span class="item-count">{{ item.count }}</span>
          </div>
          <div class="item-percentage">{{ item.percentage }}%</div>
        </div>
      </div>
      <div class="chart-visual">
        <div class="donut-chart">
          <svg viewBox="0 0 100 100" class="donut-svg">
            <circle
              v-for="(segment, index) in donutSegments"
              :key="index"
              cx="50"
              cy="50"
              r="30"
              fill="none"
              :stroke="segment.color"
              stroke-width="12"
              :stroke-dasharray="segment.dashArray"
              :stroke-dashoffset="segment.dashOffset"
              stroke-linecap="round"
              class="donut-segment"
            />
          </svg>
          <div class="donut-center">
            <span class="total-tasks">{{ totalTasks }}</span>
            <span class="total-label">总任务</span>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { TrendCharts, PieChart, FullScreen } from '@element-plus/icons-vue';
import { ElDialog } from 'element-plus';
import type { DashboardStats } from '@/types';

interface Props {
  dashboardStats?: DashboardStats;
}

const props = withDefaults(defineProps<Props>(), {
  dashboardStats: () => ({
    totalProjects: 0,
    activeProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    totalUsers: 0,
    activeUsers: 0,
    projectProgress: 0,
    taskCompletionRate: 0,
    recentActivity: 0,
    completedProjects: 0,
    myTasks: 0,
    teamMembers: 0,
    totalDefects: 0,
    myDefects: 0,
    overdueDefects: 0,
    resolvedDefects: 0,
    openDefects: 0
  })
});

const dialogVisible = ref(false);
const currentChart = ref<'projectProgress' | 'taskDistribution' | null>(null);

const openFullScreen = (chartType: 'projectProgress' | 'taskDistribution') => {
  currentChart.value = chartType;
  dialogVisible.value = true;
};

// 使用真实的项目数据
const projectsInProgress = computed(() => props.dashboardStats.activeProjects);
const projectsCompleted = computed(() => props.dashboardStats.completedProjects);
const totalProjects = computed(() => props.dashboardStats.totalProjects);

// 项目完成率计算
const completionRate = computed(() => {
  if (totalProjects.value === 0) return 0;
  return Math.round((projectsCompleted.value / totalProjects.value) * 100);
});

// 进度环计算
const circumference = 2 * Math.PI * 50; // r=50
const progressOffset = computed(() => {
  const progress = completionRate.value / 100;
  return circumference - (progress * circumference);
});

// 任务分布数据 - 基于真实数据计算
const taskDistribution = computed(() => {
  const totalTasks = props.dashboardStats.totalTasks;
  const completedTasks = props.dashboardStats.completedTasks;
  const overdueTasks = props.dashboardStats.overdueTasks;
  
  // 估算其他状态的任务数量
  const remainingTasks = totalTasks - completedTasks - overdueTasks;
  const todoTasks = Math.floor(remainingTasks * 0.4); // 40% 待办
  const progressTasks = Math.floor(remainingTasks * 0.4); // 40% 进行中
  const reviewTasks = remainingTasks - todoTasks - progressTasks; // 剩余为待审核

  const tasks = [
    {
      status: 'todo',
      label: '待办',
      count: todoTasks,
      color: '#94a3b8'
    },
    {
      status: 'progress',
      label: '进行中',
      count: progressTasks,
      color: '#3b82f6'
    },
    {
      status: 'review',
      label: '待审核',
      count: reviewTasks,
      color: '#f59e0b'
    },
    {
      status: 'completed',
      label: '已完成',
      count: completedTasks,
      color: '#10b981'
    }
  ];

  // 计算百分比
  return tasks.map(task => ({
    ...task,
    percentage: totalTasks > 0 ? Math.round((task.count / totalTasks) * 100) : 0
  }));
});

// 总任务数
const totalTasks = computed(() => {
  return props.dashboardStats.totalTasks;
});

// 甜甜圈图段计算
const donutSegments = computed(() => {
  const total = totalTasks.value;
  if (total === 0) return [];
  
  let currentOffset = 0;
  const circumference = 2 * Math.PI * 30; // r=30
  
  return taskDistribution.value.map(item => {
    const percentage = item.count / total;
    const dashArray = `${percentage * circumference} ${circumference}`;
    const dashOffset = -currentOffset;
    currentOffset += percentage * circumference;
    
    return {
      color: item.color,
      dashArray,
      dashOffset
    };
  });
});
</script>

<style scoped lang="less">
@import '@/styles/dashboard/charts-grid.less';
</style>