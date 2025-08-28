/**
 * 仪表盘相关类型定义
 */
import type { ProjectStats } from './project';
import type { TaskStats } from './task';

/**
 * 仪表盘统计数据
 */
export interface DashboardStats {
  todoTasks: number;
  inProgressTasks: number;
  reviewTasks: number;
  cancelledTasks: number;
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  totalUsers: number;
  activeUsers: number;
  projectProgress: number;
  taskCompletionRate: number;
  recentActivity: number;
  completedProjects: number;
  myTasks: number;
  teamMembers: number;
  // 缺陷相关统计
  totalDefects: number;
  myDefects: number;
  overdueDefects: number;
  resolvedDefects: number;
  openDefects: number;
}

/**
 * 项目进度数据
 */
export interface ProjectProgress {
  project_id: string;
  permission_name: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  status: string;
}

/**
 * 任务状态分布
 */
export interface TaskStatusDistribution {
  status: string;
  count: number;
  percentage: number;
}

/**
 * 活动记录
 */
export interface ActivityRecord {
  id: string;
  type: 'project' | 'task' | 'user';
  action: string;
  description: string;
  userId: string;
  userName: string;
  targetId: string;
  targetName: string;
  created_at: string;
}

/**
 * 仪表盘概览数据
 */
export interface DashboardSummary {
  projectCount: ProjectStats;
  taskCount: TaskStats;
  userCount: {
    total: number;
    active: number;
    inactive: number;
  };
  recentProjects: Array<{
    id: number | string;
    name: string;
    status: string;
    progress: number;
  }>;
  recentTasks: Array<{
    id: number | string;
    title: string;
    status: string;
    priority: string;
    due_date: string;
  }>;
}

/**
 * 项目进度数据（旧版本，保持兼容性）
 */
export interface ProjectProgressData {
  id: number | string;
  name: string;
  progress: number;
}

/**
 * 用户任务统计
 */
export interface UserTaskStats {
  userId: number | string;
  username: string;
  taskCount: number;
}

/**
 * 仪表盘查询参数
 */
export interface DashboardQueryParams {
  dateFrom?: string;
  dateTo?: string;
  departmentId?: string;
}

/**
 * 仪表盘完整数据
 */
export interface DashboardData {
  stats: DashboardStats;
  recentTasks: any[];
  projectProgress: ProjectProgress[];
  taskStatusDistribution: TaskStatusDistribution[];
  recentActivities: ActivityRecord[];
}