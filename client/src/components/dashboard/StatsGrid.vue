<template>
  <div class="modern-stats-grid">
    <div 
      class="modern-stat-card" 
      v-for="stat in stats" 
      :key="stat.key"
      :style="{ 
        '--card-color': stat.color,
        '--card-color-rgb': hexToRgb(stat.color)
      }"
    >
      <div class="card-background">
        <div class="background-pattern"></div>
      </div>
      
      <div class="card-content">
        <div class="stat-header">
          <div class="stat-icon-wrapper">
            <el-icon class="stat-icon" :size="28">
              <component :is="stat.icon" />
            </el-icon>
          </div>
          <div class="stat-trend" v-if="stat.trend">
            <el-icon :class="['trend-icon', stat.trend > 0 ? 'trend-up' : 'trend-down']">
              <ArrowUp v-if="stat.trend > 0" />
              <ArrowDown v-else />
            </el-icon>
            <span class="trend-value">{{ Math.abs(stat.trend) }}%</span>
          </div>
        </div>
        
        <div class="stat-main">
          <div class="stat-value">{{ formatNumber(stat.value) }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
        
        <div class="stat-footer" v-if="stat.description">
          <span class="stat-description">{{ stat.description }}</span>
        </div>
      </div>
      
      <div class="card-glow"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useStore } from 'vuex';
import {
  Document,
  Folder,
  User,
  Clock,
  Warning,
  List,
  Check,
  UserFilled,
  TrendCharts,
  DataAnalysis,
  ArrowUp,
  ArrowDown,
} from '@element-plus/icons-vue';
import type { DashboardStats } from '@/types';

// 数字格式化函数
const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};

// 十六进制颜色转RGB函数
const hexToRgb = (hex: string): string => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (result) {
    const r = parseInt(result[1], 16);
    const g = parseInt(result[2], 16);
    const b = parseInt(result[3], 16);
    return `${r}, ${g}, ${b}`;
  }
  return '0, 0, 0';
};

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
    openDefects: 0,
    todoTasks: 0,
    inProgressTasks: 0,
    reviewTasks: 0,
    cancelledTasks: 0
  })
});
const store = useStore();

const stats = computed(() => {
  const dashboardData = props.dashboardStats || {
    totalProjects: 0,
    totalTasks: 0,
    teamMembers: 0,
    totalDefects: 0,
    completedTasks: 0,
    resolvedDefects: 0,
    activeProjects: 0,
    activeUsers: 0,
  };
  
  // 只显示四个核心统计卡片
  return [
    {
      key: 'total-projects',
      label: '项目总数',
      value: dashboardData.totalProjects,
      icon: Folder,
      color: '#9f7aea',
      trend: 12.5,
      description: `活跃 ${dashboardData.activeProjects} 个`,
    },
    {
      key: 'total-tasks',
      label: '任务总数',
      value: dashboardData.totalTasks,
      icon: List,
      color: '#4299e1',
      trend: 15.2,
      description: `完成率 ${Math.round(dashboardData.totalTasks > 0 ? (dashboardData.completedTasks / dashboardData.totalTasks) * 100 : 0)}%`,
    },
    {
      key: 'team-members',
      label: '团队成员数量',
      value: dashboardData.teamMembers,
      icon: UserFilled,
      color: '#ed8936',
      trend: 5.2,
      description: `活跃 ${dashboardData.activeUsers} 人`,
    },
    {
      key: 'total-defects',
      label: '缺陷总数',
      value: dashboardData.totalDefects,
      icon: Warning,
      color: '#f56565',
      trend: -8.3,
      description: `已解决 ${dashboardData.resolvedDefects} 个`,
    },
  ];
});
</script>

<style scoped lang="less">
@import '@/styles/dashboard/stats-grid.less';
</style>
