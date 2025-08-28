<template>
  <div v-if="!hasPermission" class="permission-denied">
    <div class="permission-content">
      <div class="permission-icon">
        <svg viewBox="0 0 24 24" width="64" height="64">
          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="2" fill="none"/>
        </svg>
      </div>
      <h2>{{ !store.getters.isAuthenticated ? '需要登录' : '权限不足' }}</h2>
      <p>{{ intelligentMessage }}</p>
      <div class="permission-actions">
        <button @click="goBack" class="btn-secondary">返回</button>
        <button v-if="!store.getters.isAuthenticated" @click="showLogin" class="btn-primary">立即登录</button>
        <button v-else @click="goHome" class="btn-primary">回到首页</button>
      </div>
    </div>
  </div>
  <slot v-else></slot>
</template>

<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';

const props = defineProps({
  permission: {
    type: String,
    default: ''
  },
  role: {
    type: [String, Array],
    default: ''
  },
  message: {
    type: String,
    default: '您没有权限访问此功能，请联系管理员'
  },
  requiresLogin: {
    type: Boolean,
    default: false
  },
  feature: {
    type: String,
    default: ''
  },
  requiredPermissions: {
    type: Array,
    default: () => []
  }
});

const store = useStore();
const router = useRouter();

// 智能提示信息
const intelligentMessage = computed(() => {
  if (props.message !== '您没有权限访问此功能，请联系管理员') {
    return props.message;
  }

  // 根据不同情况生成智能提示
  if (!store.getters.isAuthenticated) {
    if (props.feature === 'my-recent-tasks' || props.feature === 'recent-tasks') {
      return '请先登录查看您的最近任务';
    }
    if (props.feature === 'my-projects' || props.feature === 'user-projects') {
      return '请先登录查看您的项目';
    }
    if (props.feature === 'user-dashboard' || props.feature === 'personal-dashboard') {
      return '请先登录访问个人仪表盘';
    }
    if (props.requiresLogin) {
      return '请先登录后再使用此功能';
    }
    return '请先登录后再访问此功能';
  }

  if (props.permission === 'personnel') {
    return '只有管理员和项目经理可以访问人员管理功能';
  }

  return '您没有权限访问此功能，请联系管理员';
});

const hasPermission = computed(() => {
  // 检查是否需要登录
  if (props.requiresLogin && !store.getters.isAuthenticated) {
    return false;
  }

  // 检查requiredPermissions数组
  if (props.requiredPermissions && props.requiredPermissions.length > 0) {
    // 需要登录才能检查权限
    if (!store.getters.isAuthenticated) {
      return false;
    }

    // 检查是否拥有所有必需的权限
    return props.requiredPermissions.every(permission => {
      return store.getters.hasPermission(permission);
    });
  }

  // 特定功能的权限检查
  if (props.feature) {
    switch (props.feature) {
      case 'my-recent-tasks':
      case 'recent-tasks':
      case 'user-tasks':
        // 我的最近任务列表需要登录
        return store.getters.isAuthenticated;

      case 'my-projects':
      case 'user-projects':
        // 我的项目列表需要登录
        return store.getters.isAuthenticated;

      case 'user-dashboard':
      case 'personal-dashboard':
        // 个人仪表盘需要登录
        return store.getters.isAuthenticated;

      default:
        break;
    }
  }

  // 如果没有指定权限要求，默认允许访问
  if (!props.permission && !props.role && !props.requiresLogin && !props.feature && (!props.requiredPermissions || props.requiredPermissions.length === 0)) {
    return true;
  }

  // 人员管理权限检查：必须是管理员或项目经理
  if (props.permission === 'personnel') {
    // 检查是否已登录
    if (!store.getters.isAuthenticated) {
      return false;
    }

    // 检查是否为管理员
    return store.getters.canAccessPersonnel;
  }

  // 其他权限检查
  if (props.permission && props.permission !== 'dashboard') {
    // 非仪表盘功能需要登录
    if (!store.getters.isAuthenticated) {
      return false;
    }

    return store.getters.hasPermission(props.permission);
  }

  // 角色权限检查
  if (props.role) {
    if (!store.getters.isAuthenticated) {
      return false;
    }

    const userRole = store.getters.userRole.toLowerCase();
    const requiredRoles = Array.isArray(props.role)
      ? props.role.map(r => r.toLowerCase())
      : [props.role.toLowerCase()];

    return requiredRoles.includes(userRole);
  }

  return true;
});

const goBack = () => {
  router.go(-1);
};

const goHome = () => {
  router.push('/dashboard');
};

const showLogin = () => {
  router.push('/login');
};
</script>

<style scoped lang="less">
@import '@/styles/users/permissionGuard.less';
</style>
