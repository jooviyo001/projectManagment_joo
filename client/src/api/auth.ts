/**
 * 认证API服务
 * 基于OpenAPI规范优化的认证接口
 */
import { http } from '@/utils/http';
import type { ApiResponse } from '@/types/common';

/**
 * 登录请求参数
 */
export interface LoginRequest {
  username: string;
  password: string;
}

/**
 * 用户信息接口
 */
export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  phone?: string;
  department?: string;
  position?: string;
  avatar?: string;
  role: 'admin' | 'manager' | 'member' | 'user';
  status?: 'active' | 'inactive' | 'pending';
  is_active: boolean;
  is_verified: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
  department_id?: string;
  deleted?: boolean;
}

/**
 * 登录响应数据
 */
export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
  permissions?: string[];
}

/**
 * 注册请求参数 - 注册功能已隐藏，后期需要时可重新启用
 */
// export interface RegisterRequest {
//   username: string;
//   password: string;
//   email: string;
//   name: string;
// }

/**
 * 用户登录
 * @param data 登录数据
 * @returns 登录响应
 */
export async function login(data: LoginRequest): Promise<ApiResponse<LoginResponse>> {
  return await http.post('/auth/login', data);
}

/**
 * 用户注册 - 注册功能已隐藏，后期需要时可重新启用
 * @param data 注册数据
 * @returns 注册响应
 */
// export async function register(data: RegisterRequest): Promise<ApiResponse<LoginResponse>> {
//   return await http.post('/auth/register', data);
// }

/**
 * 用户登出
 * @returns 登出响应
 */
export async function logout(): Promise<ApiResponse<null>> {
  return await http.post('/auth/logout');
}

/**
 * 刷新Token
 * @returns 新的Token信息
 */
export async function refreshToken(): Promise<ApiResponse<{ token: string }>> {
  return await http.post('/auth/refresh-token');
}

/**
 * 获取当前用户信息
 * @returns 用户信息
 */
export async function getCurrentUser(): Promise<ApiResponse<LoginResponse['user']>> {
  return await http.get('/auth/me');
}

/**
 * 修改密码
 * @param data 密码修改数据
 * @returns 修改结果
 */
export async function changePassword(data: {
  currentPassword: string;
  newPassword: string;
}): Promise<ApiResponse<null>> {
  return await http.put('/auth/change-password', data);
}

/**
 * 更新用户资料
 * @param data 用户资料数据
 * @returns 更新结果
 */
export async function updateProfile(data: Partial<User>): Promise<ApiResponse<User>> {
  return await http.put('/auth/profile', data);
}

/**
 * 忘记密码 - 功能已隐藏，后期需要时可重新启用
 * @param email 邮箱地址
 * @returns 发送结果
 */
// export async function forgotPassword(email: string): Promise<ApiResponse<null>> {
//   return await http.post('/auth/forgot-password', { email });
// }

/**
 * 重置密码
 * @param data 重置密码数据
 * @returns 重置结果
 */
export async function resetPassword(data: {
  token: string;
  password: string;
}): Promise<ApiResponse<null>> {
  return await http.post('/auth/reset-password', data);
}

// 认证API对象
export const authApi = {
  login,
  // register, // 注册功能已隐藏
  logout,
  refreshToken,
  getCurrentUser,
  changePassword,
  updateProfile,
  // forgotPassword, // 忘记密码功能已隐藏
  resetPassword
};

export default authApi;