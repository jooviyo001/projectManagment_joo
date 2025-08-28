/**
 * 项目工具函数
 * 提供项目管理相关的工具函数
 */
import { showSuccess as showOperationSuccess } from './toast';
import { hasPermission, hasAnyPermission, hasAllPermissions } from './auth';
import { PROJECT_PERMISSIONS } from './permission';
import type { Project, ProjectForm } from '@/types/project';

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
 * 检查用户是否有项目编辑权限
 * @param project 项目对象
 * @returns 是否有项目编辑权限
 */
export const canEditProject = (project: Project): boolean => {
  // 项目管理员或者项目创建者可以编辑项目
  return hasPermission('project:manage') || 
         (project.ownerId === getUserId());
};

/**
 * 获取当前用户ID
 * @returns 用户ID
 */
export const getUserId = (): string | number | null => {
  const user = getUser();
  return user ? user.id : null;
};

/**
 * 获取当前用户信息
 * @returns 用户信息
 */
export const getUser = (): any => {
  // 从auth.ts导入getUser函数
  return import('./auth').then(module => module.getUser());
};

// showOperationSuccess已经从toast.ts导入并重命名

/**
 * 格式化项目表单数据
 * @param form 表单数据
 * @returns 格式化后的表单数据
 */
export const formatProjectForm = (form: ProjectForm): ProjectForm => {
  return {
    ...form,
    // 确保memberIds是数组
    memberIds: Array.isArray(form.memberIds) ? form.memberIds : []
  };
};