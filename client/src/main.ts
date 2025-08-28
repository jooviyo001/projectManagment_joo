import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import store from './store';
import { initAuthService } from './utils/authService';
import { setupDirectives } from '@/directives';

import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import zhCn from 'element-plus/dist/locale/zh-cn.mjs';
// 导入用户表单样式
import './styles/users/UserForm.less';
import './styles/tokens.css';
import './styles/typography.css';
import './styles/nav/app-nav.scss';

// 引入响应式适配工具
import { initResponsive } from '@/utils/responsive';

// 初始化响应式适配
initResponsive();

// 主题初始化（light / dark / system）
type ThemeSetting = 'light' | 'dark' | 'system';
const THEME_STORAGE_KEY = 'theme';

const systemMedia = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

const resolveTheme = (setting: ThemeSetting): 'light' | 'dark' => {
  if (setting === 'light' || setting === 'dark') return setting;
  return systemMedia && systemMedia.matches ? 'dark' : 'light';
};

const applyThemeFrom = (setting: ThemeSetting) => {
  const mode = resolveTheme(setting);
  document.documentElement.setAttribute('data-theme', mode);
  (document.documentElement as HTMLElement).style.colorScheme = mode;
  return mode;
};

let handleSystemChange: ((e: MediaQueryListEvent) => void) | null = null;

const watchSystemIfNeeded = (setting: ThemeSetting) => {
  if (!systemMedia) return;
  if (handleSystemChange) {
    systemMedia.removeEventListener('change', handleSystemChange);
    handleSystemChange = null;
  }
  if (setting === 'system') {
    handleSystemChange = () => applyThemeFrom('system');
    systemMedia.addEventListener('change', handleSystemChange);
  }
};

// 首屏读取本地设置并应用（避免闪屏）
const initialSetting = (localStorage.getItem(THEME_STORAGE_KEY) as ThemeSetting) || 'system';
applyThemeFrom(initialSetting);
watchSystemIfNeeded(initialSetting);

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);
app.use(store);
app.use(ElementPlus, {
  locale: zhCn,
});

// 监听 Vuex 主题变更，动态切换 html[data-theme]
store.subscribe((mutation, state) => {
  if (mutation.type === 'SET_THEME') {
    const setting = (state.theme ?? 'system') as 'light' | 'dark' | 'system';
    applyThemeFrom(setting);
    watchSystemIfNeeded(setting);
    localStorage.setItem('theme', setting);
  }
});

// 注册全局指令
setupDirectives(app);

// 挂载应用并获取实例引用
const appInstance = app.mount('#app');

// 初始化认证服务
initAuthService(appInstance, router);