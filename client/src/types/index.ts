/**
 * 类型定义索引文件
 * 统一导出所有类型
 */

// 导出用户相关类型
export * from './user';

// 导出项目相关类型
export * from './project';

// 导出任务相关类型
export * from './task';

// 导出组织相关类型
export * from './organization';

// 导出仪表盘相关类型
export * from './dashboard';

// 导出缺陷相关类型
export * from './defect';

// 导出设置相关类型
export * from './settings';

// 导出职位相关类型
export * from './position';

// 导出权限相关类型
export type { 
  Permission, 
  PermissionType, 
  PermissionAction, 
  PermissionStatus, 
  PermissionModule,
  PermissionSearchParams,
  PermissionFormData,
  PermissionTreeNode,
  PermissionStatistics,
  UserEffectivePermissions,
  PermissionAuditLog
} from './permission';

export type { Role, RoleInheritance, RoleLevel, RoleType, RoleStatus } from './permission';

// 导出通用类型
export * from './common';

declare global {
  interface Window {
    __STORE__?: {
      state: {
        token?: string
      }
      commit: (mutation: string, payload?: any) => void
    }
  }
}
