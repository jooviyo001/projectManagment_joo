/**
 * 项目管理API服务
 * 基于OpenAPI规范优化的项目管理接口
 */
import { http } from '@/utils/http';
import type { ApiResponse, PaginationResult, PaginationQuery } from '@/types/common';
import type { User } from '@/types/user';

// 导入项目相关类型，避免重复定义
import type { ProjectStatus, Priority as ProjectPriority } from '@/types/project';

/**
 * 项目成员角色枚举
 */
export type ProjectMemberRole = 'super_admin' | 'admin' | 'manager' | 'member' | 'user' | 'guest';

/**
 * 项目对象
 */
export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  start_date?: string;
  end_date?: string;
  budget?: number; // 工时预算（小时）
  progress: number;
  owner_id: string;
  owner_name: string;
  department_id?: string;
  department?: string;
  member_count: number;
  task_count: number;
  completed_task_count: number;
  tags: string[];
  manager?: User; // 前端填充的项目经理信息
  members?: User[]; // 前端填充的团队成员信息
  created_at: string;
  updated_at: string;
}

/**
 * 简化的项目对象（仅包含ID和名称）
 */
export interface SimpleProject {
  id: string;
  name: string;
  // 移除其他属性，只保留ID和名称
}

/**
 * 项目成员
 */
export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_avatar?: string;
  role: ProjectMemberRole;
  joined_at: string;
}

/**
 * 创建项目请求
 */
export interface CreateProjectRequest {
  name: string;
  description?: string;
  priority: ProjectPriority;
  start_date?: string; // 后端期望的字段名
  end_date?: string; // 后端期望的字段名
  budget?: number; // 工时预算（小时）
  manager_id?: string; // 后端期望的字段名
  department_id?: string; // 后端期望的字段名
  tags?: string[];
  is_archived?: boolean; // 后端期望的字段名
}

/**
 * 更新项目请求
 */
export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  start_date?: string; // 后端期望的字段名
  end_date?: string; // 后端期望的字段名
  budget?: number; // 工时预算（小时）
  manager_id?: string; // 后端期望的字段名
  member_ids?: string[]; // 后端期望的字段名
  department_id?: string; // 后端期望的字段名
  tags?: string[];
  is_archived?: boolean; // 后端期望的字段名
}

/**
 * 项目过滤条件
 */
export interface ProjectFilter {
  keyword?: string;
  limit?: number;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  owner_id?: string;
  department_id?: string;
  member_id?: string;
  is_archived?: boolean;
  tags?: string[];
  start_date_from?: string;
  start_date_to?: string;
  end_date_from?: string;
  end_date_to?: string;
}

/**
 * 项目统计数据
 */
export interface ProjectStatistics {
  total: number;
  byStatus: Record<ProjectStatus, number>;
  byPriority: Record<ProjectPriority, number>;
  totalBudget: number;
  averageProgress: number;
  overdueTasks: number;
  completedThisMonth: number;
}

/**
 * 获取项目列表
 * @param params 查询参数
 * @returns 项目列表（简化版，只包含ID和名称）
 */
export async function getProjects(params?: ProjectFilter): Promise<ApiResponse<SimpleProject[]>> {
  return await http.get('/projects/list', params);
}

/**
 * 获取项目分页数据（项目模块使用）
 * @param params 分页查询参数（page/limit 与筛选条件）
 * @returns 分页数据（records/total/page/size）
 */
export async function getProjectsPagination(
  params: PaginationQuery & ProjectFilter
): Promise<{ records: Project[]; total: number; page: number; size: number }> {
  // 将 limit 映射到后端的 size
  const { limit, ...rest } = params;
  return await http.get('/projects/page', { ...rest, size: limit });
}

/**
 * 获取项目详情
 * @param id 项目ID
 * @returns 项目详情
 */
export async function getProjectById(id: string): Promise<ApiResponse<Project>> {
  return await http.get(`/projects/${id}`);
}

/**
 * 创建项目
 * @param data 项目数据
 * @returns 创建结果
 */
export async function createProject(data: CreateProjectRequest): Promise<ApiResponse<Project>> {
  return await http.post('/projects/create', data);

}

/**
 * 更新项目
 * @param id 项目ID
 * @param data 更新数据
 * @returns 更新结果
 */
export async function updateProject(id: string, data: UpdateProjectRequest): Promise<ApiResponse<Project>> {
  return await http.put(`/projects/${id}/update`, data);
}

/**
 * 删除项目
 * @param id 项目ID
 * @returns 删除结果
 */
export async function deleteProject(id: string): Promise<ApiResponse<null>> {
  return await http.delete(`/projects/${id}/delete`);
}

/**
 * 批量删除项目
 * @param ids 项目ID数组
 * @returns 删除结果
 */
export async function batchDeleteProjects(ids: string[]): Promise<ApiResponse<null>> {
  return await http.post('/projects/batch-delete', { ids });
}

/**
 * 获取项目成员列表
 * @param project_id 项目ID
 * @returns 项目成员列表
 */
export async function getProjectMembers(project_id: string): Promise<ApiResponse<ProjectMember[]>> {
  return await http.get(`/projects/${project_id}/members`);
}

/**
 * 添加项目成员
 * @param project_id 项目ID
 * @param data 成员数据
 * @returns 添加结果
 */
export async function addProjectMember(
  project_id: string,
  data: { userId: string; role: ProjectMemberRole }
): Promise<ApiResponse<ProjectMember>> {
  return await http.post(`/projects/${project_id}/members`, data);
}

/**
 * 更新项目成员角色
 * @param project_id 项目ID
 * @param memberId 成员ID
 * @param role 新角色
 * @returns 更新结果
 */
export async function updateProjectMemberRole(
  project_id: string,
  memberId: string,
  role: ProjectMemberRole
): Promise<ApiResponse<ProjectMember>> {
  return await http.put(`/projects/${project_id}/members/${memberId}`, { role });
}

/**
 * 移除项目成员
 * @param project_id 项目ID
 * @param memberId 成员ID
 * @returns 移除结果
 */
export async function removeProjectMember(project_id: string, memberId: string): Promise<ApiResponse<null>> {
  return await http.delete(`/projects/${project_id}/members/${memberId}`);
}

/**
 * 获取项目统计数据
 * @param params 统计参数
 * @returns 项目统计数据
 */
export async function getProjectStatistics(params?: {
  departmentId?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<ApiResponse<ProjectStatistics>> {
  return await http.get('/projects/statistics', params);
}

/**
 * 更新项目状态
 * @param id 项目ID
 * @param status 项目状态
 * @returns 更新结果
 */
export async function updateProjectStatus(id: string, status: ProjectStatus): Promise<ApiResponse<Project>> {
  return await http.put(`/projects/${id}/status`, { status });
}

/**
 * 获取我的项目
 * @param params 查询参数
 * @returns 我的项目列表
 */
export async function getMyProjects(params?: {
  status?: ProjectStatus;
  role?: ProjectMemberRole;
}): Promise<ApiResponse<Project[]>> {
  return await http.get('/projects/my', params );
}

/**
 * 复制项目
 * @param id 项目ID
 * @param data 复制配置
 * @returns 复制结果
 */
export async function duplicateProject(
  id: string,
  data: {
    name: string;
    copyTasks?: boolean;
    copyMembers?: boolean;
  }
): Promise<ApiResponse<Project>> {
  return await http.post(`/projects/${id}/duplicate`, data);
}

/**
 * 归档项目
 * @param id 项目ID
 * @returns 归档结果
 */
export async function archiveProject(id: string): Promise<ApiResponse<Project>> {
  return await http.put(`/projects/${id}/archive`);
}

/**
 * 恢复项目
 * @param id 项目ID
 * @returns 恢复结果
 */
export async function restoreProject(id: string): Promise<ApiResponse<Project>> {
  return await http.put(`/projects/${id}/restore`);
}

// 项目API对象
export const projectsApi = {
  // 非分页：其他模块使用
  getProjects,
  // 分页：项目模块使用
  getProjectsPagination,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  batchDeleteProjects,
  getProjectMembers,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
  getProjectStatistics,
  updateProjectStatus,
  getMyProjects,
  duplicateProject,
  archiveProject,
  restoreProject
};

export default projectsApi;