// 权限管理系统 - 细粒度权限控制类型定义

// ==================== 基础权限类型 ====================

// 权限类型枚举
export enum PermissionType {
  PAGE = 'page',        // 页面访问权限
  BUTTON = 'button',    // 按钮操作权限
  FIELD = 'field',      // 字段访问权限
  API = 'api',          // API调用权限
  DATA = 'data'         // 数据访问权限
}

// 权限动作枚举
export enum PermissionAction {
  VIEW = 'view',        // 查看
  CREATE = 'create',    // 创建
  UPDATE = 'update',    // 更新
  DELETE = 'delete',    // 删除
  EXPORT = 'export',    // 导出
  IMPORT = 'import',    // 导入
  APPROVE = 'approve',  // 审批
  REJECT = 'reject',    // 拒绝
  ASSIGN = 'assign',    // 分配
  MANAGE = 'manage'     // 管理
}

// 权限状态枚举
export enum PermissionStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}

// 权限模块枚举
export enum PermissionModule {
  USER = 'user',
  ROLE = 'role',
  ORGANIZATION = 'organization',
  POSITION = 'position',
  PROJECT = 'project',
  TASK = 'task',
  DOCUMENT = 'document',
  DEFECT = 'defect',
  DASHBOARD = 'dashboard',
  SYSTEM = 'system',
  AUDIT = 'audit'
}

// ==================== 权限实体接口 ====================

// 权限基础接口
export interface Permission {
  id: string;
  name: string;
  code: string;
  description?: string;
  module: PermissionModule;
  resource: string;
  action: PermissionAction;
  type: PermissionType;
  parent_id?: string;
  level: number;
  sort_order: number;
  is_system: boolean;
  status: PermissionStatus;
  created_at: string;
  updated_at: string;
  creator_id?: string;
  updater_id?: string;
}

// 权限树节点接口
export interface PermissionTreeNode extends Permission {
  children?: PermissionTreeNode[];
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
}

// 扁平化权限接口
export interface FlatPermission {
  id: string;
  name: string;
  code: string;
  description?: string;
  module: PermissionModule;
  resource: string;
  action: PermissionAction;
  type: PermissionType;
  status: PermissionStatus;
  is_system: boolean;
  level: number;
  sort_order: number;
  parent_id?: string;
  created_at: string;
  updated_at: string;
}

// 权限分组接口
export interface PermissionGroup {
  module: PermissionModule;
  name: string;
  description?: string;
  permissions: Permission[];
  children?: PermissionGroup[];
}

// ==================== 角色权限接口 ====================

// 角色状态枚举
export enum RoleStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}

// 角色类型枚举
export enum RoleType {
  SYSTEM = 'system',
  CUSTOM = 'custom'
}

// 角色级别枚举
export enum RoleLevel {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  USER = 'user',
  GUEST = 'guest'
}

// 用户角色权限枚举定义
export enum UserRole {
  SUPER_ADMIN = 'super_admin',  // 超级管理员 - 拥有系统所有权限的最高级别账户
  ADMIN = 'admin',              // 系统管理员 - 具备系统配置和管理权限
  MANAGER = 'manager',          // 团队管理者 - 拥有指定团队的管理权限
  MEMBER = 'member',            // 普通成员 - 具备基础功能操作权限
  USER = 'user',                // 注册用户 - 仅限个人账户相关操作
  GUEST = 'guest'               // 访客用户 - 仅具备系统只读权限
}

// 角色接口
export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string;
  type: RoleType;
  level?: RoleLevel;
  is_system: boolean;
  is_default: boolean;
  priority: number;
  status: RoleStatus;
  organization_id?: string;
  permissions?: Permission[];
  permission_ids?: string[];
  user_count?: number;
  remark?: string;
  created_at: string;
  updated_at: string;
  creator_id?: string;
  updater_id?: string;
}

// 角色继承接口
export interface RoleInheritance {
  id: string;
  parent_role_id: string;
  child_role_id: string;
  inheritance_type: 'full' | 'partial';
  creator_id?: string;
  created_at: string;
}

// ==================== 用户权限接口 ====================

// 用户角色关联接口
export interface UserRoleAssignment {
  id: string;
  user_id: string;
  role_id: string;
  granted_by?: string;
  granted_at: string;
  expires_at?: string;
  is_active: boolean;
}

// 用户权限覆盖接口
export interface UserPermissionOverride {
  permissionName: any;
  id: string;
  user_id: string;
  permission_id: string;
  override_type: 'grant' | 'deny';
  reason?: string;
  granted_by?: string;
  granted_at: string;
  expires_at?: string;
  is_active: boolean;
}

// 用户有效权限接口
export interface UserEffectivePermissions {
  status: string;
  permissionOverrides: any;
  user_id: string;
  name: string;
  email: string;
  permissions: string[];
  roles: Role[];
  overrides: UserPermissionOverride[];
  computed_at: string;
  expires_at?: string;
}

// ==================== 权限验证接口 ====================

// 权限验证请求接口
export interface PermissionCheckRequest {
  user_id: string;
  permissions: string | string[];
  resource_id?: string;
  context?: Record<string, any>;
}

// 权限验证响应接口
export interface PermissionCheckResponse {
  user_id: string;
  permissions: Record<string, boolean>;
  computed_at: string;
}

// 权限验证结果接口
export interface PermissionValidationResult {
  hasPermission: boolean;
  missingPermissions: string[];
  grantedPermissions: string[];
  reason?: string;
}

// 权限验证请求接口
export interface PermissionValidationRequest {
  user_id: string;
  permission_codes: string[];
  resource_id?: string;
  context?: Record<string, any>;
}

// 权限验证响应接口
export interface PermissionValidationResponse {
  user_id: string;
  results: Record<string, PermissionValidationResult>;
  computed_at: string;
}

// 权限批量操作请求接口
export interface PermissionBatchRequest {
  permission_ids: string[];
  operation: 'activate' | 'deactivate' | 'delete';
  reason?: string;
}

// 权限统计信息接口
export interface PermissionStatistics {
  total_permissions: number;
  active_permissions: number;
  inactive_permissions: number;
  system_permissions: number;
  custom_permissions: number;
  permissions_by_module: Record<string, number>;
  permissions_by_type: Record<string, number>;
  most_used_permissions: Array<{
    permission_code: string;
    usage_count: number;
  }>;
  total_roles: number; // 总角色数
  total_users: number; // 总用户数
  total_audit_logs: number; // 总审计日志数
}

// 权限异常接口
export interface PermissionException {
  id: string;
  type: 'access_denied' | 'invalid_permission' | 'expired_permission' | 'system_error';
  severity: 'low' | 'medium' | 'high' | 'critical';
  user_id: string;
  permission_code?: string;
  resource_id?: string;
  message: string;
  details?: Record<string, any>;
  occurred_at: string;
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
}

// 用户角色关联接口（用于批量操作）
export interface UserRoleAssociation {
  user_id: string;
  role_id: string;
  granted_by?: string;
  expires_at?: string;
}

// 权限树节点接口（用于API）
export interface PermissionNode {
  id: string;
  name: string;
  code: string;
  type: PermissionType;
  module: PermissionModule;
  children?: PermissionNode[];
  checked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
}

// 权限缓存管理器接口
export interface PermissionCacheManager {
  get(key: string): Promise<any>;
  set(key: string, value: any, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  exists(key: string): Promise<boolean>;
}

// ==================== 权限审计接口 ====================

// 权限操作类型枚举
export enum PermissionOperationType {
  GRANT = 'grant',
  REVOKE = 'revoke',
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete'
}

// 权限审计目标类型枚举
export enum PermissionAuditTargetType {
  USER = 'user',
  ROLE = 'role',
  PERMISSION = 'permission'
}

// 权限审计日志接口
export interface PermissionAuditLog {
  id: string;
  operation_type: PermissionOperationType;
  target_type: PermissionAuditTargetType;
  target_id: string;
  target_name?: string;
  permission_id?: string;
  permission_code?: string;
  role_id?: string;
  role_code?: string;
  user_id?: string;
  username?: string;
  operator_id: string;
  operator_name?: string;
  operation_details?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

// ==================== 表单和搜索接口 ====================

// 权限表单数据接口
export interface PermissionFormData {
  name: string;
  code: string;
  description?: string;
  module: PermissionModule;
  resource: string;
  action: PermissionAction;
  type: PermissionType;
  parent_id?: string;
  sort_order?: number;
  status: PermissionStatus;
}

// 权限搜索参数接口
export interface PermissionSearchParams {
  keyword?: string;
  name?: string;
  code?: string;
  module?: PermissionModule;
  resource?: string;
  action?: PermissionAction;
  type?: PermissionType;
  status?: PermissionStatus;
  parent_id?: string;
  is_system?: boolean;
  created_at_start?: string;
  created_at_end?: string;
  page?: number;
  limit?: number;
  sort_field?: string;
  sort_order?: 'asc' | 'desc';
}

// 角色表单数据接口
export interface RoleFormData {
  name: string;
  code: string;
  description?: string;
  type: RoleType;
  level?: RoleLevel;
  is_default?: boolean;
  priority?: number;
  status: PermissionStatus;
  organization_id?: string;
  permission_ids: string[];
  parent_role_ids?: string[];
  remark?: string;
}

// 角色搜索参数接口
export interface RoleSearchParams {
  keyword?: string;
  name?: string;
  code?: string;
  status?: RoleStatus;
  is_system?: boolean;
  is_default?: boolean;
  organization_id?: string;
  created_at_start?: string;
  created_at_end?: string;
  page?: number;
  limit?: number;
  sort_field?: string;
  sort_order?: 'asc' | 'desc';
}

// 用户权限搜索参数接口
export interface UserPermissionSearchParams {
  user_id?: string;
  username?: string;
  role_id?: string;
  permission_id?: string;
  organization_id?: string;
  is_active?: boolean;
  granted_at_start?: string;
  granted_at_end?: string;
  expires_at_start?: string;
  expires_at_end?: string;
  page?: number;
  limit?: number;
}

// ==================== 响应接口 ====================

// 分页响应基础接口
export interface PaginatedResponse<T> {
  records: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// 分页响应接口（别名）
export interface PaginationResponse<T> extends PaginatedResponse<T> {}

// API响应接口
export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
  success: boolean;
  timestamp?: string;
}

// 权限列表响应接口
export interface PermissionListResponse extends PaginatedResponse<Permission> {}

// 角色列表响应接口
export interface RoleListResponse extends PaginatedResponse<Role> {}

// 用户角色列表响应接口
export interface UserRoleListResponse extends PaginatedResponse<UserRoleAssignment> {}

// 权限审计日志列表响应接口
export interface PermissionAuditLogListResponse extends PaginatedResponse<PermissionAuditLog> {}

// ==================== 批量操作接口 ====================

// 批量操作类型枚举
export enum BatchOperationType {
  ACTIVATE = 'activate',
  DEACTIVATE = 'deactivate',
  DELETE = 'delete'
}

// 权限批量操作参数接口
export interface PermissionBatchOperationParams {
  permission_ids: string[];
  operation: BatchOperationType;
  reason?: string;
}

// 角色批量操作参数接口
export interface RoleBatchOperationParams {
  role_ids: string[];
  operation: BatchOperationType;
  reason?: string;
}

// 用户角色批量操作参数接口
export interface UserRoleBatchOperationParams {
  user_role_ids: string[];
  operation: BatchOperationType;
  reason?: string;
}

// ==================== 权限配置接口 ====================

// 权限配置接口
export interface PermissionConfig {
  enable_inheritance: boolean;
  enable_override: boolean;
  enable_audit: boolean;
  cache_ttl: number;
  max_role_depth: number;
  default_permissions: string[];
}

// 权限缓存接口
export interface PermissionCache {
  user_id: string;
  permissions: string[];
  roles: string[];
  cached_at: string;
  expires_at: string;
}

// ==================== 权限统计接口 ====================

// 权限使用统计接口
export interface PermissionUsageStats {
  permission: string;
  usage_count: number;
  unique_users: number;
  last_used: string;
  average_usage_per_day: number;
}

// 角色有效性报告接口
export interface RoleEffectivenessReport {
  role_id: string;
  role_name: string;
  user_count: number;
  permission_count: number;
  usage_score: number;
  effectiveness_rating: 'high' | 'medium' | 'low';
  recommendations: string[];
}

// 权限异常接口
export interface PermissionAnomaly {
  id: string;
  type: 'abuse' | 'escalation' | 'access_pattern';
  severity: 'low' | 'medium' | 'high' | 'critical';
  user_id: string;
  description: string;
  detected_at: string;
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
}

// ==================== 常量定义 ====================

// 系统权限常量
export const SYSTEM_PERMISSIONS = {
  // 用户管理
  USER_VIEW: 'user:user:view',
  USER_CREATE: 'user:user:create',
  USER_UPDATE: 'user:user:update',
  USER_DELETE: 'user:user:delete',
  USER_EXPORT: 'user:user:export',
  USER_IMPORT: 'user:user:import',
  
  // 角色管理
  ROLE_VIEW: 'role:role:view',
  ROLE_CREATE: 'role:role:create',
  ROLE_UPDATE: 'role:role:update',
  ROLE_DELETE: 'role:role:delete',
  ROLE_ASSIGN: 'role:role:assign',
  
  // 权限管理
  PERMISSION_VIEW: 'permission:permission:view',
  PERMISSION_CREATE: 'permission:permission:create',
  PERMISSION_UPDATE: 'permission:permission:update',
  PERMISSION_DELETE: 'permission:permission:delete',
  PERMISSION_ASSIGN: 'permission:permission:assign',
  
  // 组织管理
  ORGANIZATION_VIEW: 'organization:organization:view',
  ORGANIZATION_CREATE: 'organization:organization:create',
  ORGANIZATION_UPDATE: 'organization:organization:update',
  ORGANIZATION_DELETE: 'organization:organization:delete',
  
  // 项目管理
  PROJECT_VIEW: 'project:project:view',
  PROJECT_CREATE: 'project:project:create',
  PROJECT_UPDATE: 'project:project:update',
  PROJECT_DELETE: 'project:project:delete',
  PROJECT_MEMBER_MANAGE: 'project:member:manage',
  
  // 任务管理
  TASK_VIEW: 'task:task:view',
  TASK_CREATE: 'task:task:create',
  TASK_UPDATE: 'task:task:update',
  TASK_DELETE: 'task:task:delete',
  TASK_ASSIGN: 'task:task:assign',
  
  // 缺陷管理
  DEFECT_VIEW: 'defect:defect:view',
  DEFECT_CREATE: 'defect:defect:create',
  DEFECT_UPDATE: 'defect:defect:update',
  DEFECT_DELETE: 'defect:defect:delete',
  DEFECT_ASSIGN: 'defect:defect:assign',
  
  // 文档管理
  DOCUMENT_VIEW: 'document:document:view',
  DOCUMENT_CREATE: 'document:document:create',
  DOCUMENT_UPDATE: 'document:document:update',
  DOCUMENT_DELETE: 'document:document:delete',
  
  // 仪表盘
  DASHBOARD_VIEW: 'dashboard:dashboard:view',
  DASHBOARD_MANAGE: 'dashboard:dashboard:manage',
  
  // 系统管理
  SYSTEM_SETTING: 'system:setting:manage',
  SYSTEM_LOG: 'system:log:view',
  SYSTEM_BACKUP: 'system:backup:manage',
  
  // 审计日志
  AUDIT_VIEW: 'audit:log:view',
  AUDIT_EXPORT: 'audit:log:export'
} as const;

// 系统角色常量
export const SYSTEM_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  MEMBER: 'member',
  USER: 'user',
  GUEST: 'guest'
} as const;

// 权限模块配置
export const PERMISSION_MODULE_CONFIG = {
  [PermissionModule.USER]: {
    name: '用户管理',
    description: '用户账户管理相关权限',
    icon: 'user'
  },
  [PermissionModule.ROLE]: {
    name: '角色管理',
    description: '角色和权限管理相关权限',
    icon: 'role'
  },
  [PermissionModule.ORGANIZATION]: {
    name: '组织管理',
    description: '组织架构管理相关权限',
    icon: 'organization'
  },
  [PermissionModule.POSITION]: {
    name: '职位管理',
    description: '职位管理相关权限',
    icon: 'position'
  },
  [PermissionModule.PROJECT]: {
    name: '项目管理',
    description: '项目管理相关权限',
    icon: 'project'
  },
  [PermissionModule.TASK]: {
    name: '任务管理',
    description: '任务管理相关权限',
    icon: 'task'
  },
  [PermissionModule.DOCUMENT]: {
    name: '文档管理',
    description: '文档管理相关权限',
    icon: 'document'
  },
  [PermissionModule.DEFECT]: {
    name: '缺陷管理',
    description: '缺陷管理相关权限',
    icon: 'defect'
  },
  [PermissionModule.DASHBOARD]: {
    name: '仪表盘',
    description: '仪表盘访问相关权限',
    icon: 'dashboard'
  },
  [PermissionModule.SYSTEM]: {
    name: '系统管理',
    description: '系统管理相关权限',
    icon: 'system'
  },
  [PermissionModule.AUDIT]: {
    name: '审计日志',
    description: '审计日志相关权限',
    icon: 'audit'
  }
} as const;

// 权限类型配置
export const PERMISSION_TYPE_CONFIG = {
  [PermissionType.PAGE]: {
    name: '页面权限',
    description: '控制页面访问权限',
    color: 'blue'
  },
  [PermissionType.BUTTON]: {
    name: '按钮权限',
    description: '控制按钮操作权限',
    color: 'green'
  },
  [PermissionType.FIELD]: {
    name: '字段权限',
    description: '控制字段访问权限',
    color: 'orange'
  },
  [PermissionType.API]: {
    name: 'API权限',
    description: '控制API调用权限',
    color: 'purple'
  },
  [PermissionType.DATA]: {
    name: '数据权限',
    description: '控制数据访问权限',
    color: 'red'
  }
} as const;

// 权限动作配置
export const PERMISSION_ACTION_CONFIG = {
  [PermissionAction.VIEW]: {
    name: '查看',
    description: '查看资源',
    color: 'blue'
  },
  [PermissionAction.CREATE]: {
    name: '创建',
    description: '创建资源',
    color: 'green'
  },
  [PermissionAction.UPDATE]: {
    name: '更新',
    description: '更新资源',
    color: 'orange'
  },
  [PermissionAction.DELETE]: {
    name: '删除',
    description: '删除资源',
    color: 'red'
  },
  [PermissionAction.EXPORT]: {
    name: '导出',
    description: '导出资源',
    color: 'purple'
  },
  [PermissionAction.IMPORT]: {
    name: '导入',
    description: '导入资源',
    color: 'cyan'
  },
  [PermissionAction.APPROVE]: {
    name: '审批',
    description: '审批资源',
    color: 'gold'
  },
  [PermissionAction.REJECT]: {
    name: '拒绝',
    description: '拒绝资源',
    color: 'volcano'
  },
  [PermissionAction.ASSIGN]: {
    name: '分配',
    description: '分配资源',
    color: 'geekblue'
  },
  [PermissionAction.MANAGE]: {
    name: '管理',
    description: '管理资源',
    color: 'magenta'
  }
} as const;

// 默认权限配置
const GUEST_PERMISSIONS = [
  SYSTEM_PERMISSIONS.DASHBOARD_VIEW,
  SYSTEM_PERMISSIONS.PROJECT_VIEW,
  SYSTEM_PERMISSIONS.TASK_VIEW,
  SYSTEM_PERMISSIONS.DOCUMENT_VIEW
];

const USER_PERMISSIONS = [
  ...GUEST_PERMISSIONS,
  SYSTEM_PERMISSIONS.TASK_CREATE,
  SYSTEM_PERMISSIONS.TASK_UPDATE,
  SYSTEM_PERMISSIONS.DEFECT_VIEW,
  SYSTEM_PERMISSIONS.DEFECT_CREATE,
  SYSTEM_PERMISSIONS.DOCUMENT_CREATE,
  SYSTEM_PERMISSIONS.DOCUMENT_UPDATE
];

const MEMBER_PERMISSIONS = [
  ...USER_PERMISSIONS,
  SYSTEM_PERMISSIONS.TASK_DELETE,
  SYSTEM_PERMISSIONS.TASK_ASSIGN,
  SYSTEM_PERMISSIONS.DEFECT_UPDATE,
  SYSTEM_PERMISSIONS.DEFECT_ASSIGN,
  SYSTEM_PERMISSIONS.PROJECT_UPDATE
];

const MANAGER_PERMISSIONS = [
  ...MEMBER_PERMISSIONS,
  SYSTEM_PERMISSIONS.PROJECT_CREATE,
  SYSTEM_PERMISSIONS.PROJECT_DELETE,
  SYSTEM_PERMISSIONS.PROJECT_MEMBER_MANAGE,
  SYSTEM_PERMISSIONS.USER_VIEW,
  SYSTEM_PERMISSIONS.ROLE_VIEW
];

const ADMIN_PERMISSIONS = [
  ...MANAGER_PERMISSIONS,
  SYSTEM_PERMISSIONS.USER_CREATE,
  SYSTEM_PERMISSIONS.USER_UPDATE,
  SYSTEM_PERMISSIONS.USER_DELETE,
  SYSTEM_PERMISSIONS.ROLE_CREATE,
  SYSTEM_PERMISSIONS.ROLE_UPDATE,
  SYSTEM_PERMISSIONS.ROLE_DELETE,
  SYSTEM_PERMISSIONS.ORGANIZATION_VIEW,
  SYSTEM_PERMISSIONS.ORGANIZATION_CREATE,
  SYSTEM_PERMISSIONS.ORGANIZATION_UPDATE,
  SYSTEM_PERMISSIONS.AUDIT_VIEW
];

const SUPER_ADMIN_PERMISSIONS = [
  ...ADMIN_PERMISSIONS,
  SYSTEM_PERMISSIONS.PERMISSION_VIEW,
  SYSTEM_PERMISSIONS.PERMISSION_CREATE,
  SYSTEM_PERMISSIONS.PERMISSION_UPDATE,
  SYSTEM_PERMISSIONS.PERMISSION_DELETE,
  SYSTEM_PERMISSIONS.SYSTEM_SETTING,
  SYSTEM_PERMISSIONS.SYSTEM_LOG,
  SYSTEM_PERMISSIONS.SYSTEM_BACKUP,
  SYSTEM_PERMISSIONS.AUDIT_EXPORT
];

export const DEFAULT_PERMISSIONS = {
  GUEST: GUEST_PERMISSIONS,
  USER: USER_PERMISSIONS,
  MEMBER: MEMBER_PERMISSIONS,
  MANAGER: MANAGER_PERMISSIONS,
  ADMIN: ADMIN_PERMISSIONS,
  SUPER_ADMIN: SUPER_ADMIN_PERMISSIONS
} as const;

// 权限验证规则
export const PERMISSION_VALIDATION_RULES = {
  CODE_PATTERN: /^[a-z]+:[a-z_]+:[a-z]+$/,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
  MAX_PERMISSION_DEPTH: 5
} as const;

// 类型导出
export type PermissionCode = keyof typeof SYSTEM_PERMISSIONS;
export type RoleCode = keyof typeof SYSTEM_ROLES;
export type PermissionModuleKey = keyof typeof PERMISSION_MODULE_CONFIG;
export type PermissionTypeKey = keyof typeof PERMISSION_TYPE_CONFIG;
export type PermissionActionKey = keyof typeof PERMISSION_ACTION_CONFIG;