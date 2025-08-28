/**
 * 用户管理API服务
 * 基于OpenAPI规范优化的用户管理接口
 */
import { http } from '@/utils/http';
import type { ApiResponse, PaginationResult, PaginationQuery } from '@/types/common';

/**
 * 用户对象
 */
export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  avatar?: string;
  role: 'super_admin' | 'admin' | 'manager' | 'member' | 'user' | 'guest';
  status?: 'active' | 'inactive' | 'pending';
  phone?: string;
  department?: string;
  position?: string;
  is_active: boolean;
  is_verified: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
  department_id?: string;
  deleted?: boolean;
  
  // 为了兼容性，保留前端使用的字段名
  full_name?: string;
  lastLoginAt?: string;
}

/**
 * 创建用户请求
 */
export interface CreateUserRequest {
  username: string;
  email: string;
  name: string;
  password: string;
  role: User['role'];
  phone?: string;
  department?: string;
  position?: string;
  department_id?: string;
}

/**
 * 更新用户请求
 */
export interface UpdateUserRequest {
  email?: string;
  name?: string;
  role?: User['role'];
  status?: User['status'];
  phone?: string;
  department?: string;
  position?: string;
  avatar?: string;
  department_id?: string;
  is_active?: boolean;
}

/**
 * 用户查询参数接口
 */
export interface UserListParams {
  role?: User['role'];
  status?: User['status'];
  page?: number;
  limit?: number;
  keyword?: string;
  department?: string;
  position?: string;
  created_atStart?: string;
  created_atEnd?: string;
}

/**
 * 用户过滤条件 (保持向后兼容)
 */
export interface UserFilter {
  keyword?: string;
  role?: User['role'];
  status?: User['status'];
  department?: string;
  position?: string;
  created_atStart?: string;
  created_atEnd?: string;
}

/**
 * 用户分页查询参数接口
 * 组合分页参数和用户特定的过滤条件
 */
export interface UserPaginationQuery extends PaginationQuery {
  keyword?: string;
  role?: User['role'];
  status?: User['status'];
  department_name?: string;
  position?: string;
  created_atStart?: string;
  created_atEnd?: string;
}

/**
 * 获取用户列表 - 兼容旧版本
 * @param params 查询参数
 * @returns 用户列表
 */
export async function getUsers(params?: UserListParams): Promise<ApiResponse<User[]>> {
  try {
    const response = await getUsersPagination(params);
    // console.log('getUsersPagination 原始响应:', response);
    
    // 处理后端返回的数据格式
    if (response && response.data && response.data.records) {
      // 检查响应是否成功 (code为"200"字符串或200数字)
      const responseCode = (response as any).code;
      const isSuccess = responseCode === "200" || responseCode === 200;
      
      return {
        code: typeof responseCode === 'string' ? parseInt(responseCode) : responseCode,
        success: isSuccess,
        message: response.message || '获取用户列表成功',
        // 将分页数据中的records转换为数组类型
        data: Array.isArray(response.data.records) ? response.data.records : []
      };
    }
    
    // 如果响应格式不正确，返回空数组
    return {
      code: 500,
      success: false,
      message: '用户数据格式错误',
      data: []
    };
  } catch (error) {
    console.error('获取用户列表失败:', error);
    return {
      code: 500,
      success: false,
      message: '获取用户列表失败',
      data: []
    };
  }
}

/**
 * 获取用户列表 - 优化版本
 * 支持标准查询参数格式: /api/v1/users/list?role=admin&page=1
 * @param params 查询参数
 * @returns 用户列表
 */
export async function getUsersPagination(params?: UserListParams): Promise<ApiResponse<PaginationResult<User>>> {
  // 构建标准化的查询参数
  const queryParams: UserPaginationQuery = {
    page: params?.page || 1,
    limit: params?.limit || 100,
    keyword: params?.keyword,
    role: params?.role,
    status: params?.status,
    department_name: params?.department,
    position: params?.position,
    created_atStart: params?.created_atStart,
    created_atEnd: params?.created_atEnd,
  };

  // 将查询参数转换为字符串键值对，过滤掉空值和undefined
  const stringParams = Object.entries(queryParams).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      acc[key] = String(value);
    }
    return acc;
  }, {} as Record<string, string>);

  return await http.get(`/users/page?${new URLSearchParams(stringParams).toString()}`);
}

/**
 * 用户统计数据
 */
export interface UserStatistics {
  total: number;
  active: number;
  inactive: number;
  pending: number;
  byRole: Record<User['role'], number>;
  byDepartment: Record<string, number>;
}

/**
 * 获取用户详情
 * @param id 用户ID
 * @returns 用户详情
 */
export async function getUserById(id: string): Promise<ApiResponse<User>> {
  return await http.get(`/users/${id}`);
}


/**
 * 职位对象接口
 */
export interface Position {
  id: string;
  name: string;
  code: string;
  department_id?: string;
  department_name?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * 获取所有职位
 * @returns 职位列表
 */
export async function getAllPositions(): Promise<ApiResponse<Position[]>> {
  return await http.get('/users/positions');
}


/**
 * 创建用户
 * @param data 用户数据
 * @returns 创建结果
 */
export async function createUser(data: CreateUserRequest): Promise<ApiResponse<User>> {
  return await http.post('/users/create', data);
}

/**
 * 更新用户
 * @param id 用户ID
 * @param data 更新数据
 * @returns 更新结果
 */
export async function updateUser(id: string, data: UpdateUserRequest): Promise<ApiResponse<User>> {
  return await http.put(`/users/${id}`, data);
}

/**
 * 删除用户
 * @param id 用户ID
 * @returns 删除结果
 */
export async function deleteUser(id: string): Promise<ApiResponse<null>> {
  return await http.delete(`/users/${id}`);
}

/**
 * 批量删除用户
 * @param ids 用户ID数组
 * @returns 删除结果
 */
export async function batchDeleteUsers(ids: string[]): Promise<ApiResponse<null>> {
  return await http.post('/users/batch-delete', { ids });
}

/**
 * 重置用户密码
 * @param id 用户ID
 * @param newPassword 新密码
 * @returns 重置结果
 */
export async function resetUserPassword(id: string, newPassword: string): Promise<ApiResponse<null>> {
  return await http.put(`/users/${id}/reset-password`, { password: newPassword });
}

/**
 * 启用/禁用用户
 * @param id 用户ID
 * @param status 用户状态
 * @returns 更新结果
 */
export async function updateUserStatus(id: string, status: User['status']): Promise<ApiResponse<User>> {
  return await http.put(`/users/${id}/status`, { status });
}

/**
 * 获取用户统计数据
 * @returns 用户统计数据
 */
export async function getUserStatistics(): Promise<ApiResponse<UserStatistics>> {
  return await http.get('/users/statistics');
}

/**
 * 上传用户头像
 * @param id 用户ID
 * @param file 头像文件
 * @returns 上传结果
 */
export async function uploadUserAvatar(id: string, file: File): Promise<ApiResponse<{ avatar: string }>> {
  const formData = new FormData();
  formData.append('avatar', file);
  
  return await http.post(`/users/${id}/avatar`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

/**
 * 获取用户权限
 * @param id 用户ID
 * @returns 用户权限列表
 */
export async function getUserPermissions(id: string): Promise<ApiResponse<string[]>> {
  return await http.get(`/users/${id}/permissions`);
}

/**
 * 更新用户权限
 * @param id 用户ID
 * @param permissions 权限列表
 * @returns 更新结果
 */
export async function updateUserPermissions(id: string, permissions: string[]): Promise<ApiResponse<null>> {
  return await http.put(`/users/${id}/permissions`, { permissions });
}

// 用户API对象
export const usersApi = {
  getUsers,
  getUsersPagination,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  batchDeleteUsers,
  resetUserPassword,
  updateUserStatus,
  getUserStatistics,
  uploadUserAvatar,
  getUserPermissions,
  updateUserPermissions
};

export default usersApi;