/**
 * 组织管理API服务
 * 基于OpenAPI规范优化的组织管理接口
 */
import { http } from '@/utils/http';
import type { ApiResponse, PaginationResult, PaginationQuery } from '@/types/common';

/**
 * 组织类型枚举
 */
export type OrganizationType = 'company' | 'department' | 'team' | 'group';

/**
 * 组织状态枚举
 */
export type OrganizationStatus = 'active' | 'inactive' | 'archived';

/**
 * 组织对象
 */
export interface Organization {
  id: string;
  name: string;
  code: string;
  type: OrganizationType;
  status: OrganizationStatus;
  description?: string;
  parent_id?: string;
  parent_name?: string;
  level: number;
  path: string;
  manager_id?: string;
  manager_name?: string;
  member_count: number;
  child_count: number;
  sort?: number;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  created_at: string;
  updated_at: string;
}

/**
 * 组织树节点
 */
export interface OrganizationTreeNode {
  id: string;
  name: string;
  code: string;
  type: OrganizationType;
  status: OrganizationStatus;
  parent_id?: string;
  level: number;
  member_count: number;
  children?: OrganizationTreeNode[];
}

/**
 * 组织成员
 */
export interface OrganizationMember {
  id: string;
  department_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_avatar?: string;
  position?: string;
  role: 'manager' | 'member';
  joined_at: string;
}

/**
 * 创建组织请求
 */
export interface CreateOrganizationRequest {
  name: string;
  code: string;
  type: OrganizationType;
  description?: string;
  parent_id?: string;
  manager_id?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  sort?: number;
  establishedDate?: string;
  legalRepresentative?: string;
  businessLicense?: string;
  taxNumber?: string;
  bankAccount?: string;
  bankName?: string;
}

/**
 * 更新组织请求
 */
export interface UpdateOrganizationRequest {
  name?: string;
  code?: string;
  type?: OrganizationType;
  parent_id?: string;
  status?: OrganizationStatus;
  description?: string;
  manager_id?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  sort?: number;
  establishedDate?: string;
  legalRepresentative?: string;
  businessLicense?: string;
  taxNumber?: string;
  bankAccount?: string;
  bankName?: string;
}

/**
 * 组织过滤条件
 */
export interface OrganizationFilter {
  page?: number;
  limit?: number;
  keyword?: string;
  type?: OrganizationType;
  status?: OrganizationStatus;
  parent_id?: string;
  manager_id?: string;
  level?: number;
}

/**
 * 组织统计数据
 */
export interface OrganizationStatistics {
  total: number;
  byType: Record<OrganizationType, number>;
  byStatus: Record<OrganizationStatus, number>;
  totalMembers: number;
  averageMembersPerOrg: number;
  maxLevel: number;
}

/**
 * 获取组织列表
 * @param params 查询参数
 * @returns 组织列表
 */
export async function getOrganizations(params?: OrganizationFilter): Promise<ApiResponse<Organization[]>> {
  const queryParams = params ? Object.entries(params)
    .filter(([_, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => [k, String(v)]) : [];
  const queryString = queryParams.length > 0 ? '?' + new URLSearchParams(queryParams).toString() : '';
  return await http.get('/organizations/list' + queryString);

}

/**
 * 获取组织分页数据
 * @param params 分页查询参数
 * @returns 组织分页数据
 */
export async function getOrganizationsPagination(
  params: PaginationQuery & OrganizationFilter
): Promise<ApiResponse<PaginationResult<Organization>>> {
  const queryParams = Object.entries(params)
    .filter(([_, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => [k, String(v)]);
  const queryString = queryParams.length > 0 ? '?' + new URLSearchParams(queryParams).toString() : '';
  const page = params.page || 1;
  const limit = params.limit || 10;
  return await http.get('/organizations/page?page=' + page + '&limit=' + limit + queryString, { params });
}

/**
 * 获取组织树
 * @param params 查询参数
 * @returns 组织树数据
 */
export async function getOrganizationTree(params?: {
  rootId?: string;
  maxLevel?: number;
  includeInactive?: boolean;
}): Promise<ApiResponse<OrganizationTreeNode[]>> {
  return await http.get('/organizations/tree', { params });
}

/**
 * 获取组织详情
 * @param id 组织ID
 * @returns 组织详情
 */
export async function getOrganizationById(id: string): Promise<ApiResponse<Organization>> {
  return await http.get(`/organizations/${id}`);
}

/**
 * 创建组织
 * @param data 组织数据
 * @returns 创建结果
 */
export async function createOrganization(data: CreateOrganizationRequest): Promise<ApiResponse<Organization>> {
  return await http.post('/organizations/create', data);
}

/**
 * 更新组织
 * @param id 组织ID
 * @param data 更新数据
 * @returns 更新结果
 */
export async function updateOrganization(id: string, data: UpdateOrganizationRequest): Promise<ApiResponse<Organization>> {
  return await http.put(`/organizations/update/${id}`, data);
}

/**
 * 删除组织
 * @param id 组织ID
 * @returns 删除结果
 */
export async function deleteOrganization(id: string): Promise<ApiResponse<null>> {
  return await http.delete(`/organizations/delete/${id}`);
}

/**
 * 批量删除组织
 * @param ids 组织ID数组
 * @returns 删除结果
 */
export async function batchDeleteOrganizations(ids: string[]): Promise<ApiResponse<null>> {
  return await http.post('/organizations/batch-delete', { ids });
}

/**
 * 批量更新组织状态
 * @param ids 组织ID数组
 * @param status 目标状态
 * @returns 更新结果
 */
export async function batchUpdateOrganizationStatus(
  ids: string[], 
  status: OrganizationStatus
): Promise<ApiResponse<null>> {
  return await http.post('/organizations/batch-update-status', { ids, status });
}

/**
 * 获取组织成员列表
 * @param department_id 组织ID
 * @param params 查询参数
 * @returns 组织成员列表
 */
export async function getOrganizationMembers(
  department_id: string,
  params?: {
    role?: OrganizationMember['role'];
    keyword?: string;
  }
): Promise<ApiResponse<OrganizationMember[]>> {
  return await http.get(`/organizations/${department_id}/members`, { params });
}

/**
 * 添加组织成员
 * @param department_id 组织ID
 * @param data 成员数据
 * @returns 添加结果
 */
export async function addOrganizationMember(
  department_id: string,
  data: {
    userId: string;
    position?: string;
    role: OrganizationMember['role'];
  }
): Promise<ApiResponse<OrganizationMember>> {
  return await http.post(`/organizations/${department_id}/members`, data);
}

/**
 * 更新组织成员
 * @param department_id 组织ID
 * @param memberId 成员ID
 * @param data 更新数据
 * @returns 更新结果
 */
export async function updateOrganizationMember(
  department_id: string,
  memberId: string,
  data: {
    position?: string;
    role?: OrganizationMember['role'];
  }
): Promise<ApiResponse<OrganizationMember>> {
  return await http.put(`/organizations/${department_id}/members/${memberId}`, data);
}

/**
 * 移除组织成员
 * @param department_id 组织ID
 * @param memberId 成员ID
 * @returns 移除结果
 */
export async function removeOrganizationMember(department_id: string, memberId: string): Promise<ApiResponse<null>> {
  return await http.delete(`/organizations/${department_id}/members/${memberId}`);
}

/**
 * 移动组织
 * @param id 组织ID
 * @param newParentId 新父组织ID
 * @returns 移动结果
 */
export async function moveOrganization(id: string, newParentId?: string): Promise<ApiResponse<Organization>> {
  return await http.put(`/organizations/${id}/move`, { parentId: newParentId });
}

/**
 * 获取组织统计数据
 * @param params 统计参数
 * @returns 组织统计数据
 */
export async function getOrganizationStatistics(params?: {
  parentId?: string;
  includeChildren?: boolean;
}): Promise<ApiResponse<OrganizationStatistics>> {
  return await http.get('/organizations/statistics', { params });
}

/**
 * 获取用户所属组织
 * @param userId 用户ID
 * @returns 用户所属组织列表
 */
export async function getUserOrganizations(userId: string): Promise<ApiResponse<Organization[]>> {
  return await http.get(`/organizations/user/${userId}`);
}

/**
 * 获取组织路径
 * @param id 组织ID
 * @returns 组织路径
 */
export async function getOrganizationPath(id: string): Promise<ApiResponse<Organization[]>> {
  return await http.get(`/organizations/${id}/path`);
}

/**
 * 获取子组织列表
 * @param parentId 父组织ID
 * @param params 查询参数
 * @returns 子组织列表
 */
export async function getChildOrganizations(
  parentId: string,
  params?: {
    recursive?: boolean;
    includeInactive?: boolean;
  }
): Promise<ApiResponse<Organization[]>> {
  return await http.get(`/organizations/${parentId}/children`, { params });
}

// 组织API对象
export const organizationsApi = {
  getOrganizations,
  getOrganizationsPagination,
  getOrganizationTree,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  batchDeleteOrganizations,
  batchUpdateOrganizationStatus,
  getOrganizationMembers,
  addOrganizationMember,
  updateOrganizationMember,
  removeOrganizationMember,
  moveOrganization,
  getOrganizationStatistics,
  getUserOrganizations,
  getOrganizationPath,
  getChildOrganizations
};

export default organizationsApi;