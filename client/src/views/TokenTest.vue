<template>
  <div class="token-test-container">
    <div class="card">
      <h2>Token 刷新测试</h2>
      
      <div class="token-info">
        <h3>当前Token信息</h3>
        <div class="info-item">
          <label>Token:</label>
          <span class="token-display">{{ formatToken(currentToken) }}</span>
        </div>
        <div class="info-item">
          <label>认证状态:</label>
          <span :class="['status', isAuthenticated ? 'authenticated' : 'not-authenticated']">
            {{ isAuthenticated ? '已认证' : '未认证' }}
          </span>
        </div>
        <div class="info-item">
          <label>Token过期时间:</label>
          <span>{{ tokenExpiry || '未知' }}</span>
        </div>
      </div>

      <div class="actions">
        <button @click="refreshToken" :disabled="loading" class="btn btn-primary">
          {{ loading ? '刷新中...' : '手动刷新Token' }}
        </button>
        <button @click="testApiCall" :disabled="loading" class="btn btn-secondary">
          {{ loading ? '测试中...' : '测试API调用' }}
        </button>
        <button @click="clearToken" class="btn btn-danger">
          清除Token
        </button>
      </div>

      <div class="logs" v-if="logs.length > 0">
        <h3>操作日志</h3>
        <div class="log-list">
          <div v-for="(log, index) in logs" :key="index" :class="['log-item', log.type]">
            <span class="timestamp">{{ log.timestamp }}</span>
            <span class="message">{{ log.message }}</span>
          </div>
        </div>
        <button @click="clearLogs" class="btn btn-sm">清除日志</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useStore } from 'vuex';
import { tokenManager } from '../utils/tokenManager';
import { getCurrentUser } from '@/api/auth';
import { showSuccessToast, showErrorToast } from '../utils/toast';

const store = useStore();
const loading = ref(false);
const logs = ref<Array<{type: string, message: string, timestamp: string}>>([]);

const currentToken = computed(() => store.state.token);
const isAuthenticated = computed(() => store.state.isAuthenticated);
const tokenExpiry = computed(() => {
  const token = currentToken.value;
  if (!token) return null;
  
  try {
    // 简单解析JWT token的过期时间
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp) {
      return new Date(payload.exp * 1000).toLocaleString();
    }
  } catch (error) {
    console.error('解析token失败:', error);
  }
  return '无法解析';
});

const formatToken = (token: string | null) => {
  if (!token) return '无';
  if (token.length <= 20) return token;
  return `${token.substring(0, 10)}...${token.substring(token.length - 10)}`;
};

const addLog = (type: string, message: string) => {
  logs.value.unshift({
    type,
    message,
    timestamp: new Date().toLocaleTimeString()
  });
  
  // 限制日志数量
  if (logs.value.length > 20) {
    logs.value = logs.value.slice(0, 20);
  }
};

const refreshToken = async () => {
  loading.value = true;
  try {
    addLog('info', '开始手动刷新Token...');
    const newToken = await tokenManager.refreshToken();
    addLog('success', `Token刷新成功: ${formatToken(newToken)}`);
    showSuccessToast('Token刷新成功');
  } catch (error: any) {
    addLog('error', `Token刷新失败: ${error.message}`);
    showErrorToast('Token刷新失败');
  } finally {
    loading.value = false;
  }
};

const testApiCall = async () => {
  loading.value = true;
  try {
    addLog('info', '开始测试API调用...');
    const response = await getCurrentUser();
    addLog('success', `API调用成功: ${JSON.stringify(response).substring(0, 100)}...`);
    showSuccessToast('API调用成功');
  } catch (error: any) {
    addLog('error', `API调用失败: ${error.message}`);
    showErrorToast('API调用失败');
  } finally {
    loading.value = false;
  }
};

const clearToken = () => {
  tokenManager.clearToken();
  store.commit('SET_TOKEN', null);
  addLog('warning', 'Token已清除');
  showSuccessToast('Token已清除');
};

const clearLogs = () => {
  logs.value = [];
};

onMounted(() => {
  addLog('info', '页面加载完成');
});
</script>

<style scoped lang="less">
@import '@/styles/auth/token-test.less';
</style>