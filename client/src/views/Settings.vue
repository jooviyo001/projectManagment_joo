<template>
  <PermissionGuard :requiredPermissions="['system:settings']">
    <div class="settings-container">
      <el-card class="settings-card">
        <template #header>
          <div class="card-header">
            <div class="header-left">
              <el-button
                type="primary"
                :icon="ArrowLeft"
                @click="goBack"
                class="back-button"
              >
                返回
              </el-button>
              <h2 class="ellipse-title">系统设置</h2>
            </div>
          </div>
        </template>

        <el-tabs v-model="activeTab">
          <!-- 主题设置 -->
          <el-tab-pane label="主题设置" name="theme">
            <div class="theme-settings">
              <h3>主题模式</h3>
              <div class="theme-options">
                <div
                  class="theme-option"
                  :class="{ active: currentTheme === 'light' }"
                  @click="changeTheme('light')"
                >
                  <div class="theme-preview light-theme"></div>
                  <span>浅色模式</span>
                </div>

                <div
                  class="theme-option"
                  :class="{ active: currentTheme === 'dark' }"
                  @click="changeTheme('dark')"
                >
                  <div class="theme-preview dark-theme"></div>
                  <span>深色模式</span>
                </div>

                <div
                  class="theme-option"
                  :class="{ active: currentTheme === 'system' }"
                  @click="changeTheme('system')"
                >
                  <div class="theme-preview system-theme"></div>
                  <span>跟随系统</span>
                </div>
              </div>

              <h3 class="mt-4">主题色</h3>
              <div class="color-picker">
                <el-color-picker v-model="primaryColor" @change="changePrimaryColor" />
                <span class="ml-2">主题颜色</span>
              </div>
            </div>
          </el-tab-pane>

          <!-- 通知设置 -->
          <el-tab-pane label="通知设置" name="notification">
            <div class="notification-settings">
              <h3>通知方式</h3>
              <el-form :model="notificationSettings" label-width="120px">
                <el-form-item label="系统通知">
                  <el-switch v-model="notificationSettings.system" />
                </el-form-item>

                <el-form-item label="邮件通知">
                  <el-switch v-model="notificationSettings.email" />
                </el-form-item>

                <el-form-item label="短信通知">
                  <el-switch v-model="notificationSettings.sms" />
                </el-form-item>

                <h3 class="mt-4">通知类型</h3>

                <el-form-item label="项目更新">
                  <el-switch v-model="notificationSettings.projectUpdates" />
                </el-form-item>

                <el-form-item label="任务分配">
                  <el-switch v-model="notificationSettings.taskAssignments" />
                </el-form-item>

                <el-form-item label="任务截止提醒">
                  <el-switch v-model="notificationSettings.taskDeadlines" />
                </el-form-item>

                <el-form-item label="评论与回复">
                  <el-switch v-model="notificationSettings.comments" />
                </el-form-item>

                <el-form-item>
                  <el-button type="primary" @click="saveNotificationSettings">保存设置</el-button>
                </el-form-item>
              </el-form>
            </div>
          </el-tab-pane>

          <!-- 语言设置 -->
          <el-tab-pane label="语言设置" name="language">
            <div class="language-settings">
              <h3>界面语言</h3>
              <el-form :model="languageSettings" label-width="120px">
                <el-form-item label="选择语言">
                  <el-select v-model="languageSettings.language">
                    <el-option label="简体中文" value="zh-CN" />
                    <el-option label="English" value="en-US" />
                  </el-select>
                </el-form-item>

                <el-form-item>
                  <el-button type="primary" @click="saveLanguageSettings">保存设置</el-button>
                </el-form-item>
              </el-form>
            </div>
          </el-tab-pane>

          <!-- 高级设置 -->
          <el-tab-pane label="高级设置" name="advanced">
            <div class="advanced-settings">
              <h3>数据设置</h3>
              <el-form label-width="120px">
                <el-form-item label="清除缓存">
                  <el-button @click="clearCache">清除缓存</el-button>
                </el-form-item>

                <el-form-item label="导出数据">
                  <el-button @click="exportData">导出个人数据</el-button>
                </el-form-item>
              </el-form>

              <h3>开发者工具</h3>
              <el-form label-width="120px">
                <el-form-item label="用户调试" v-if="isAdmin">
                  <el-button type="info" @click="openUserDebug">
                    <el-icon><Tools /></el-icon>
                    打开调试页面
                  </el-button>
                  <div class="debug-description">
                    查看登录状态、用户信息和调试验证功能（仅限管理员）
                  </div>
                </el-form-item>
                <el-form-item v-else>
                  <div class="no-permission">
                    <el-icon><Tools /></el-icon>
                    <span>调试工具仅限管理员使用</span>
                  </div>
                </el-form-item>
              </el-form>
            </div>
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </div>
  </PermissionGuard>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import PermissionGuard from '@/components/PermissionGuard.vue';
import { ArrowLeft, Tools } from '@element-plus/icons-vue';
import {
  getNotificationSettings,
  updateNotificationSettings,
  getLanguageSettings,
  updateLanguageSettings,
  exportUserData
} from '@/services/settingsService';
import type { Settings } from '@/types/settings';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { localStorageService } from '@/utils/storage';

const store = useStore();
const router = useRouter();
const activeTab = ref('theme');

// 主题设置
const currentTheme = computed(() => store.state.theme);
const primaryColor = ref('#409EFF');

// 权限检查
const isAdmin = computed(() => {
  const userRole = store.getters.userRole;
  return userRole === 'super_admin' || userRole === 'admin' || userRole === 'administrator';
});

// 通知设置
const notificationSettings = ref({
  system: true,
  email: false,
  sms: false,
  projectUpdates: true,
  taskAssignments: true,
  taskDeadlines: true,
  comments: false
});

// 语言设置
const languageSettings = ref({
  language: 'zh-CN'
});

// 修改主题
const changeTheme = (theme: 'light' | 'dark' | 'system') => {
  store.commit('SET_THEME', theme);
  // 根据主题设置 data-theme 属性
  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
  showSuccessToast('主题设置已更新');
};

onMounted(() => {
  // 初始化时根据当前主题设置 data-theme 属性
  const initialTheme = store.state.theme;
  if (initialTheme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  } else {
    document.documentElement.setAttribute('data-theme', initialTheme);
  }
  getSettings();
});

// 返回
const goBack = () => {
  if (window.history.length > 1) {
    router.go(-1);
  } else {
    router.push('/dashboard');
  }
};

// 修改主题色
const changePrimaryColor = (color: string) => {
  document.documentElement.style.setProperty('--el-color-primary', color);
  localStorageService.set('primaryColor', color);
  showSuccessToast('主题色已更新');
};

// 保存通知设置
const saveNotificationSettings = async () => {
  try {
    await updateNotificationSettings(notificationSettings.value);
    showSuccessToast('通知设置已保存');
  } catch (error) {
    showErrorToast('保存通知设置失败');
  }
};

// 保存语言设置
const saveLanguageSettings = async () => {
  try {
    await updateLanguageSettings(languageSettings.value);
    localStorageService.set('language', languageSettings.value.language);
    showSuccessToast('语言设置已保存');
  } catch (error) {
    showErrorToast('保存语言设置失败');
  }
};

// 清除缓存
const clearCache = () => {
  // 清除本地存储中的非关键数据
  const token = localStorageService.get('token');
  const user = localStorageService.get('user');
  const theme = localStorageService.get('theme');
  const language = localStorageService.get('language');

  localStorage.clear();

  // 还原关键数据
  if (token) localStorageService.set('token', token);
  if (user) localStorageService.set('user', user);
  if (theme) localStorageService.set('theme', theme);
  if (language) localStorageService.set('language', language);

  showSuccessToast('缓存已清除');
};

// 导出数据
const exportData = async () => {
  try {
    const response = await exportUserData({
      format: 'json',
      sections: ['notification', 'language'] as (keyof Settings)[],
      includePersonalData: true
    });
    const url = window.URL.createObjectURL(new Blob([response]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'user-data.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSuccessToast('数据导出成功');
  } catch (error) {
    showErrorToast('数据导出失败');
  }
};

// 打开用户调试页面
const openUserDebug = () => {
  const debugUrl = router.resolve('/user-debug').href;
  window.open(debugUrl, '_blank');
  showSuccessToast('调试页面已在新标签页打开');
};

// 读取并应用设置
const getSettings = async () => {
  try {
    // 主题色
    const savedColor = localStorageService.get<string>('primaryColor');
    if (savedColor) {
      primaryColor.value = savedColor;
      document.documentElement.style.setProperty('--el-color-primary', savedColor);
    }

    // 通知设置
    try {
      const notificationData = await getNotificationSettings();
      if (notificationData) {
        notificationSettings.value = { ...notificationSettings.value, ...notificationData };
      }
    } catch (error) {
      console.log('获取通知设置失败，使用默认值');
    }

    // 语言设置
    const savedLanguage = localStorageService.get<string>('language');
    if (savedLanguage) {
      languageSettings.value.language = savedLanguage;
    }
  } catch (error) {
    console.error('获取设置失败', error);
  }
};
</script>

<style scoped lang="scss">
.settings-container {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 100vh;
  padding: 20px;
  background-color: var(--el-bg-color-page);
}

.settings-card {
  width: 90%; /* 调整为更宽的百分比 */
  max-width: 1200px; /* 设置最大宽度 */
  border-radius: 12px;
  box-shadow: var(--el-box-shadow-light);
  background-color: var(--el-bg-color);
  transition: all 0.3s ease;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 20px;

  .back-button {
    font-size: 16px;
    padding: 8px 15px;
    border-radius: 8px;
  }

  h2 {
    margin: 0;
  }
}

.theme-settings,
.notification-settings,
.language-settings,
.advanced-settings {
  padding: 20px;
}

h3 {
  margin-bottom: 20px;
}

.theme-options {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
}

.theme-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: 15px;
  border: 2px solid var(--el-border-color);
  border-radius: 10px;
  transition: all 0.3s ease;

  &.active {
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 2px var(--el-color-primary-light-3);
  }

  &:hover {
    transform: translateY(-3px);
    box-shadow: var(--el-box-shadow-lighter);
  }

  .theme-preview {
    width: 120px;
    height: 80px;
    border-radius: 8px;
    margin-bottom: 10px;
    border: 1px solid var(--el-border-color-lighter);
    overflow: hidden;
    position: relative;

    &.light-theme {
      background: linear-gradient(135deg, #e0f2f7 0%, #ffffff 100%);
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 30%;
        height: 100%;
        background-color: #f0f2f5;
      }
    }

    &.dark-theme {
      background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 30%;
        height: 100%;
        background-color: #212b36;
      }
    }

    &.system-theme {
      background: linear-gradient(135deg, #e0f2f7 0%, #ffffff 100%);
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 30%;
        height: 100%;
        background-color: #f0f2f5;
      }
      &::after {
        content: '';
        position: absolute;
        top: 0;
        right: 0;
        width: 70%;
        height: 100%;
        background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
        clip-path: polygon(20% 0%, 100% 0%, 100% 100%, 0% 100%);
      }
    }
  }

  /* 字体样式说明：继承自主题 */
}

.color-picker {
  display: flex;
  align-items: center;
  margin-bottom: 30px;

  span {
    color: var(--settings-text-label);
    font-size: 14px;
  }
}

.el-form-item {
  margin-bottom: 20px;

  :deep(.el-form-item__label) {
    color: var(--settings-text-label);
    font-size: 14px;
    font-weight: 500;
  }
}

.el-switch {
  --el-switch-on-color: var(--el-color-primary);
}

.el-select {
  width: 100%;
}

.mt-4 {
  margin-top: 20px;
}

.debug-description {
  margin-top: 5px;
  line-height: 1.4;
  /* 字体样式说明：继承自主题 */
}

.no-permission {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--el-fill-color-light);
  border-radius: 4px;
  border: 1px dashed var(--el-border-color);
  /* 字体样式说明：继承自主题 */
}

/* 标签样式 */
:deep(.el-tabs__item) {
  color: var(--settings-text-label);
  font-size: 14px;
  font-weight: 500;
}

:deep(.el-tabs__item.is-active) {
  color: var(--el-color-primary);
}

/* 按钮文字样式 */
.el-button {
  :deep(.el-button__text) {
    color: var(--settings-text-label);
  }
}

.el-button--primary {
  :deep(.el-button__text) {
    color: #ffffff;
  }
}
</style>