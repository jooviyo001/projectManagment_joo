<template>
  <div class="modern-welcome-card">
    <!-- 已登录用户的欢迎信息 -->
    <div v-if="isAuthenticated" class="welcome-authenticated" @click="goToProfile">
      <div class="welcome-background">
        <div class="background-pattern"></div>
        <div class="background-gradient"></div>
      </div>
      
      <div class="welcome-content">
        <div class="welcome-info">
          <div class="user-avatar">
            <el-avatar :size="64" :src="avatarUrl" @error="onAvatarError">
              <el-icon><User /></el-icon>
            </el-avatar>
          </div>
          <div class="user-details">
            <h2 class="welcome-title">
              {{ getGreeting() }}，{{ userInfo?.name || userInfo?.username || '用户' }}！
            </h2>
            <p class="welcome-subtitle">
              今天是 {{ getCurrentDate() }}，您有 {{ pendingTasksCount }} 个待处理任务
            </p>
            <div class="user-role" v-if="userInfo?.role">
              {{ formatRole(userInfo.role) }}
              <span class="profile-hint">(点击查看个人资料)</span>
            </div>
          </div>
        </div>
        

      </div>
    </div>
    
    <!-- 未登录用户的欢迎信息 -->
    <div v-else class="welcome-guest">
      <div class="guest-background">
        <div class="background-pattern"></div>
        <div class="background-gradient"></div>
      </div>
      
      <div class="guest-content">
        <div class="guest-info">
          <div class="guest-icon">
            <el-icon :size="48"><Star /></el-icon>
          </div>
          <div class="guest-details">
            <h2 class="guest-title">欢迎访问项目管理系统</h2>
            <p class="guest-subtitle">
              体验强大的项目管理功能，提升团队协作效率
            </p>
          </div>
        </div>
        
        <div class="guest-actions">
          <el-button type="primary" @click="goToLogin" size="large">
            <el-icon><User /></el-icon> 登录系统
          </el-button>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import { User, Star } from '@element-plus/icons-vue';
import { resolveAvatarUrl } from '@/utils/avatar';
import type { DashboardStats } from '@/types';

// 定义props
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
    teamMembers: 0,
    activeUsers: 0,
    projectProgress: 0,
    taskCompletionRate: 0,
    recentActivity: 0,
    completedProjects: 0,
    myTasks: 0,
    todoTasks: 0,
    inProgressTasks: 0,
    reviewTasks: 0,
    cancelledTasks: 0,
    totalDefects: 0,
    myDefects: 0,
    overdueDefects: 0,
    resolvedDefects: 0,
    openDefects: 0,
  })
});

const store = useStore();
const router = useRouter();

// 计算是否已认证
const isAuthenticated = computed(() => store.getters.isAuthenticated);

// 获取用户信息
const userInfo = computed(() => store.getters.currentUser);

// 响应式头像URL处理
const avatarUrl = ref<string>('');

// 监听用户信息变化，动态更新头像URL
watch(
  () => [
    userInfo.value?.avatar,
    userInfo.value?.avatar_url,
    userInfo.value?.profile?.avatar,
    userInfo.value?.updated_at,
    userInfo.value?.avatar_version,
    userInfo.value?.profile?.avatar_version,
  ],
  () => {
    const url = resolveAvatarUrl(userInfo.value as any);
    avatarUrl.value = url || '';
  },
  { immediate: true }
);

// 头像加载错误处理
const onAvatarError = () => {
  avatarUrl.value = '';
};

// 获取待处理任务数量（使用真实数据）
const pendingTasksCount = computed(() => {
  if (!props.dashboardStats) return 0;
  // 后端已经返回当前用户的待处理任务数量
  return props.dashboardStats.myTasks || 0;
});

// 获取问候语
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 9) return '早上好';
  if (hour < 12) return '上午好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  if (hour < 22) return '晚上好';
  return '夜深了';
};

// 获取当前日期
const getCurrentDate = () => {
  return new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });
};

// 格式化角色名称
const formatRole = (role: string): string => {
  const roleMap: Record<string, string> = {
    'super_admin': '超级管理员',
    'admin': '系统管理员',
    'manager': '项目经理',
    'developer': '开发人员',
    'tester': '测试人员',
    'user': '普通用户'
  };
  return roleMap[role] || '普通用户';
};

// 跳转到登录页面
const goToLogin = () => {
  router.push('/login');
};

// 跳转到个人资料页面
const goToProfile = () => {
  router.push('/profile');
};


</script>

<style scoped lang="less">
@import '@/styles/dashboard/welcome-card.less';

// 添加个人资料提示样式
.profile-hint {
  font-size: 11px;
  opacity: 0.8;
  margin-left: 6px;
  font-weight: normal;
  font-style: italic;
}
</style>
