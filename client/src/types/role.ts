/**
 * 角色管理相关类型定义
 * 从权限系统中导出角色相关类型
 */

// 从权限类型文件中重新导出角色相关类型
export {
  Role,
  RoleStatus,
  RoleType,
  RoleLevel,
  RoleInheritance,
  UserRole,
  RoleFormData,
  RoleSearchParams,
  RoleListResponse,
  RoleBatchOperationParams,
  RoleEffectivenessReport,
  SYSTEM_ROLES
} from './permission';

// 角色相关的常量和配置
export const ROLE_STATUS_OPTIONS = [
  { label: '激活', value: 'active' },
  { label: '禁用', value: 'inactive' }
];

export const ROLE_TYPE_OPTIONS = [
  { label: '系统角色', value: 'system' },
  { label: '自定义角色', value: 'custom' }
];

export const ROLE_LEVEL_OPTIONS = [
  { label: '超级管理员', value: 'super_admin' },
  { label: '系统管理员', value: 'admin' },
  { label: '团队管理者', value: 'manager' },
  { label: '普通成员', value: 'member' },
  { label: '注册用户', value: 'user' },
  { label: '访客用户', value: 'guest' }
];

// 角色验证规则
export const ROLE_VALIDATION_RULES = {
  CODE_PATTERN: /^[A-Z_]+$/,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 50,
  DESCRIPTION_MAX_LENGTH: 200
} as const;

// 默认角色配置
export const DEFAULT_ROLE_CONFIG = {
  priority: 100,
  is_default: false,
  is_system: false,
  status: 'active' as const
};