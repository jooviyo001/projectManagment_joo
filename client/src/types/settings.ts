/**
 * 设置相关类型定义
 */

/**
 * 通知设置接口 (来自API)
 */
export interface NotificationSettings {
  system: boolean;
  email: boolean;
  sms: boolean;
  projectUpdates: boolean;
  taskAssignments: boolean;
  taskDeadlines: boolean;
  comments: boolean;
}

/**
 * 语言设置接口 (来自API)
 */
export interface LanguageSettings {
  language: string;
}

/**
 * 系统设置接口
 */
export interface SystemSettings {
  // 主题设置
  theme: 'light' | 'dark' | 'auto';
  // 语言设置
  language: 'zh-CN' | 'en-US';
  // 是否开启通知
  notifications: boolean;
  // 自动更新设置
  autoUpdate: boolean;
}

/**
 * 用户偏好设置接口
 */
export interface UserPreferences {
  // 字体大小
  fontSize: number;
  // 显示密度
  density: 'comfortable' | 'compact' | 'standard';
  // 列表视图设置
  listView: {
    // 每页显示数量
    limit: number;
    // 默认排序
    defaultSort: string;
  };
  // 时区设置
  timezone: string;
  // 日期格式
  dateFormat: string;
  // 时间格式
  timeFormat: '12h' | '24h';
  // 一周开始日
  weekStartDay: 0 | 1; // 0: Sunday, 1: Monday
}

/**
 * 安全设置接口
 */
export interface SecuritySettings {
  // 是否启用双因素认证
  twoFactorAuth: boolean;
  // 会话超时时间(分钟)
  sessionTimeout: number;
  // 密码有效期(天)
  passwordExpiry: number;
}

/**
 * 隐私设置接口
 */
export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'team';
  showEmail: boolean;
  showPhone: boolean;
  allowDataCollection: boolean;
}

/**
 * 完整设置接口
 */
export interface Settings {
  system: SystemSettings;
  preferences: UserPreferences;
  security: SecuritySettings;
  notification: NotificationSettings;
  language: LanguageSettings;
  privacy: PrivacySettings;
}

/**
 * 设置更新请求接口
 */
export interface SettingsUpdateRequest {
  section: keyof Settings;
  data: Partial<Settings[keyof Settings]>;
}

/**
 * 设置导出选项
 */
export interface ExportOptions {
  format: 'json' | 'csv' | 'xml';
  sections: Array<keyof Settings>;
  includePersonalData: boolean;
}
