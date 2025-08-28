/**
 * API模块统一导出
 * 基于OpenAPI规范优化的接口调用
 */

// 认证相关API
export * from './auth';
export { default as authApi } from './auth';

// 用户管理API - 重新导出除User外的所有类型
export type { 
  CreateUserRequest, 
  UpdateUserRequest, 
  UserFilter,
  UserListParams,
  UserPaginationQuery,
  UserStatistics
} from './users';
export { default as usersApi } from './users';

// 项目管理API
export * from './projects';
export { default as projectsApi } from './projects';

// 任务管理API
export * from './tasks';
export { default as tasksApi } from './tasks';

// 组织管理API
export * from './organizations';
export { default as organizationsApi } from './organizations';

// 缺陷管理API
export * from './defects';
export { default as defectsApi } from './defects';

// 职位管理API
export { positionApi } from './positions';

// 设置管理API
export { default as settingsApi } from './settings';

// 设置相关类型从types目录导出
export type { 
  NotificationSettings, 
  LanguageSettings,
  ExportOptions
} from '@/types/settings';

// 仪表盘API（已合并到analytics.ts中）

// 数据分析API
export { 
  // 分析相关接口
  getDashboardAnalytics,
  getProjectAnalytics,
  getTaskAnalytics,
  getDefectAnalytics,
  // 仪表盘相关接口（原dashboard.ts）
  getDashboardStats,
  getTaskStatusDistribution,
  getRecentActivities,
  getUserWorkload,
  getProjectTrends,
  dashboardApi,
  default as analyticsApi
} from './analytics';

// 上传API
export * from './upload';
export { default as uploadApi } from './upload';

// 导入API模块
import authApi from './auth';
import usersApi from './users';
import projectsApi from './projects';
import tasksApi from './tasks';
import organizationsApi from './organizations';
import defectsApi from './defects';
import { positionApi } from './positions';
import settingsApi from './settings';
import { dashboardApi } from './analytics';
import analyticsApi from './analytics';
import uploadApi from './upload';

// 统一API对象
export const api = {
  auth: authApi,
  users: usersApi,
  projects: projectsApi,
  tasks: tasksApi,
  organizations: organizationsApi,
  defects: defectsApi,
  positions: positionApi,
  settings: settingsApi,
  dashboard: dashboardApi,
  analytics: analyticsApi,
  upload: uploadApi
};

export default api;