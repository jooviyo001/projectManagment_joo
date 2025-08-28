<template>
  <div class="modern-dashboard">
    <!-- 顶部欢迎横幅 -->
    <div class="dashboard-header">
      <div class="header-content">
        <div class="welcome-section">
          <h1 class="dashboard-title ellipse-title">
            <el-icon class="title-icon"><TrendCharts /></el-icon>
            项目管理仪表盘
          </h1>
          <p class="dashboard-subtitle">实时监控项目进展，高效管理团队协作</p>
        </div>
        <!-- 唯一的刷新按钮 -->
        <div class="header-actions">
          <el-button type="primary" :icon="Refresh" @click="refreshData" :loading="loading" size="large">
            刷新数据
          </el-button>
        </div>
      </div>
    </div>

    <!-- 游客欢迎卡片 -->
    <WelcomeCard :dashboard-stats="dashboardStats" />
    
    <!-- 统计概览区域 -->
    <div class="stats-section">
      <div class="section-header">
        <h2 class="section-title">
          <el-icon><DataAnalysis /></el-icon>
          数据概览
        </h2>
      </div>
      
      <StatsGrid v-if="!loading" key="stats-grid" :dashboard-stats="dashboardStats" />
      <div v-else key="stats-loading" class="loading-container">
        <div class="loading-cards">
          <div v-for="i in 4" :key="i" class="loading-card">
            <el-skeleton animated>
              <template #template>
                <div class="skeleton-card">
                  <el-skeleton-item variant="circle" style="width: 48px; height: 48px;" />
                  <div class="skeleton-content">
                    <el-skeleton-item variant="h3" style="width: 60%;" />
                    <el-skeleton-item variant="text" style="width: 80%;" />
                  </div>
                </div>
              </template>
            </el-skeleton>
          </div>
        </div>
      </div>
    </div>



    <!-- 数据分析模块区域 -->
    <div class="data-analysis-section">
      <div class="section-header">
        <h2 class="section-title">
          <el-icon><PieChart /></el-icon>
          数据分析模块
        </h2>
      </div>
      
      <DataAnalysisModule 
        v-if="!loading" 
        key="data-analysis-module" 
        :dashboard-stats="dashboardStats" 
        :refresh-trigger="refreshTrigger" 
      />
      <div v-else key="analysis-loading" class="loading-container">
        <el-skeleton :rows="8" animated />
      </div>
    </div>

    <!-- 最近活动区域 - 仅登录用户可见 -->
    <div v-if="isAuthenticated" class="recent-activity-section">
      <div class="section-header">
        <h2 class="section-title">
          <el-icon><Clock /></el-icon>
          最近活动
        </h2>
      </div>
      
      <RecentTasks v-if="!loading" key="recent-tasks" :recent-tasks="recentTasks" />
      <div v-else key="tasks-loading" class="loading-container">
        <el-skeleton :rows="5" animated />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useStore } from 'vuex';
import type { Task, DashboardStats } from '@/types';
import { WelcomeCard, StatsGrid, RecentTasks, DataAnalysisModule } from '@/components/dashboard';
import { getDashboardData, refreshDashboardData, clearDashboardCache } from '@/services/dashboardService';
import { ElMessage } from 'element-plus';
import {
  TrendCharts,
  DataAnalysis,
  Refresh,
  PieChart,
  Clock,
  More,
  User,
  List,
  Warning
} from '@element-plus/icons-vue';

const loading = ref(true);
const router = useRouter();
const store = useStore();
const refreshTrigger = ref(0);
const isAuthenticated = computed(() => store.getters.isAuthenticated);


const dashboardStats = ref<DashboardStats>({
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
  // 缺陷相关统计
  totalDefects: 0,
  myDefects: 0,
  overdueDefects: 0,
  resolvedDefects: 0,
  openDefects: 0,
  todoTasks: 0,
  inProgressTasks: 0,
  reviewTasks: 0,
  cancelledTasks: 0
});

const recentTasks = ref<Task[]>([]);

const loadDashboardData = async (forceRefresh: boolean = false) => {
  loading.value = true;
  try {
    // 根据用户是否登录来决定是否加载完整数据
    const data = await getDashboardData(undefined, forceRefresh);
    
    // 更新统计数据
    dashboardStats.value = {
      todoTasks: data.stats.todoTasks || 0,
      inProgressTasks: data.stats.inProgressTasks || 0,
      reviewTasks: data.stats.reviewTasks || 0,
      cancelledTasks: data.stats.cancelledTasks || 0,
      totalProjects: data.stats.totalProjects || 0,
      activeProjects: data.stats.activeProjects || 0,
      totalTasks: data.stats.totalTasks || 0,
      completedTasks: data.stats.completedTasks || 0,
      overdueTasks: data.stats.overdueTasks || 0,
      totalUsers: data.stats.totalUsers || 0,
      activeUsers: data.stats.activeUsers || 0,
      projectProgress: data.stats.projectProgress || 0,
      taskCompletionRate: data.stats.taskCompletionRate || 0,
      recentActivity: data.stats.recentActivity || 0,
      completedProjects: data.stats.completedProjects || 0,
      // 如果用户未登录，不显示个人任务数量
      myTasks: isAuthenticated.value ? (data.stats.myTasks || 0) : 0,
      teamMembers: data.stats.teamMembers || 0,
      // 缺陷相关字段，提供默认值
      totalDefects: data.stats.totalDefects || 0,
      // 如果用户未登录，不显示个人缺陷数量
      myDefects: isAuthenticated.value ? (data.stats.myDefects || 0) : 0,
      overdueDefects: data.stats.overdueDefects || 0,
      resolvedDefects: data.stats.resolvedDefects || 0,
      openDefects: data.stats.openDefects || 0,
    };
    
    // 更新最近任务，如果用户未登录，则不显示任务列表
    recentTasks.value = isAuthenticated.value ? (data.recentTasks || []) : [];
    
    // 只在强制刷新时显示成功消息
    if (forceRefresh) {
      ElMessage.success('仪表盘数据已刷新');
    }
  } catch (error: any) {
    console.error('加载仪表盘数据失败:', error);
    // 错误处理已在服务层完成，这里只需要设置默认数据
    dashboardStats.value = {
      todoTasks: 0,
      inProgressTasks: 0,
      reviewTasks: 0,
      cancelledTasks: 0,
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
    };
    recentTasks.value = [];
  } finally {
    loading.value = false;
  }
};



// 刷新数据
const refreshData = async () => {
    try {
      await loadDashboardData(true);
      refreshTrigger.value++;
    } catch (error) {
      console.error('刷新数据失败:', error);
    }
  };

  // 清除缓存
  const clearCache = () => {
    clearDashboardCache();
    ElMessage.success('缓存已清除');
  };

onMounted(() => {
  loadDashboardData();
});
</script>

<style scoped lang="less">
@import '@/styles/dashboard/dashboard.less';
</style>