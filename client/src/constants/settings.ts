/**
 * 设置相关常量定义
 */

import type { 
  NotificationSettings, 
  LanguageSettings, 
  SystemSettings, 
  UserPreferences, 
  SecuritySettings,
  PrivacySettings,
  Settings 
} from '@/types/settings';

/**
 * 默认通知设置
 */
export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  system: true,
  email: true,
  sms: false,
  projectUpdates: true,
  taskAssignments: true,
  taskDeadlines: true,
  comments: true,
};

/**
 * 默认语言设置
 */
export const DEFAULT_LANGUAGE_SETTINGS: LanguageSettings = {
  language: 'zh-CN',
};

/**
 * 默认系统设置
 */
export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  theme: 'auto',
  language: 'zh-CN',
  notifications: true,
  autoUpdate: true,
};

/**
 * 默认用户偏好设置
 */
export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  fontSize: 14,
  density: 'standard',
  listView: {
    limit: 20,
    defaultSort: 'created_at',
  },
  timezone: 'Asia/Shanghai',
  dateFormat: 'YYYY-MM-DD',
  timeFormat: '24h',
  weekStartDay: 1, // Monday
};

/**
 * 默认安全设置
 */
export const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  twoFactorAuth: false,
  sessionTimeout: 30, // 30 minutes
  passwordExpiry: 90, // 90 days
};

/**
 * 默认隐私设置
 */
export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  profileVisibility: 'team',
  showEmail: false,
  showPhone: false,
  allowDataCollection: true,
};

/**
 * 默认完整设置
 */
export const DEFAULT_SETTINGS: Settings = {
  system: DEFAULT_SYSTEM_SETTINGS,
  preferences: DEFAULT_USER_PREFERENCES,
  security: DEFAULT_SECURITY_SETTINGS,
  notification: DEFAULT_NOTIFICATION_SETTINGS,
  language: DEFAULT_LANGUAGE_SETTINGS,
  privacy: DEFAULT_PRIVACY_SETTINGS,
};

/**
 * 支持的语言选项
 */
export const LANGUAGE_OPTIONS = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' },
  { value: 'ja-JP', label: '日本語' },
  { value: 'ko-KR', label: '한국어' },
] as const;

/**
 * 支持的主题选项
 */
export const THEME_OPTIONS = [
  { value: 'light', label: '浅色主题' },
  { value: 'dark', label: '深色主题' },
  { value: 'auto', label: '跟随系统' },
] as const;

/**
 * 支持的时区选项
 */
export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Shanghai', label: '北京时间 (UTC+8)' },
  { value: 'America/New_York', label: '纽约时间 (UTC-5)' },
  { value: 'Europe/London', label: '伦敦时间 (UTC+0)' },
  { value: 'Asia/Tokyo', label: '东京时间 (UTC+9)' },
  { value: 'Australia/Sydney', label: '悉尼时间 (UTC+10)' },
] as const;

/**
 * 支持的日期格式选项
 */
export const DATE_FORMAT_OPTIONS = [
  { value: 'YYYY-MM-DD', label: '2024-01-01' },
  { value: 'MM/DD/YYYY', label: '01/01/2024' },
  { value: 'DD/MM/YYYY', label: '01/01/2024' },
  { value: 'YYYY年MM月DD日', label: '2024年01月01日' },
] as const;

/**
 * 支持的字体大小选项
 */
export const FONT_SIZE_OPTIONS = [
  { value: 12, label: '小' },
  { value: 14, label: '中' },
  { value: 16, label: '大' },
  { value: 18, label: '特大' },
] as const;

/**
 * 支持的显示密度选项
 */
export const DENSITY_OPTIONS = [
  { value: 'compact', label: '紧凑' },
  { value: 'standard', label: '标准' },
  { value: 'comfortable', label: '舒适' },
] as const;

/**
 * 支持的导出格式选项
 */
export const EXPORT_FORMAT_OPTIONS = [
  { value: 'json', label: 'JSON 格式' },
  { value: 'csv', label: 'CSV 格式' },
  { value: 'xml', label: 'XML 格式' },
] as const;

/**
 * 设置分组配置
 */
export const SETTINGS_SECTIONS = [
  {
    key: 'system',
    label: '系统设置',
    icon: 'settings',
    description: '主题、语言等系统级设置',
  },
  {
    key: 'preferences',
    label: '用户偏好',
    icon: 'user',
    description: '个人使用习惯和界面偏好',
  },
  {
    key: 'notification',
    label: '通知设置',
    icon: 'bell',
    description: '消息通知和提醒设置',
  },
  {
    key: 'security',
    label: '安全设置',
    icon: 'shield',
    description: '账户安全和隐私保护',
  },
  {
    key: 'privacy',
    label: '隐私设置',
    icon: 'eye-off',
    description: '个人信息可见性设置',
  },
] as const;