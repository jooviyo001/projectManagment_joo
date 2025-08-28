import { Priority } from "@/constants/priority";

// 为了向后兼容，创建 TaskPriority 类型别名
export type TaskPriority = Priority;

// 任务状态枚举
export enum TaskStatus {
  ALL = 'all',
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  REVIEW = 'review',
  DONE = 'done',
  CANCELLED = 'cancelled'
}

// 任务优先级枚举
// TaskPriority 已移至统一的优先级定义中
// 请使用 @/constants/priority 中的 Priority 类型

// 任务类型枚举
export enum TaskType {
  FEATURE = 'feature',
  BUG = 'bug',
  IMPROVEMENT = 'improvement',
  DOCUMENTATION = 'documentation',
  OTHER = 'other'
}

// 任务标签接口
export interface TaskTag {
  id: string;
  name: string;
  color: string;
}

// 任务评论接口
export interface TaskComment {
  id: string;
  content: string;
  created_at: string;
  updated_at?: string;
  user: {
    id: string;
    username: string;
    avatar?: string;
  };
}

// 任务附件接口
export interface TaskAttachment {
  id: string;
  filename: string;
  url: string;
  size: number;
  type: string;
  uploadedAt: string;
  uploadedBy: {
    id: string;
    username: string;
  };
}

// 任务历史记录接口
export interface TaskHistory {
  id: string;
  action: string;
  field?: string;
  oldValue?: any;
  newValue?: any;
  timestamp: string;
  user: {
    id: string;
    username: string;
    avatar?: string;
  };
}

// 用户信息接口
export interface TaskUser {
  id: string;
  username: string;
  email: string;
  name: string;
  phone?: string;
  position?: string;
  department?: string;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
  avatar?: string;
}

// 组织信息接口
export interface TaskOrganization {
  id: string;
  name: string;
  code: string;
  type: string;
  status: string;
  description?: string;
  parent_id?: string;
  parent_name?: string;
  level: number;
  path?: string;
  manager_id?: string;
  manager_name?: string;
  member_count: number;
  child_count: number;
  sort: number;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// 项目信息接口
export interface TaskProject {
  id: string;
  name: string;
  description?: string;
  status: string;
  priority: string;
  start_date?: string;
  end_date?: string;
  department_id: string;
  creator_id: string;
  manager_id?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  creator: TaskUser;
  manager?: TaskUser;
  organization: TaskOrganization;
}

// 任务接口
export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  type: TaskType;
  project_id: string;
  assignee_id?: string;
  reporter_id: string;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  tags?: string[] | null;
  created_at: string;
  updated_at: string;
  project: TaskProject;
  assignee?: TaskUser;
  reporter?: TaskUser;
  // 兼容旧版本的字段
  category?: string | null;
  parent?: string; // 父任务ID
  subtasks?: string[]; // 子任务ID列表
  comments?: TaskComment[];
  attachments?: TaskAttachment[];
  history?: TaskHistory[];
  watchers?: {
    id: string;
    username: string;
  }[];
}

// 创建任务请求接口
export interface CreateTaskRequest {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  type: TaskType;
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  tags?: string[];
  assignee_id?: string;
  project_id: string;
  parent_id?: string;
}

// 更新任务请求接口
export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  type?: TaskType;
  start_date?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  tags?: string[];
  assignee_id?: string | null;
  parent_id?: string | null;
}

// 任务过滤条件接口
export interface TaskFilter {
  status?: TaskStatus[];
  priority?: TaskPriority[];
  type?: TaskType[];
  assignee_id?: string[];
  reporter_id?: string[];
  project_id?: string[];
  tags?: string[];
  due_date?: {
    from?: string;
    to?: string;
  };
  created_at?: {
    from?: string;
    to?: string;
  };
  search?: string; // 搜索标题和描述
}

// 任务排序选项接口
export interface TaskSortOption {
  field: 'title' | 'status' | 'priority' | 'due_date' | 'created_at' | 'updated_at';
  direction: 'asc' | 'desc';
}

// 任务分页请求接口
export interface TaskPaginationRequest {
  page: number;
  limit: number;
  filter?: TaskFilter;
  sort?: TaskSortOption;
}

// 任务分页响应接口
export interface TaskPaginationResponse {
  tasks: Task[];
  total: number;
  page: number;
  limit: number;
}

// 任务统计接口
export interface TaskStatistics {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  byType: Record<TaskType, number>;
  completedThisWeek: number;
  completedThisMonth: number;
  overdueCount: number;
}

// 任务统计数据（用于仪表盘）
export interface TaskStats {
  total: number;
  completed: number;
  inProgress: number;
  overdue: number;
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  byType: {
    feature: number;
    bug: number;
    improvement: number;
    documentation: number;
    other: number;
  };
  recentActivity: {
    date: string;
    count: number;
  }[];
}

// 任务表单接口
export interface TaskForm {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  project_id: string;
  assignee_id?: string;
  due_date?: string;
  estimated_hours?: number;
  tags: string[];
  start_date?: string;
  end_date?: string;
}