<template>
  <header class="app-header">
    <button class="menu-btn" @click="$emit('toggle')" title="切换侧栏">
      <el-icon><Menu /></el-icon>
    </button>

    <span v-if="pageTitle" class="page-title">{{ pageTitle }}</span>

    <div class="spacer" />

    <div class="search">
      <el-input
        v-model="q"
        :prefix-icon="Search"
        placeholder="搜索..."
        clearable
        @keyup.enter="onSearch"
      />
    </div>

    <div class="actions">
      <!-- 天气插槽（外部可注入现有天气组件），颜色继承 currentColor -->
      <slot name="weather" />

      <!-- 当前时间显示（24h），随主题自适应 -->
      <span class="time-now" aria-label="当前时间">{{ currentTime }}</span>

      <!-- 主题切换：light ↔ dark，接入 Vuex；满足键盘与ARIA -->
      <button
        class="circle-btn theme-toggle"
        :aria-pressed="isDark"
        :title="isDark ? '切换为白天模式' : '切换为夜间模式'"
        @click="toggleTheme"
        @keydown.enter.prevent="toggleTheme"
        @keydown.space.prevent="toggleTheme"
      >
        <el-icon v-if="isDark"><Moon /></el-icon>
        <el-icon v-else><Sunny /></el-icon>
      </button>

      <el-badge :value="notificationCount" :hidden="notificationCount === 0">
        <button class="circle-btn" title="通知">
          <el-icon><Bell /></el-icon>
        </button>
      </el-badge>

      <!-- 游客状态显示 -->
      <div v-if="isGuest" class="user-chip guest-chip">
        <el-avatar :size="28" :src="avatarUrl" @error="onAvatarError">
          游
        </el-avatar>
        <span>游客</span>
        <el-tag size="small" type="info" effect="plain">访客模式</el-tag>
      </div>
      
      <!-- 登录用户下拉菜单 -->
      <el-dropdown v-else trigger="click" @command="onUserCommand">
        <div class="user-chip" role="button" tabindex="0">
          <el-avatar :size="28" :src="avatarUrl" @error="onAvatarError">
            {{ usernameInitial }}
          </el-avatar>
          <span>{{ username }}</span>
          <el-icon style="transform:rotate(90deg)"><ArrowRight /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">
              <el-icon><User /></el-icon> 个人资料
            </el-dropdown-item>
            <el-dropdown-item command="settings">
              <el-icon><Setting /></el-icon> 设置
            </el-dropdown-item>
            <el-dropdown-item divided command="logout">
              <el-icon><ArrowRight /></el-icon> 退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useStore } from 'vuex';
import { Bell, Search, User, Setting, ArrowRight, Menu, Sunny, Moon } from '@element-plus/icons-vue';
import { resolveAvatarUrl } from '@/utils/avatar';
import { getCurrentTime } from '@/utils/dateTime';

const { pageTitle } = defineProps<{ pageTitle?: string }>();

const q = ref('');
const router = useRouter();
const store = useStore();

/* 用户信息与头像 */
const currentUser = computed(() => store.state.user);
const isGuest = computed(() => currentUser.value?.is_guest === true || currentUser.value?.username === 'guest');
const username = computed(() => currentUser.value?.name || currentUser.value?.username || '用户');
const usernameInitial = computed(() => (username.value?.charAt(0) || '用'));
const avatarUrl = ref<string>(resolveAvatarUrl(currentUser.value as any) || '');

watch(
  () => [
    currentUser.value?.avatar,
    currentUser.value?.avatar_url,
    currentUser.value?.profile?.avatar,
    currentUser.value?.updated_at,
    currentUser.value?.avatar_version,
    currentUser.value?.profile?.avatar_version,
  ],
  () => {
    const url = resolveAvatarUrl(currentUser.value as any);
    avatarUrl.value = url || '';
  },
  { immediate: true }
);

const onAvatarError = () => {
  avatarUrl.value = '';
};

const notificationCount = computed(() => store.state.notifications?.length || 0);

const onSearch = () => {
  if (!q.value.trim()) return;
  // 可在此跳转至搜索页，或触发全局搜索
  // router.push({ path: '/search', query: { q: q.value.trim() } });
};

const onUserCommand = (cmd: string) => {
  switch (cmd) {
    case 'profile':
      router.push('/profile');
      break;
    case 'settings':
      router.push('/settings');
      break;
    case 'logout':
      store.dispatch('logout');
      router.push('/login');
      break;
  }
};

/* 主题切换（light/dark），与 Vuex: state.theme = 'light' | 'dark' | 'system' 协作 */
type ThemeSetting = 'light' | 'dark' | 'system';
const themeSetting = computed<ThemeSetting>(() => (store.state.theme as ThemeSetting) || 'system');

const systemMedia = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const systemDark = ref<boolean>(!!systemMedia?.matches);

const isDark = computed<boolean>(() => {
  const setting = themeSetting.value;
  if (setting === 'light' || setting === 'dark') return setting === 'dark';
  return systemDark.value; // system 模式下根据系统偏好
});

const toggleTheme = () => {
  // 显著日/夜切换：在 system 也直接切换为相反模式，用户可在设置页再改回 system
  const next = isDark.value ? 'light' : 'dark';
  store.commit('SET_THEME', next);
};

/* 跟随系统变化（当 theme=system 时） */
let handleSystemChange: ((e: MediaQueryListEvent) => void) | null = null;
onMounted(() => {
  if (systemMedia) {
    handleSystemChange = (e) => {
      systemDark.value = e.matches;
    };
    systemMedia.addEventListener('change', handleSystemChange);
  }
});
onBeforeUnmount(() => {
  if (systemMedia && handleSystemChange) {
    systemMedia.removeEventListener('change', handleSystemChange);
  }
});

/* 顶栏时间显示（秒级刷新） */
const currentTime = ref<string>(getCurrentTime());
let tickId: number | null = null;
onMounted(() => {
  tickId = window.setInterval(() => {
    currentTime.value = getCurrentTime();
  }, 1000);
});
onBeforeUnmount(() => {
  if (tickId) {
    clearInterval(tickId);
    tickId = null;
  }
});
</script>

<style scoped>
.guest-chip {
  background-color: #f5f7fa;
  border: 1px dashed #dcdfe6;
  padding-right: 8px;
}

.guest-chip .el-tag {
  margin-left: 8px;
  font-size: 11px;
}

/* 深色模式下的游客样式 */
:root.dark .guest-chip {
  background-color: #2b2b2b;
  border-color: #4c4c4c;
}
</style>
