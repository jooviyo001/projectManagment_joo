/**
 * 仪表盘服务层
 * 处理复杂的业务逻辑和数据聚合，集成缓存和性能优化
 */
import type { DashboardData, DashboardQueryParams, DashboardStats, ProjectProgress, TaskStatusDistribution, ActivityRecord } from '@/types/dashboard';
// 定义缺陷统计接口
interface DefectStatistics {
  total: number;
  myDefects: number;
  overdueDefects: number;
  resolvedDefects: number;
  openDefects: number;
}
import { TaskStatus, type Task, type ApiResponse } from '@/types';
import { 
  getDashboardStats, 
  getRecentTasks, 
  getTaskStatusDistribution, 
  getRecentActivities 
} from '@/api/analytics';
import { getDefectStatistics } from '@/api/defects';
import { 
  DEFAULT_DASHBOARD_STATS, 
  DEFAULT_EMPTY_ARRAYS, 
  DASHBOARD_CONFIG,
  DASHBOARD_ERROR_MESSAGES,
  API_NAMES
} from '@/constants/dashboard';
import { PROJECT_STATUS } from '@/constants';
import { cacheManager } from '@/utils/cache';
import { ElMessage } from 'element-plus';


// 缓存键常量
const CACHE_KEYS = {
  DASHBOARD_DATA: 'dashboard_data',
  DASHBOARD_STATS: 'dashboard_stats',
  RECENT_TASKS: 'recent_tasks',
  PROJECT_PROGRESS: 'project_progress',
  TASK_STATUS_DISTRIBUTION: 'task_status_distribution',
  RECENT_ACTIVITIES: 'recent_activities',
  DEFECT_STATISTICS: 'defect_statistics'
} as const;

// 缓存过期时间（毫秒）
const CACHE_EXPIRY = {
  DASHBOARD_DATA: 5 * 60 * 1000, // 5分钟
  DASHBOARD_STATS: 5 * 60 * 1000, // 5分钟
  RECENT_TASKS: 3 * 60 * 1000,    // 3分钟
  PROJECT_PROGRESS: 5 * 60 * 1000, // 5分钟
  TASK_STATUS_DISTRIBUTION: 5 * 60 * 1000, // 5分钟
  RECENT_ACTIVITIES: 3 * 60 * 1000, // 3分钟
  DEFECT_STATISTICS: 5 * 60 * 1000 // 5分钟
} as const;

// 重试配置
const RETRY_CONFIG = {
  maxRetries: 3,
  retryDelay: 1000, // 1秒
  retryMultiplier: 2
};

/**
 * 带重试机制的执行函数
 */
async function executeWithRetry<T>(
  fn: () => Promise<T>, 
  retryCount: number = 0
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    if (retryCount < RETRY_CONFIG.maxRetries && shouldRetry(error)) {
      const delay = RETRY_CONFIG.retryDelay * Math.pow(RETRY_CONFIG.retryMultiplier, retryCount);
      console.warn(`请求失败，正在重试 (${retryCount + 1}/${RETRY_CONFIG.maxRetries})...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return executeWithRetry(fn, retryCount + 1);
    }
    throw error;
  }
}

/**
 * 判断是否应该重试
 */
function shouldRetry(error: any): boolean {
  // 网络错误或服务器错误可以重试
  if (error?.message?.includes('Network Error')) return true;
  if (error?.message?.includes('timeout')) return true;
  if (error?.response?.status >= 500) return true;
  
  return false;
}

/**
 * 获取错误消息
 */
function getErrorMessage(error: any): string {
  if (error?.response?.status === 404) {
    return '仪表盘API接口不存在，请检查后端服务';
  } else if (error?.response?.status === 401) {
    return '未授权访问，请重新登录';
  } else if (error?.response?.status === 500) {
    return '服务器内部错误，请联系管理员';
  } else if (error?.message?.includes('Network Error')) {
    return '网络连接失败，请检查网络连接';
  } else if (error?.message?.includes('timeout')) {
    return '请求超时，请稍后重试';
  }
  
  return error?.message || '加载数据失败';
}

/**
 * 获取仪表盘完整数据（带缓存优化）
 * 使用Promise.allSettled处理部分失败的情况
 */
export async function getDashboardData(
  params?: DashboardQueryParams, 
  forceRefresh: boolean = false
): Promise<DashboardData> {
  // 生成缓存键
  const cacheKey = `${CACHE_KEYS.DASHBOARD_DATA}_${JSON.stringify(params || {})}`;
  
  // 检查缓存
  if (!forceRefresh) {
    const cachedData = cacheManager.get<DashboardData>(cacheKey);
    if (cachedData) {
      console.log('使用缓存的仪表盘数据');
      return cachedData;
    }
  }

  try {
    // 转换参数格式以适配缺陷统计API
    const defectParams = params ? {
      project_id: params.departmentId, // 将departmentId映射为project_id
      dateRange: params.dateFrom && params.dateTo ? [params.dateFrom, params.dateTo] as [string, string] : undefined
    } : undefined;

    // 获取当前用户认证状态
    const store = await import('@/store').then(module => module.default);
    const isAuthenticated = store.getters?.isAuthenticated || false;

    // 准备API调用
    const baseApiCalls = [
      executeWithRetry(() => getDashboardStats(params)),
      executeWithRetry(() => getTaskStatusDistribution(params)),
      executeWithRetry(() => getDefectStatistics(defectParams))
    ];
    
    // 准备用户特定的API调用
    const userApiCalls = isAuthenticated ? [
      executeWithRetry(() => getRecentTasks(DASHBOARD_CONFIG.DEFAULT_RECENT_TASKS_LIMIT)),
      executeWithRetry(() => getRecentActivities(DASHBOARD_CONFIG.DEFAULT_RECENT_ACTIVITIES_LIMIT))
    ] : [];
    
    // 执行所有API调用
    const baseResults = await Promise.allSettled(baseApiCalls);
    const userResults = isAuthenticated ? await Promise.allSettled(userApiCalls) : [];
    
    // 提取基础数据结果
    const stats = baseResults[0].status === 'fulfilled' 
      ? baseResults[0].value.data as DashboardStats
      : DEFAULT_DASHBOARD_STATS;
    
    // 使用默认空数组，因为getProjectProgress接口已被移除
    const projectProgress = DEFAULT_EMPTY_ARRAYS.projectProgress as ProjectProgress[];
    
    const taskStatusDistribution = baseResults[1].status === 'fulfilled' 
      ? baseResults[1].value.data as TaskStatusDistribution[]
      : DEFAULT_EMPTY_ARRAYS.taskStatusDistribution as TaskStatusDistribution[];
    
    const defectStats = baseResults[2].status === 'fulfilled' 
      ? baseResults[2].value.data as DefectStatistics
      : null;
    
    // 提取用户特定数据结果
    let recentTasks: any[] = DEFAULT_EMPTY_ARRAYS.tasks as any[];
    let recentActivities: ActivityRecord[] = DEFAULT_EMPTY_ARRAYS.activities as ActivityRecord[];
    
    if (isAuthenticated && userResults.length >= 2) {
      recentTasks = userResults[0]?.status === 'fulfilled'
        ? userResults[0].value.data
        : DEFAULT_EMPTY_ARRAYS.tasks as any[];
      
      recentActivities = userResults[1]?.status === 'fulfilled'
        ? userResults[1].value.data as ActivityRecord[]
        : DEFAULT_EMPTY_ARRAYS.activities as ActivityRecord[];
    }

    // 合并缺陷统计数据到主统计数据中
    const mergedStats = defectStats ? {
      ...stats,
      totalDefects: defectStats.total || 0,
      myDefects: defectStats.myDefects || 0,
      overdueDefects: defectStats.overdueDefects || 0,
      resolvedDefects: defectStats.resolvedDefects || 0,
      openDefects: defectStats.openDefects || 0,
      // 确保任务状态属性存在
      todoTasks: stats.todoTasks || 0,
      inProgressTasks: stats.inProgressTasks || 0,
      reviewTasks: stats.reviewTasks || 0,
      cancelledTasks: stats.cancelledTasks || 0
    } : stats;

    // 记录失败的API调用
    const allResults = [...baseResults, ...userResults];
    const failedApis = logFailedApis(allResults);

    if (failedApis.length > 0) {
      console.warn(`部分仪表盘数据加载失败: ${failedApis.join(', ')}，使用默认数据`);
      // 显示警告消息，但不阻止数据显示
      ElMessage.warning(`部分数据加载失败，显示可用数据`);
    }

    const dashboardData: DashboardData = {
      stats: mergedStats as DashboardStats,
      recentTasks,
      projectProgress,
      taskStatusDistribution,
      recentActivities
    };

    // 缓存成功获取的数据
    cacheManager.set(cacheKey, dashboardData, CACHE_EXPIRY.DASHBOARD_DATA);
    console.log('仪表盘数据已缓存');

    return dashboardData;
  } catch (error: any) {
    console.error(DASHBOARD_ERROR_MESSAGES.COMPLETE_FAILURE, error);
    
    // 显示用户友好的错误消息
    const errorMessage = getErrorMessage(error);
    ElMessage.error(errorMessage);
    
    // 即使完全失败，也返回默认数据而不是抛出错误
    const defaultData: DashboardData = {
      stats: {
        ...DEFAULT_DASHBOARD_STATS,
        todoTasks: 0,
        inProgressTasks: 0,
        reviewTasks: 0,
        cancelledTasks: 0,
        totalProjects: 0,
        activeProjects: 0,
        totalTasks: 0,
        completedTasks: 0
      },
      recentTasks: DEFAULT_EMPTY_ARRAYS.tasks as any[],
      projectProgress: DEFAULT_EMPTY_ARRAYS.projectProgress as ProjectProgress[],
      taskStatusDistribution: DEFAULT_EMPTY_ARRAYS.taskStatusDistribution as TaskStatusDistribution[],
      recentActivities: DEFAULT_EMPTY_ARRAYS.activities as ActivityRecord[]
    };
    
    return defaultData;
  }
}

/**
 * 记录失败的API调用
 */
function logFailedApis(results: PromiseSettledResult<any>[]): string[] {
  const failedApis: string[] = [];
  const errorMessages = [
    DASHBOARD_ERROR_MESSAGES.STATS_FAILED,
    DASHBOARD_ERROR_MESSAGES.TASK_STATUS_DISTRIBUTION_FAILED,
    '缺陷统计数据加载失败',
    DASHBOARD_ERROR_MESSAGES.RECENT_TASKS_FAILED,
    DASHBOARD_ERROR_MESSAGES.RECENT_ACTIVITIES_FAILED
  ];
  
  const apiNames = [
    API_NAMES.STATS,
    API_NAMES.TASK_STATUS_DISTRIBUTION,
    'DEFECT_STATS',
    API_NAMES.RECENT_TASKS,
    API_NAMES.RECENT_ACTIVITIES
  ];

  results.forEach((result, index) => {
    if (index < apiNames.length && result.status === 'rejected') {
      console.warn(`${errorMessages[index]}:`, result.reason);
      failedApis.push(apiNames[index]);
    }
  });

  return failedApis;
}

/**
 * 计算仪表盘统计数据
 * 可以用于客户端计算或验证服务端数据
 */
export function calculateDashboardStats(
  projects: any[], 
  tasks: Task[], 
  users: any[],
  defects: any[] = [],
  currentUserId?: string
): DashboardStats {
  const activeProjects = projects.filter(p => p.status === PROJECT_STATUS.ACTIVE).length;
  const completedTasks = tasks.filter(t => t.status === TaskStatus.DONE).length;
  const overdueTasks = tasks.filter(t => {
    if (!t.due_date) return false;
    return new Date(t.due_date) < new Date() && t.status !== TaskStatus.DONE;
  }).length;
  const activeUsers = users.filter(u => u.is_active).length;

  // 缺陷统计
  const resolvedDefects = defects.filter(d => d.status === 'resolved' || d.status === 'closed').length;
  const openDefects = defects.filter(d => d.status === 'open' || d.status === 'in_progress').length;
  const overdueDefects = defects.filter(d => {
    if (!d.due_date) return false;
    return new Date(d.due_date) < new Date() && d.status !== 'resolved' && d.status !== 'closed';
  }).length;
  const myDefects = currentUserId ? defects.filter(d => d.assignee_id === currentUserId).length : 0;

  return {
  todoTasks: tasks.filter(t => t.status === TaskStatus.TODO).length,
  inProgressTasks: tasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length,
  reviewTasks: tasks.filter(t => t.status === TaskStatus.REVIEW).length,
  cancelledTasks: tasks.filter(t => t.status === TaskStatus.CANCELLED).length,
  totalProjects: projects.length,
  activeProjects,
  totalTasks: tasks.length,
  completedTasks,
  overdueTasks,
  totalUsers: users.length,
  activeUsers,
  projectProgress: activeProjects > 0 ? (activeProjects / projects.length) * 100 : 0,
  taskCompletionRate: tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0,
  recentActivity: 0, // 需要根据实际业务逻辑计算
  completedProjects: projects.filter(p => p.status === PROJECT_STATUS.COMPLETED).length,
  myTasks: currentUserId ? tasks.filter(t => t.assignee_id === currentUserId).length : 0,
  teamMembers: activeUsers,
  // 缺陷相关统计
  totalDefects: defects.length,
  myDefects: myDefects,
  overdueDefects: overdueDefects,
  resolvedDefects: resolvedDefects,
  openDefects: openDefects
};
}

/**
 * 格式化仪表盘数据用于显示
 */
export function formatDashboardData(data: DashboardData): DashboardData {
  return {
    ...data,
    stats: {
      ...data.stats,
      projectProgress: Math.round(data.stats.projectProgress * 100) / 100,
      taskCompletionRate: Math.round(data.stats.taskCompletionRate * 100) / 100,
    }
  };
}

/**
 * 清除仪表盘相关缓存
 */
export function clearDashboardCache(): void {
  Object.values(CACHE_KEYS).forEach(key => {
    // 清除所有相关的缓存键
    const memoryCache = (cacheManager as any).memoryCache;
    if (memoryCache) {
      for (const cacheKey of memoryCache.keys()) {
        if (cacheKey.includes(key)) {
          cacheManager.delete(cacheKey);
        }
      }
    }
  });
  console.log('仪表盘缓存已清除');
}

/**
 * 刷新仪表盘数据（清除缓存并重新获取）
 */
export async function refreshDashboardData(params?: DashboardQueryParams): Promise<DashboardData> {
  clearDashboardCache();
  return getDashboardData(params, true);
}