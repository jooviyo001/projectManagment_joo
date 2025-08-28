<template>
  <router-view />
  <CustomToast ref="customToast" />

</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import CustomToast from '@/components/CustomToast.vue';

import { initCustomToast } from '@/utils/toastBridge';
import { useStore } from 'vuex';

// 引入响应式样式
import '@/styles/responsive.css';
import '@/styles/mobile-components.css';

const customToast = ref(null);
const store = useStore();
const router = useRouter();
const route = useRoute();



// 计算当前是否已认证
const isAuthenticated = computed(() => store.getters.isAuthenticated);

// 监听认证状态变化
watch(isAuthenticated, (newValue) => {
  console.log('App.vue: 认证状态变化:', newValue);
});

// 监听路由变化，在关键页面刷新用户信息
watch(route, async (newRoute) => {
  // 在访问用户相关页面时刷新用户信息
  const userRelatedPages = ['/dashboard', '/profile', '/settings'];
  if (userRelatedPages.includes(newRoute.path) && isAuthenticated.value) {
    try {
      console.log('App.vue: 访问用户相关页面，刷新用户信息');
      await store.dispatch('refreshUserInfo');
    } catch (error) {
      console.error('App.vue: 路由变化时刷新用户信息失败:', error);
    }
  }
});

// 处理登录成功后的重定向
const handleLoginSuccess = () => {
  // 如果有重定向路径，则导航到该路径
  const redirectPath = route.query.redirect;
  if (redirectPath) {
    router.push(redirectPath.toString());
  } else {
    router.push('/dashboard');
  }
};

onMounted(async () => {
  // 初始化 CustomToast 实例
  if (customToast.value) {
    initCustomToast(customToast.value);
  }
  
  // 应用亮色主题
  
  // 添加亮色主题类到body
  
  // 验证并刷新用户信息
  await initializeUserState();
});

// 初始化用户状态
const initializeUserState = async () => {
  try {
    // 如果有token，验证其有效性并获取最新用户信息
    if (store.getters.isAuthenticated) {
      console.log('App.vue: 检测到已登录状态，验证token并刷新用户信息');
      
      // 获取最新的用户信息
      await store.dispatch('fetchUserProfile');
      console.log('App.vue: 用户信息刷新成功');
    }
  } catch (error: any) {
    console.error('App.vue: 初始化用户状态失败:', error);
    
    // 如果token无效，清除认证状态
    if (error.response?.status === 401) {
      console.log('App.vue: Token无效，清除认证状态');
      store.commit('LOGOUT');
      
      // 如果当前不在登录页，跳转到登录页
      if (route.path !== '/login') {
        router.push('/login');
      }
    }
  }
};

// 暴露方法给全局使用
defineExpose({

});
</script>

<style>
/* 全局样式 */
body {
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* 响应式根容器 */
#app {
  width: 100%;
  min-height: 100vh;
  overflow-x: hidden;
}

/* 滚动条样式 - 亮色主题 */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #f0f0f0;
}

::-webkit-scrollbar-thumb {
  background: #409EFF;
  border-radius: 4px;
}

/* 移动端优化 */
@media (max-width: 768px) {
  body {
    font-size: 14px;
  }
  
  ::-webkit-scrollbar {
    width: 4px;
  }
}

/* 触摸设备优化 */
@media (hover: none) and (pointer: coarse) {
  /* 增加触摸目标大小 */
  button, 
  .el-button,
  .el-input,
  .el-select {
    min-height: 44px;
  }
}

/* 高分辨率屏幕优化 */
@media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
  /* 高清屏幕下的优化 */
  body {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}
</style>
