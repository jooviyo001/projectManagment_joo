import http from '@/utils/http';

export type DashboardRange = 'day' | 'week' | 'month' | 'year';

export interface DashboardOverviewParams {
  range?: DashboardRange;
  start_date?: string; // YYYY-MM-DD
  end_date?: string;   // YYYY-MM-DD
}

export interface DashboardOverviewResponse {
  stats: {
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
    totalDefects: number;
    myDefects: number;
    overdueDefects: number;
    resolvedDefects: number;
    openDefects: number;
  };
  analysis: {
    taskStatus: Array<{ status: string; count: number; percentage: number }>;
    projectStatus: Array<{ status: string; count: number }>;
    defectStatus: Array<{ status: string; count: number }>;
    topProjects?: Array<{
      projectId: string;
      permission_name: string;
      progress: number;
      totalTasks: number;
      completedTasks: number;
      status: string;
    }>;
  };
  reports: {
    projectTrends: Array<{
      period: string;
      totalProjects: number;
      completedProjects: number;
      activeProjects: number;
      date: string;
    }>;
  };
}

export interface DashboardTodoItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date?: string | null;
  permission_name: string;
  assignee_name: string;
}

export async function getDashboardOverview(params?: DashboardOverviewParams): Promise<DashboardOverviewResponse> {
  const res: any = await http.get('/dashboard/overview', params || {});
  // 兼容 http 拦截器已解包与未解包两种情况
  if (res?.stats && res?.analysis && res?.reports) return res;
  if (res?.data?.stats && res?.data?.analysis && res?.data?.reports) return res.data;
  return res;
}

export async function getDashboardTodos(limit = 5): Promise<DashboardTodoItem[]> {
  const res: any = await http.get('/dashboard/todos', { limit });
  if (Array.isArray(res)) return res as DashboardTodoItem[];
  if (Array.isArray(res?.data)) return res.data as DashboardTodoItem[];
  return [];
}

export const dashboardApi = {
  getDashboardOverview,
  getDashboardTodos,
};