/**
 * 主题工具函数
 * 提供主题切换和管理相关的工具函数
 */
import { ref, computed, watch } from 'vue';
import { localStorageService } from './storage';

// 主题类型
export type ThemeType = 'light' | 'dark' | 'system';

// 主题存储键名
const THEME_KEY = 'app_theme';

// 默认主题
const DEFAULT_THEME: ThemeType = 'system';

// 当前主题
const currentTheme = ref<ThemeType>(getStoredTheme());

// 系统主题偏好
const systemPrefersDark = ref(window.matchMedia('(prefers-color-scheme: dark)').matches);

// 监听系统主题变化
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  systemPrefersDark.value = e.matches;
  if (currentTheme.value === 'system') {
    applyTheme(systemPrefersDark.value ? 'dark' : 'light');
  }
});

// 实际应用的主题
const effectiveTheme = computed(() => {
  if (currentTheme.value === 'system') {
    return systemPrefersDark.value ? 'dark' : 'light';
  }
  return currentTheme.value;
});

// 监听主题变化并应用
watch(effectiveTheme, (newTheme) => {
  applyTheme(newTheme);
}, { immediate: true });

/**
 * 获取存储的主题
 * @returns 主题类型
 */
function getStoredTheme(): ThemeType {
  return (localStorageService.get<ThemeType>(THEME_KEY) || DEFAULT_THEME);
}

/**
 * 设置主题
 * @param theme 主题类型
 */
export function setTheme(theme: ThemeType): void {
  currentTheme.value = theme;
  localStorageService.set(THEME_KEY, theme);
}

/**
 * 获取当前主题
 * @returns 当前主题
 */
export function getTheme(): ThemeType {
  return currentTheme.value;
}

/**
 * 获取实际应用的主题
 * @returns 实际应用的主题
 */
export function getEffectiveTheme(): 'light' | 'dark' {
  return effectiveTheme.value;
}

/**
 * 切换主题
 */
export function toggleTheme(): void {
  const themes: ThemeType[] = ['light', 'dark', 'system'];
  const currentIndex = themes.indexOf(currentTheme.value);
  const nextIndex = (currentIndex + 1) % themes.length;
  setTheme(themes[nextIndex]);
}

/**
 * 应用主题到DOM
 * @param theme 主题类型
 */
function applyTheme(theme: 'light' | 'dark'): void {
  // 移除现有主题类
  document.body.classList.remove('light-theme', 'dark-theme');
  
  // 添加新主题类
  document.body.classList.add(`${theme}-theme`);
  
  // 更新meta主题色
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme === 'dark' ? '#1a1a1a' : '#ffffff');
  }
}