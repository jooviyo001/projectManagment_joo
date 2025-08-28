/**
 * 数据分析API服务
 * 专门为仪表盘数据分析模块提供的API接口
 * 包含原dashboard.ts中的所有接口
 */
import { http } from '@/utils/http';
import type { ApiResponse } from '@/types/common';
import type { Task } from '@/types';
import type { 
  DashboardStats, 
  ProjectProgress, 
  TaskStatusDistribution, 
  ActivityRecord,
  DashboardQueryParams 
} from '@/types/dashboard';

/**
 * 分析查询参数接口
 */
export interface AnalyticsQueryParams {
  dateFrom?: string;
  dateTo?: string;
  projectIds?: string[];
  departmentIds?: string[];
  userIds?: string[];
  includeCompleted?: boolean;
  includeCancelled?: boolean;
  limit?: number;
}

/**
 * 项目任务分布数据
 */
export interface ProjectTaskDistribution {
  projectId: string;
  permission_name: string;
  taskCount: number;
  status: string;
  priority: string;
}

/**
 * 项目进度分析数据
 */
export interface ProjectProgressAnalysis {
  projectId: string;
  permission_name: string;
  progress: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  status: string;
  start_date?: string;
  end_date?: string;
  due_date?: string;
}

/**
 * 用户任务工作负载数据
 */
export interface UserTaskWorkload {
  userId: string;
  userName: string;
  userEmail: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  workloadPercentage: number;
  department?: string;
  position?: string;
}

/**
 * 任务状态分析数据
 */
export interface TaskStatusAnalysis {
  status: string;
  statusLabel: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * 任务优先级分析数据
 */
export interface TaskPriorityAnalysis {
  priority: string;
  priorityLabel: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * 缺陷趋势数据
 */
export interface DefectTrendData {
  period: string;
  periodKey: string;
  newDefects: number;
  resolvedDefects: number;
  totalDefects: number;
  resolutionRate: number;
}

/**
 * 缺陷状态分析数据
 */
export interface DefectStatusAnalysis {
  status: string;
  statusLabel: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * 缺陷严重程度分析数据
 */
export interface DefectSeverityAnalysis {
  severity: string;
  severityLabel: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * 项目分布分析数据
 */
export interface ProjectDistributionAnalysis {
  status: string;
  statusLabel: string;
  count: number;
  percentage: number;
  color: string;
}

/**
 * 综合分析数据响应
 */
export interface DashboardAnalyticsData {
  // 项目相关分析
  projectTaskDistribution: ProjectTaskDistribution[];
  projectProgressAnalysis: ProjectProgressAnalysis[];
  projectDistribution: ProjectDistributionAnalysis[];
  
  // 任务相关分析
  userTaskWorkload: UserTaskWorkload[];
  taskStatusAnalysis: TaskStatusAnalysis[];
  taskPriorityAnalysis: TaskPriorityAnalysis[];
  
  // 缺陷相关分析
  defectTrendData: DefectTrendData[];
  defectStatusAnalysis: DefectStatusAnalysis[];
  defectSeverityAnalysis: DefectSeverityAnalysis[];
  
  // 元数据
  lastUpdated: string;
  dataRange: Record<string, any>;
  summary: Record<string, any>;
}

/**
 * 项目分析响应
 */
export interface ProjectAnalyticsResponse {
  projectTaskDistribution: ProjectTaskDistribution[];
  projectProgressAnalysis: ProjectProgressAnalysis[];
  projectDistribution: ProjectDistributionAnalysis[];
  summary: Record<string, any>;
  lastUpdated: string;
}

/**
 * 任务分析响应
 */
export interface TaskAnalyticsResponse {
  userTaskWorkload: UserTaskWorkload[];
  taskStatusAnalysis: TaskStatusAnalysis[];
  taskPriorityAnalysis: TaskPriorityAnalysis[];
  summary: Record<string, any>;
  lastUpdated: string;
}

/**
 * 缺陷分析响应
 */
export interface DefectAnalyticsResponse {
  defectTrendData: DefectTrendData[];
  defectStatusAnalysis: DefectStatusAnalysis[];
  defectSeverityAnalysis: DefectSeverityAnalysis[];
  summary: Record<string, any>;
  lastUpdated: string;
}

/**
 * 获取综合分析数据
 * @param params 查询参数
 * @returns 综合分析数据
 */
export async function getDashboardAnalytics(params?: AnalyticsQueryParams): Promise<ApiResponse<DashboardAnalyticsData>> {
  return await http.get('/analytics/dashboard', { params });
}

/**
 * 获取项目分析数据
 * @param params 查询参数
 * @returns 项目分析数据
 */
export async function getProjectAnalytics(params?: AnalyticsQueryParams): Promise<ApiResponse<ProjectAnalyticsResponse>> {
  return await http.get('/analytics/projects', { params });
}

/**
 * 获取任务分析数据
 * @param params 查询参数
 * @returns 任务分析数据
 */
export async function getTaskAnalytics(params?: AnalyticsQueryParams): Promise<ApiResponse<TaskAnalyticsResponse>> {
  return await http.get('/analytics/tasks', { params });
}

/**
 * 获取缺陷分析数据
 * @param params 查询参数
 * @returns 缺陷分析数据
 */
export async function getDefectAnalytics(params?: AnalyticsQueryParams): Promise<ApiResponse<DefectAnalyticsResponse>> {
  return await http.get('/analytics/defects', { params });
}

/**
 * 数据分析API对象
 */
export const analyticsApi = {
  getDashboardAnalytics,
  getProjectAnalytics,
  getTaskAnalytics,
  getDefectAnalytics,
};

// ===== 原dashboard.ts中的接口 =====

/**
 * 获取仪表盘统计数据
 * @param params 统计参数
 * @returns 仪表盘统计数据
 */
export async function getDashboardStats(params?: DashboardQueryParams): Promise<ApiResponse<DashboardStats>> {
  return await http.get('/dashboard/stats',  params );
}

/**
 * 获取最近任务
 * @param limit 限制数量，默认5条
 * @returns 最近任务列表
 */
export async function getRecentTasks(limit: number = 5): Promise<ApiResponse<Task[]>> {
  return await http.get('/dashboard/recent-tasks', { limit });
}

/**
 * 获取任务状态分布
 * @param params 查询参数
 * @returns 任务状态分布数据
 */
export async function getTaskStatusDistribution(params?: DashboardQueryParams & {
  project_id?: string;
}): Promise<ApiResponse<TaskStatusDistribution[]>> {
  return await http.get('/dashboard/task-status-distribution', params);
}

/**
 * 获取最近活动记录
 * @param limit 限制数量，默认20条
 * @returns 活动记录列表
 */
export async function getRecentActivities(limit: number = 20): Promise<ApiResponse<ActivityRecord[]>> {
  return await http.get('/dashboard/recent-activities', { limit });
}

/**
 * 获取用户工作负载
 * @param params 查询参数
 * @returns 用户工作负载数据
 */
export async function getUserWorkload(params?: {
  departmentId?: string;
  limit?: number;
}): Promise<ApiResponse<any[]>> {
  return await http.get('/dashboard/user-workload', { params });
}

/**
 * 获取项目统计趋势
 * @param params 查询参数
 * @returns 项目统计趋势数据
 */
export async function getProjectTrends(params?: {
  period?: 'week' | 'month' | 'quarter' | 'year';
  departmentId?: string;
}): Promise<ApiResponse<any[]>> {
  return await http.get('/dashboard/project-trends', { params });
}

// 仪表盘API对象
export const dashboardApi = {
  getDashboardStats,
  getRecentTasks,
  getTaskStatusDistribution,
  getRecentActivities,
  getUserWorkload,
  getProjectTrends,
};

export default analyticsApi;