/**
 * 项目权限工具函数
 * 提供项目权限相关的工具函数
 */
import { hasPermission, getUser } from './auth';
import { PROJECT_PERMISSIONS } from './permission';
import type { Project } from '@/types/project';

/**
 * 检查用户是否有创建项目的权限
 * @returns 是否有创建项目权限
 */
export const canCreateProject = (): boolean => {
  return hasPermission(PROJECT_PERMISSIONS.CREATE) || hasPermission(PROJECT_PERMISSIONS.MANAGE);
};

/**
 * 检查用户是否有编辑项目的权限
 * @param project 项目对象
 * @returns 是否有编辑项目权限
 */
export const canEditProject = (project: Project): boolean => {
  const user = getUser();
  // 项目管理员、全局管理员或者项目创建者可以编辑项目
  return !!(hasPermission(PROJECT_PERMISSIONS.EDIT) || 
         hasPermission(PROJECT_PERMISSIONS.MANAGE) || 
         (user && project.ownerId === user.id));
};

/**
 * 检查用户是否有删除项目的权限
 * @param project 项目对象
 * @returns 是否有删除项目权限
 */
export const canDeleteProject = (project: Project): boolean => {
  const user = getUser();
  // 只有全局管理员或者项目创建者可以删除项目
  return !!(hasPermission(PROJECT_PERMISSIONS.DELETE) || 
         hasPermission(PROJECT_PERMISSIONS.MANAGE) || 
         (user && project.ownerId === user.id));
};

/**
 * 检查用户是否有激活项目的权限
 * @param project 项目对象
 * @returns 是否有激活项目权限
 */
export const canActivateProject = (project: Project): boolean => {
  return canEditProject(project);
};

/**
 * 过滤项目经理列表
 * 只有SUPER_ADMIN、ADMIN和MANAGER角色的用户可以被选为项目负责人
 * @param users 用户列表
 * @returns 过滤后的项目经理列表
 */
export const filterProjectManagers = (users: any[]): any[] => {
  return users.filter(user => 
    user.role === 'super_admin' || 
    user.role === 'admin' || 
    user.role === 'manager' || 
    user.userType === 'admin' || 
    user.userType === 'manager'
  );
};

/**
 * 过滤团队成员列表
 * @param users 用户列表
 * @returns 过滤后的团队成员列表
 */
export const filterTeamMembers = (users: any[]): any[] => {
  return users;
};