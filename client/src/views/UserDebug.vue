<template>
  <div class="user-debug">
    <!-- 权限检查 -->
    <div v-if="!hasAdminAccess" class="access-denied">
      <div class="access-denied-content">
        <h2>🚫 访问被拒绝</h2>
        <p>此调试页面仅限管理员访问</p>
        <p>当前用户角色：{{ userRole || '未知' }}</p>
        <button @click="goBack" class="back-btn">返回</button>
      </div>
    </div>

    <!-- 调试内容 - 仅管理员可见 -->
    <div v-else>
      <div class="admin-header">
        <h2>🛠 用户登录状态调试</h2>
        <div class="admin-badge">管理员专用</div>
      </div>
    
      <div class="debug-section">
        <h3>Vuex Store 状态</h3>
        <div class="debug-item">
          <strong>isAuthenticated:</strong> {{ isAuthenticated }}
        </div>
        <div class="debug-item">
          <strong>userRole:</strong> {{ userRole }}
        </div>
        <div class="debug-item">
          <strong>currentUser:</strong>
          <pre>{{ JSON.stringify(currentUser, null, 2) }}</pre>
        </div>
      </div>

      <div class="debug-section">
        <h3>LocalStorage 数据</h3>
        <div class="debug-item">
          <strong>token:</strong> {{ tokenInfo }}
        </div>
        <div class="debug-item">
          <strong>user:</strong>
          <pre>{{ userInfo }}</pre>
        </div>
        <div class="debug-item">
          <strong>permissions:</strong>
          <pre>{{ permissionsInfo }}</pre>
        </div>
      </div>

      <div class="debug-section">
        <h3>API 测试</h3>
        <button @click="testCurrentUser" :disabled="loading">
          {{ loading ? '测试中...' : '测试 /auth/me 接口' }}
        </button>
        <div v-if="apiResult" class="debug-item">
          <strong>API 响应:</strong>
          <pre>{{ JSON.stringify(apiResult, null, 2) }}</pre>
        </div>
        <div v-if="apiError" class="debug-item error">
          <strong>API 错误:</strong>
          <pre>{{ apiError }}</pre>
        </div>
      </div>

      <div class="debug-section">
        <h3>操作</h3>
        <button @click="refreshUserInfo" class="action-btn">刷新用户信息</button>
        <button @click="testLogout" class="action-btn">测试安全退出</button>
        <button @click="testForceLogout" class="action-btn">测试强制退出</button>
        <button @click="forceRelogin" class="action-btn">强制重新登录</button>
        <button @click="clearStorage" class="action-btn danger">清除本地存储</button>
      </div>
    </div> <!-- 关闭管理员内容 div -->
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import { getCurrentUser, logout } from '@/utils/auth';
import { authApi } from '@/api/auth';
import type { User } from '@/api/auth';

const store = useStore();
const router = useRouter();
const loading = ref(false);
const tokenInfo = ref('');
const userInfo = ref('');
const permissionsInfo = ref('');
const apiResult = ref<any>(null);
const apiError = ref('');

// Computed properties for store getters
const isAuthenticated = computed(() => store.getters.isAuthenticated);
const userRole = computed(() => store.getters.userRole);
const currentUser = computed(() => store.getters.currentUser);

// 权限检查 - 只有管理员可以访问
const hasAdminAccess = computed(() => {
  const role = userRole.value;
  return role === 'super_admin' || role === 'admin' || role === 'administrator';
});

const loadLocalStorageData = () => {
  try {
    tokenInfo.value = localStorage.getItem('token') || '无';
    userInfo.value = localStorage.getItem('user') || '无';
    permissionsInfo.value = localStorage.getItem('permissions') || '无';
  } catch (error) {
    console.error('读取 localStorage 失败:', error);
  }
};

const testCurrentUser = async () => {
  loading.value = true;
  apiResult.value = null;
  apiError.value = '';
  
  try {
    const response = await authApi.getCurrentUser();
    apiResult.value = response;
    console.log('API 测试结果:', response);
  } catch (error: any) {
    apiError.value = error.message || String(error);
    console.error('API 测试失败:', error);
  } finally {
    loading.value = false;
  }
};

const refreshUserInfo = async () => {
  try {
    await getCurrentUser();
    loadLocalStorageData();
    console.log('用户信息已刷新');
  } catch (error) {
    console.error('刷新用户信息失败:', error);
  }
};

const testLogout = async () => {
  if (confirm('确定要测试安全退出吗？这将调用后端接口并清除登录状态。')) {
    try {
      console.log('🧪 开始测试安全退出流程');
      await logout(false); // 正常退出，调用后端接口
    } catch (error) {
      console.error('测试安全退出失败:', error);
    }
  }
};

const testForceLogout = async () => {
  if (confirm('确定要测试强制退出吗？这将不调用后端接口，直接清除登录状态。')) {
    try {
      console.log('🧪 开始测试强制退出流程');
      await logout(true); // 强制退出，不调用后端接口
    } catch (error) {
      console.error('测试强制退出失败:', error);
    }
  }
};

const forceRelogin = () => {
  if (confirm('确定要强制重新登录吗？这将清除当前登录状态。')) {
    // 清除所有凭证信息
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('permissions');
    store.commit('LOGOUT');
    
    // 跳转到登录页
    window.location.href = '/login';
  }
};

const clearStorage = () => {
  if (confirm('确定要清除所有本地存储数据吗？这将导致退出登录。')) {
    localStorage.clear();
    store.commit('LOGOUT');
    loadLocalStorageData();
    console.log('本地存储已清除');
  }
};

// 返回功能
const goBack = () => {
  // 如果有历史记录，则返回上一页
  if (window.history.length > 1) {
    router.go(-1);
  } else {
    // 否则返回到仪表盘
    router.push('/dashboard');
  }
};

onMounted(() => {
  loadLocalStorageData();
});
</script>

<style scoped>
.user-debug {
  padding: 20px;
  max-width: 1000px;
  margin: 0 auto;
}

.debug-section {
  margin-bottom: 30px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: white;
}

.debug-section h3 {
  margin-top: 0;
  color: #303133;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 10px;
}

.debug-item {
  margin: 15px 0;
  padding: 10px;
  background: #000000;
  border-radius: 4px;
}

.debug-item.error {
  background: #fef0f0;
  color: #f56c6c;
}

.debug-item strong {
  display: block;
  margin-bottom: 5px;
  color: #606266;
}

pre {
  background: #000000;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
  margin: 5px 0 0 0;
  white-space: pre-wrap;
}

button {
  padding: 8px 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #409eff;
  color: white;
  cursor: pointer;
  margin-right: 10px;
}

button:disabled {
  background: #c0c4cc;
  cursor: not-allowed;
}

.action-btn {
  background: #67c23a;
}

.action-btn.danger {
  background: #f56c6c;
}

button:hover:not(:disabled) {
  opacity: 0.8;
}

/* 权限控制样式 */
.access-denied {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
  padding: 20px;
}

.access-denied-content {
  text-align: center;
  padding: 40px;
  border: 2px solid #f56c6c;
  border-radius: 12px;
  background: #fef0f0;
  max-width: 500px;
}

.access-denied-content h2 {
  color: #f56c6c;
  margin-bottom: 20px;
  font-size: 24px;
}

.access-denied-content p {
  color: #606266;
  margin: 10px 0;
  font-size: 16px;
}

.back-btn {
  background: #409eff;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 16px;
  margin-top: 20px;
  transition: background-color 0.3s;
}

.back-btn:hover {
  background: #337ecc;
}

/* 管理员头部样式 */
.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  color: white;
}

.admin-header h2 {
  margin: 0;
  color: white;
}

.admin-badge {
  background: rgba(255, 255, 255, 0.2);
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: bold;
  border: 1px solid rgba(255, 255, 255, 0.3);
}
</style>