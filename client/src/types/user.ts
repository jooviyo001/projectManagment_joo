/**
 * 用户相关类型定义
 */

/**
 * 用户基本信息
 */
export interface User {
  id: string;  // 后端返回的是字符串ID
  username: string;
  email: string;
  name: string;
  avatar?: string;
  role: 'super_admin' | 'admin' | 'manager' | 'member' | 'user' | 'guest';
  status?: 'active' | 'inactive' | 'pending';  // 用户状态（可选）
  department_name?: string;
  department_id?: string;  // 组织ID字段
  organization_name?: string;
  organization_id?: string;  // 组织ID字段
  phone?: string;
  position?: string;  // 职位字段
  position_id?: string;  // 职位ID字段
  description?: string;  // 用户描述信息
  is_active: boolean;
  is_verified: boolean;
  last_login?: string;  // 最后登录时间
  created_at: string;  // 后端字段名
  updated_at: string;  // 后端字段名
  deleted?: boolean;  // 删除标记字段
  
  // 角色管理相关字段
  roles?: Array<{
    id: string;
    name: string;
    code: string;
    permissions?: Array<{
      id: string;
      name: string;
      code: string;
    }>;
  }>;
  permissions?: Array<{
    id: string;
    name: string;
    code: string;
  }>;
  isSuperAdmin?: boolean;  // 超级管理员标识
}

/**
 * 用户表单数据
 */
export interface UserForm {
  username: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin' | 'manager' | 'member' | 'user' | 'guest';
  department?: string;
  phone?: string;
  position?: string;  // 职位字段
  password?: string;
  department_id?: string;
  status?: 'active' | 'inactive';  // 账户状态字段
  newPassword?: string;  // 新密码字段（编辑时使用）
  confirmPassword?: string;  // 确认密码字段（编辑时使用）
}

/**
 * 登录表单数据
 */
export interface LoginForm {
  username: string;
  password: string;
  remember?: boolean;
}

/**
 * 用户权限
 */
export type UserPermission = 
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'personnel'
  | 'organization'
  | 'settings';

/**
 * 用户角色
 */
export type UserRole = 'super_admin' | 'admin' | 'manager' | 'member' | 'user' | 'guest';