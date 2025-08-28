/**
 * 仪表盘常量定义
 */
import type { DashboardStats, ProjectProgress, TaskStatusDistribution, ActivityRecord } from '@/types/dashboard';

/**
 * 默认仪表盘统计数据
 */
export const DEFAULT_DASHBOARD_STATS = {
  todoTasks: 0,
  inProgressTasks: 0,
  reviewTasks: 0,
  cancelledTasks: 0,
  totalProjects: 0,
  activeProjects: 0,
  totalTasks: 0,
  completedTasks: 0,
  overdueTasks: 0,
  totalUsers: 0,
  activeUsers: 0,
  projectProgress: 0,
  taskCompletionRate: 0,
  recentActivity: 0,
  completedProjects: 0,
  myTasks: 0,
  teamMembers: 0,
  totalDefects: 0,
  myDefects: 0,
  overdueDefects: 0,
  resolvedDefects: 0,
  openDefects: 0
};

/**
 * 默认空数据
 */
export const DEFAULT_EMPTY_ARRAYS = {
  tasks: [] as any[],
  projectProgress: [] as ProjectProgress[],
  taskStatusDistribution: [] as TaskStatusDistribution[],
  activities: [] as ActivityRecord[],
};

/**
 * 仪表盘API默认配置
 */
export const DASHBOARD_CONFIG = {
  DEFAULT_RECENT_TASKS_LIMIT: 5,
  DEFAULT_PROJECT_PROGRESS_LIMIT: 10,
  DEFAULT_RECENT_ACTIVITIES_LIMIT: 20,
  DEFAULT_USER_WORKLOAD_LIMIT: 10,
};

/**
 * 错误消息映射
 */
export const DASHBOARD_ERROR_MESSAGES = {
  STATS_FAILED: '获取仪表盘统计数据失败',
  RECENT_TASKS_FAILED: '获取最近任务失败',
  PROJECT_PROGRESS_FAILED: '获取项目进度失败',
  TASK_STATUS_DISTRIBUTION_FAILED: '获取任务状态分布失败',
  RECENT_ACTIVITIES_FAILED: '获取最近活动失败',
  COMPLETE_FAILURE: '获取仪表盘数据完全失败',
};

/**
 * API名称映射（用于错误日志）
 */
export const API_NAMES = {
  STATS: '统计数据',
  RECENT_TASKS: '最近任务',
  PROJECT_PROGRESS: '项目进度',
  TASK_STATUS_DISTRIBUTION: '任务状态分布',
  RECENT_ACTIVITIES: '最近活动',
};