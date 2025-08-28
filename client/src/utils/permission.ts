/**
 * 权限工具函数
 * 提供权限管理相关的工具函数
 */
import { hasPermission, hasAnyPermission, hasAllPermissions } from './auth';

/**
 * 项目权限常量
 */
export const PROJECT_PERMISSIONS = {
  VIEW: 'project:view',
  MANAGE: 'project:manage',
  CREATE: 'project:create',
  EDIT: 'project:edit',
  DELETE: 'project:delete'
};

/**
 * 用户权限常量
 */
export const USER_PERMISSIONS = {
  VIEW: 'user:view',
  MANAGE: 'user:manage',
  CREATE: 'user:create',
  EDIT: 'user:edit',
  DELETE: 'user:delete'
};

/**
 * 检查用户是否有项目管理权限
 * @returns 是否有项目管理权限
 */
export const hasProjectManagePermission = (): boolean => {
  return hasPermission(PROJECT_PERMISSIONS.MANAGE);
};

/**
 * 检查用户是否有项目查看权限
 * @returns 是否有项目查看权限
 */
export const hasProjectViewPermission = (): boolean => {
  return hasAnyPermission([PROJECT_PERMISSIONS.VIEW, PROJECT_PERMISSIONS.MANAGE]);
};

/**
 * 检查用户是否有用户管理权限
 * @returns 是否有用户管理权限
 */
export const hasUserManagePermission = (): boolean => {
  return hasPermission(USER_PERMISSIONS.MANAGE);
};

/**
 * 检查用户是否有用户查看权限
 * @returns 是否有用户查看权限
 */
export const hasUserViewPermission = (): boolean => {
  return hasAnyPermission([USER_PERMISSIONS.VIEW, USER_PERMISSIONS.MANAGE]);
};

/**
 * 权限管理钩子函数
 * 提供权限检查相关的方法
 */
export const usePermission = () => {
  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasProjectManagePermission,
    hasProjectViewPermission,
    hasUserManagePermission,
    hasUserViewPermission
  };
};