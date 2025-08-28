<template>
  <div class="login-page">
    <!-- 背景动画 -->
    <div class="background-animation">
      <div class="floating-shapes">
        <div class="shape shape-1"></div>
        <div class="shape shape-2"></div>
        <div class="shape shape-3"></div>
        <div class="shape shape-4"></div>
        <div class="shape shape-5"></div>
        <div class="shape shape-6"></div>
      </div>
      <div class="grid-overlay"></div>
    </div>

    <!-- 主要内容区域 -->
    <div class="login-container">
      <!-- 左侧品牌区域 -->
      <div class="brand-section">
        <div class="brand-content">
          <div class="logo-wrapper">
            <img src="@/assets/logo.png" alt="系统Logo" class="brand-logo" />
            <div class="logo-glow"></div>
          </div>
          <h1 class="brand-title">
            <span class="title-main">项目管理系统</span>
            <span class="title-sub">Project Management System</span>
          </h1>
          <p class="brand-description">
            高效协作，智能管理，成就卓越团队
          </p>
          <div class="feature-highlights">
            <div class="feature-item">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <span>任务协作</span>
            </div>
            <div class="feature-item">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <span>高效管理</span>
            </div>
            <div class="feature-item">
              <div class="feature-icon">
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                  <circle cx="9" cy="7" r="4" stroke="currentColor" stroke-width="2" fill="none"/>
                  <path d="M23 21v-2a4 4 0 00-3-3.87" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M16 3.13a4 4 0 010 7.75" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <span>团队协作</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧登录表单区域 -->
      <div class="form-section">
        <div class="form-container">
          <!-- 表单头部 -->
          <div class="form-header">
            <h2 class="form-title">欢迎回来</h2>
            <p class="form-subtitle">请登录您的账户以继续</p>
          </div>

          <!-- 登录表单 -->
          <form @submit.prevent="handleLogin" class="login-form">
            <!-- 用户名输入框 -->
            <div class="input-group">
              <label for="username" class="input-label">用户名</label>
              <div class="input-wrapper">
                <div class="input-icon">
                  <svg viewBox="0 0 24 24" width="20" height="20">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="2" fill="none"/>
                  </svg>
                </div>
                <input
                  id="username"
                  ref="usernameInput"
                  v-model="loginForm.username"
                  type="text"
                  class="form-input"
                  placeholder="请输入用户名"
                  required
                  autocomplete="username"
                  :disabled="loading"
                />
              </div>
            </div>

            <!-- 密码输入框 -->
            <div class="input-group">
              <label for="password" class="input-label">密码</label>
              <div class="input-wrapper">
                <div class="input-icon">
                  <svg viewBox="0 0 24 24" width="20" height="20">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" stroke-width="2" fill="none"/>
                    <circle cx="12" cy="16" r="1" fill="currentColor"/>
                    <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </div>
                <input
                  id="password"
                  v-model="loginForm.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-input"
                  placeholder="请输入密码"
                  required
                  autocomplete="current-password"
                  :disabled="loading"
                />
                <button
                  type="button"
                  class="password-toggle"
                  @click="togglePasswordVisibility"
                  :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                  :disabled="loading"
                >
                  <svg v-if="showPassword" viewBox="0 0 24 24" width="20" height="20">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M1 1l22 22" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <svg v-else viewBox="0 0 24 24" width="20" height="20">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2" fill="none"/>
                  </svg>
                </button>
              </div>
            </div>

            <!-- 记住我和忘记密码 -->
            <div class="form-options">
              <label class="checkbox-wrapper">
                <input type="checkbox" v-model="rememberMe" class="checkbox-input">
                <span class="checkbox-custom"></span>
                <span class="checkbox-label">记住我</span>
              </label>
              <!-- 忘记密码功能已隐藏，后期需要时可重新启用 -->
              <!-- <a href="#" class="forgot-password">忘记密码？</a> -->
            </div>

            <!-- 登录按钮 -->
            <button
              type="submit"
              class="login-button"
              :disabled="loading || !loginForm.username || !loginForm.password"
            >
              <span v-if="loading" class="loading-spinner"></span>
              <span class="button-text">{{ loading ? '登录中...' : '登录' }}</span>
              <div class="button-glow"></div>
            </button>


          </form>

          <!-- 页脚信息 -->
          <div class="form-footer">
            <!-- 仪表盘入口 -->
            <p class="footer-text">
              <router-link to="/dashboard" class="dashboard-link">访问仪表盘 <el-icon><TrendCharts /></el-icon></router-link>
            </p>
            <div class="footer-links">
              <a href="#" class="footer-link">隐私政策</a>
              <span class="separator">•</span>
              <a href="#" class="footer-link">服务条款</a>
              <span class="separator">•</span>
              <a href="#" class="footer-link">帮助中心</a>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 版本信息 -->
    <div class="version-info">
      <span>© 2024 项目管理系统 v1.0.0</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { login, getRememberedAccount } from '@/utils/auth';
import { TrendCharts } from '@element-plus/icons-vue';
import { authErrorHandler } from '@/utils/errorHandler';

const router = useRouter();
const loading = ref(false);
const showPassword = ref(false);
const rememberMe = ref(false);
const usernameInput = ref<HTMLInputElement>();

const loginForm = reactive({
  username: '',
  password: ''
});

// 切换密码显示状态
const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value;
};

// 加载记住的账户信息
const loadRememberedAccount = () => {
  const rememberedAccount = getRememberedAccount();
  if (rememberedAccount && rememberedAccount.remember) {
    loginForm.username = rememberedAccount.username;
    loginForm.password = rememberedAccount.password;
    rememberMe.value = rememberedAccount.remember;
  }
};

// 处理登录
const handleLogin = async () => {
  if (!loginForm.username || !loginForm.password) {
    ElMessage.warning('请输入用户名和密码');
    return;
  }

  loading.value = true;
  
  try {
    const response = await login(loginForm.username, loginForm.password, rememberMe.value);
    
    // login函数成功返回说明登录成功，response包含登录数据
    if (response && response.data.access_token) {
      ElMessage.success('登录成功');
      // 延迟跳转，让用户看到成功消息
      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    } else {
      ElMessage.error('登录失败，请检查用户名和密码');
    }
  } catch (error: any) {
    console.error('登录错误:', error);
    ElMessage.error(authErrorHandler.login.getErrorMessage(error));
  } finally {
    loading.value = false;
  }
};

// 组件挂载后聚焦用户名输入框并加载记住的账户信息
onMounted(() => {
  // 加载记住的账户信息
  loadRememberedAccount();
  
  nextTick(() => {
    usernameInput.value?.focus();
  });
});
</script>

<style scoped lang="scss">
@use '@/styles/auth/login.scss';

.dashboard-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--el-color-primary);
  font-weight: 500;
  text-decoration: none;
  margin-bottom: 12px;
  transition: all 0.3s ease;
  
  &:hover {
    color: var(--el-color-primary-light-3);
    transform: translateY(-2px);
  }
  
  .el-icon {
    font-size: 16px;
  }
}

.footer-text {
  text-align: center;
  margin-bottom: 12px;
}
</style>
