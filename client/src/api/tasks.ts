/**
 * 任务管理API服务
 * 基于OpenAPI规范优化的任务管理接口
 */
import { http } from '@/utils/http';
import type { ApiResponse, PaginationResult, PaginationQuery } from '@/types/common';
import type { TaskStatus, TaskType } from '@/types/task';
import type { Priority } from '@/constants/priority';

// 重新导出类型，保持API接口的一致性
export type { TaskStatus, TaskType };
export type TaskPriority = Priority;

/**
 * 任务对象
 */
export interface Task {
  id: string;
  title: string;  // 任务标题
  category?: string;  // 任务分类
  description?: string;  // 任务描述
  status: TaskStatus;  // 任务状态
  priority: Priority;  // 任务优先级
  type: TaskType;  // 任务类型
  project_id: string;  // 项目ID
  project_name: string;  // 项目名称
  assignee_id?: string;  // 任务当前责任人ID
  assignee_name?: string;  // 任务当前责任人名称
  assignee_avatar?: string;  // 任务当前责任人头像
  reporter_id: string;  // 任务创建人ID
  reporter_name: string;  // 任务创建人名称
  parent_task_id?: string;  // 父任务ID
  estimated_hours?: number;  // 任务估计工时
  actual_hours?: number;  // 任务实际工时
  progress?: number;  // 任务进度
  tags?: string[];  // 任务标签
  due_date?: string;  // 任务截止日期
  start_date?: string;  // 任务开始日期
  completed_at?: string;  // 任务完成时间
  created_at: string;  // 任务创建时间
  updated_at: string;  // 任务更新时间
  version: number;  // 任务版本
  
  // TaskTable 组件需要的别名字段
  permission_name?: string;  // 项目名称别名
}

/**
 * 任务评论
 */
export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  content: string;
  created_at: string;
  updated_at: string;
}

/**
 * 任务附件
 */
export interface TaskAttachment {
  id: string;
  task_id: string;
  file_name: string;
  file_size: number;
  file_type: string;
  file_url: string;
  uploaded_by: string;
  uploaded_at: string;
}

/**
 * 创建任务请求
 */
export interface CreateTaskRequest {
  title: string;
  description?: string;
  priority: Priority;
  type: TaskType;
  status?: TaskStatus;
  creator_id?: string;
  creator_name?: string;
  updater_id?: string;
  updater_name?: string;
  project_id: string;
  assignee_id?: string;
  parent_task_id?: string;
  parentTaskId?: string;
  estimated_hours?: number;
  actual_hours?: number;
  progress?: number;
  tags?: string[];
  due_date?: string;
  start_date?: string;
}

/**
 * 更新任务请求
 */
export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  type?: TaskType;
  assignee_id?: string;
  estimated_hours?: number;
  actual_hours?: number;
  progress?: number;
  tags?: string[];
  due_date?: string;
  start_date?: string;
  completed_at?: string;

}

/**
 * 任务过滤条件
 */
export interface TaskFilter {
  page?: number;
  limit?: number;
  keyword?: string;
  status?: TaskStatus;
  priority?: Priority;
  type?: TaskType;
  project_id?: string;
  assignee_id?: string;
  reporter_id?: string;
  tags?: string[];
  due_date_from?: string;
  due_date_to?: string;
  created_at_from?: string;
  created_at_to?: string;
  updated_at_from?: string;
  updated_at_to?: string;
  completed_at_from?: string;
  completed_at_to?: string;
  start_date_from?: string;
  start_date_to?: string;
  parent_task_id?: string;
  child_task_id?: string;
}

/**
 * 任务统计数据
 */
export interface TaskStatistics {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<Priority, number>;
  byType: Record<TaskType, number>;
  overdue: number;
  completedThisWeek: number;
  averageCompletionTime: number;
  totalEstimatedHours: number;
  totalActualHours: number;
}

/**
 * 获取任务列表
 * @param params 查询参数
 * @returns 任务列表
 */
export async function getTasks(params?: TaskFilter): Promise<ApiResponse<Task[]>> {
  return await http.get('/tasks/list', params);
}

/**
 * 获取任务分页数据
 * @param params 分页查询参数
 * @returns 任务分页数据
 */
export async function getTasksPagination(
  params: PaginationQuery & TaskFilter
): Promise<ApiResponse<PaginationResult<Task>>> {
  // 将参数转换为Record<string, string>类型
  const queryParams = Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null) {
      acc[key] = String(value);
    }
    return acc;
  }, {} as Record<string, string>);

  return await http.get('/tasks/page', queryParams);
}

/**
 * 获取任务详情
 * @param id 任务ID
 * @returns 任务详情
 */
export async function getTaskById(id: string): Promise<ApiResponse<Task>> {
  return await http.get(`/tasks/${id}`);
}

/**
 * 创建任务
 * @param data 任务数据
 * @returns 创建结果
 */
export async function createTask(data: CreateTaskRequest): Promise<ApiResponse<Task>> {
  return await http.post('/tasks/create', data);
}

/**
 * 更新任务
 * @param id 任务ID
 * @param data 更新数据
 * @returns 更新结果
 */
export async function updateTask(id: string, data: UpdateTaskRequest): Promise<ApiResponse<Task>> {
  return await http.put(`/tasks/${id}`, data);
}

/**
 * 删除任务
 * @param id 任务ID
 * @returns 删除结果
 */
export async function deleteTask(id: string): Promise<ApiResponse<null>> {
  return await http.delete(`/tasks/${id}`);
}

/**
 * 批量删除任务
 * @param ids 任务ID数组
 * @returns 删除结果
 */
export async function batchDeleteTasks(ids: string[]): Promise<ApiResponse<null>> {
  return await http.post('/tasks/batch-delete', { ids });
}

/**
 * 获取任务统计数据
 * @param params 统计参数
 * @returns 任务统计数据
 */
export async function getTaskStatistics(params?: {
  project_id?: string;
  assignee_id?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<ApiResponse<TaskStatistics>> {
  return await http.get('/tasks/statistics?' + new URLSearchParams(params), { params });
}

/**
 * 获取我的任务
 * @param params 查询参数
 * @returns 任务列表
 */
export async function getMyTasks(params?: {
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string;
}): Promise<ApiResponse<Task[]>> {
  return await http.get('/tasks/my?' + new URLSearchParams(params), { params });
}

/**
 * 获取最近任务
 * @param limit 限制数量
 * @returns 任务列表
 */
export async function getRecentTasks(limit: number = 5): Promise<ApiResponse<Task[]>> {
  return await http.get('/tasks/recent', { limit: limit.toString() });
}

/**
 * 更新任务状态
 * @param id 任务ID
 * @param status 任务状态
 * @returns 更新结果
 */
export async function updateTaskStatus(id: string, status: TaskStatus): Promise<ApiResponse<Task>> {
  return await http.put(`/tasks/${id}/status`, { status });
}

// 注意：任务评论功能已迁移到通用评论API
// 请使用 @/api/comments 中的以下函数：
// - getCommentsByTarget('task', taskId) 获取任务评论列表
// - addTaskComment(taskId, content) 添加任务评论
// - updateComment(commentId, data) 更新任务评论
// - deleteComment(commentId) 删除任务评论

/**
 * @deprecated 请使用 @/api/comments 中的 getCommentsByTarget('task', taskId)
 */
export async function getTaskComments(taskId: string): Promise<ApiResponse<TaskComment[]>> {
  console.warn('getTaskComments is deprecated. Please use getCommentsByTarget from @/api/comments');
  return await http.get(`/tasks/${taskId}/comments`);
}

/**
 * @deprecated 请使用 @/api/comments 中的 addTaskComment(taskId, content)
 */
export async function addTaskComment(taskId: string, content: string): Promise<ApiResponse<TaskComment>> {
  console.warn('addTaskComment is deprecated. Please use addTaskComment from @/api/comments');
  return await http.post(`/tasks/${taskId}/comments`, { content });
}

/**
 * @deprecated 请使用 @/api/comments 中的 updateComment(commentId, data)
 */
export async function updateTaskComment(
  taskId: string,
  commentId: string,
  content: string
): Promise<ApiResponse<TaskComment>> {
  console.warn('updateTaskComment is deprecated. Please use updateComment from @/api/comments');
  return await http.put(`/tasks/${taskId}/comments/${commentId}`, { content });
}

/**
 * @deprecated 请使用 @/api/comments 中的 deleteComment(commentId)
 */
export async function deleteTaskComment(taskId: string, commentId: string): Promise<ApiResponse<null>> {
  console.warn('deleteTaskComment is deprecated. Please use deleteComment from @/api/comments');
  return await http.delete(`/tasks/${taskId}/comments/${commentId}`);
}

/**
 * 获取任务附件列表
 * @param taskId 任务ID
 * @returns 附件列表
 */
export async function getTaskAttachments(taskId: string): Promise<ApiResponse<TaskAttachment[]>> {
  return await http.get(`/tasks/${taskId}/attachments`);
}

/**
 * 上传任务附件
 * @param taskId 任务ID
 * @param file 文件对象
 * @returns 上传结果
 */
export async function uploadTaskAttachment(taskId: string, file: File): Promise<ApiResponse<TaskAttachment>> {
  const formData = new FormData();
  formData.append('file', file);
  
  return await http.post(`/tasks/${taskId}/attachments`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

/**
 * 删除任务附件
 * @param taskId 任务ID
 * @param attachmentId 附件ID
 * @returns 删除结果
 */
export async function deleteTaskAttachment(taskId: string, attachmentId: string): Promise<ApiResponse<null>> {
  return await http.delete(`/tasks/${taskId}/attachments/${attachmentId}`);
}

/**
 * 获取任务关注者列表
 * @param taskId 任务ID
 * @returns 关注者列表
 */
export async function getTaskWatchers(taskId: string): Promise<ApiResponse<string[]>> {
  return await http.get(`/tasks/${taskId}/watchers`);
}

/**
 * 添加任务关注者
 * @param taskId 任务ID
 * @param userId 用户ID
 * @returns 添加结果
 */
export async function addTaskWatcher(taskId: string, userId: string): Promise<ApiResponse<null>> {
  return await http.post(`/tasks/${taskId}/watchers`, { userId });
}

/**
 * 移除任务关注者
 * @param taskId 任务ID
 * @param userId 用户ID
 * @returns 移除结果
 */
export async function removeTaskWatcher(taskId: string, userId: string): Promise<ApiResponse<null>> {
  return await http.delete(`/tasks/${taskId}/watchers/${userId}`);
}

/**
 * 批量更新任务状态
 * @param taskIds 任务ID数组
 * @param status 任务状态
 * @returns 更新结果
 */
export async function batchUpdateTaskStatus(taskIds: string[], status: TaskStatus): Promise<ApiResponse<null>> {
  return await http.put('/tasks/batch/status', { taskIds, status });
}

/**
 * 批量分配任务
 * @param taskIds 任务ID数组
 * @param assignee_id 分配给的用户ID
 * @returns 分配结果
 */
export async function batchAssignTasks(taskIds: string[], assignee_id: string): Promise<ApiResponse<null>> {
  return await http.post('/tasks/batch-assign', { taskIds, assignee_id });
}

/**
 * 复制任务
 * @param taskId 任务ID
 * @param data 复制配置
 * @returns 复制结果
 */
export async function duplicateTask(
  taskId: string,
  data: {
    title: string;
    project_id?: string;
    copyComments?: boolean;
    copyAttachments?: boolean;
  }
): Promise<ApiResponse<Task>> {
  return await http.post(`/tasks/${taskId}/duplicate`, data);
}

/**
 * 获取任务历史记录
 * @param taskId 任务ID
 * @returns 历史记录列表
 */
export async function getTaskHistory(taskId: string): Promise<ApiResponse<any[]>> {
  return await http.get(`/tasks/${taskId}/history`);
}

/**
 * 更新任务进度
 * @param taskId 任务ID
 * @param progress 进度百分比
 * @returns 更新结果
 */
export async function updateTaskProgress(taskId: string, progress: number): Promise<ApiResponse<Task>> {
  return await http.put(`/tasks/${taskId}/progress`, { progress });
}

// 任务API对象
export const tasksApi = {
  getTasks,
  getTasksPagination,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  batchDeleteTasks,
  getTaskStatistics,
  getMyTasks,
  getRecentTasks,
  updateTaskStatus,
  getTaskComments,
  addTaskComment,
  updateTaskComment,
  deleteTaskComment,
  getTaskAttachments,
  uploadTaskAttachment,
  deleteTaskAttachment,
  getTaskWatchers,
  addTaskWatcher,
  removeTaskWatcher,
  batchUpdateTaskStatus,
  batchAssignTasks,
  duplicateTask,
  getTaskHistory,
  updateTaskProgress
};

export default tasksApi;