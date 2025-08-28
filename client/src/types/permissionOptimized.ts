/**
 * 优化的权限管理系统类型定义
 * 采用扁平化数据结构，基于RBAC模型实现细粒度权限控制
 */

// ==================== 核心权限枚举 ====================

/**
 * 角色类型枚举
 */
export enum RoleType {
  SYSTEM = 'system',
  CUSTOM = 'custom'
}

/**
 * 权限操作类型 - 扁平化设计
 */
export enum PermissionAction {
  // 基础CRUD操作
  VIEW = 'view',
  CREATE = 'create', 
  UPDATE = 'update',
  DELETE = 'delete',
  
  // 扩展操作
  EXPORT = 'export',
  IMPORT = 'import',
  ASSIGN = 'assign',
  APPROVE = 'approve',
  MANAGE = 'manage'
}

/**
 * 权限类型枚举
 */
export enum PermissionType {
  PAGE = 'page',        // 页面访问权限
  BUTTON = 'button',    // 按钮操作权限
  FIELD = 'field',      // 字段访问权限
  API = 'api',          // API调用权限
  DATA = 'data'         // 数据访问权限
}

/**
 * 权限模块枚举
 */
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

/**
 * 权限资源类型 - 页面级别控制
 */
export enum PermissionResource {
  // 用户管理
  USER = 'user',
  USER_PROFILE = 'user_profile',
  
  // 角色权限
  ROLE = 'role',
  PERMISSION = 'permission',
  
  // 组织架构
  ORGANIZATION = 'organization',
  POSITION = 'position',
  
  // 项目管理
  PROJECT = 'project',
  PROJECT_MEMBER = 'project_member',
  
  // 任务管理
  TASK = 'task',
  TASK_COMMENT = 'task_comment',
  
  // 缺陷管理
  DEFECT = 'defect',
  DEFECT_COMMENT = 'defect_comment',
  
  // 文档管理
  DOCUMENT = 'document',
  DOCUMENT_VERSION = 'document_version',
  
  // 系统管理
  DASHBOARD = 'dashboard',
  SYSTEM_SETTING = 'system_setting',
  AUDIT_LOG = 'audit_log',
  
  // 扩展资源
  NOTIFICATION = 'notification',
  FILE = 'file',
  REPORT = 'report',
  WORKFLOW = 'workflow',
  API = 'api'
}

/**
 * 权限状态枚举
 */
export enum PermissionStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}

// ==================== 扁平化权限接口 ====================

/**
 * 扁平化权限定义
 */
export interface FlatPermission {
  /** 权限唯一标识 */
  id: string;
  
  /** 权限编码 - 格式: resource:action */
  code: string;
  
  /** 权限名称 */
  name: string;
  
  /** 权限描述 */
  description?: string;
  
  /** 权限模块 */
  module: PermissionModule;
  
  /** 资源类型 */
  resource: PermissionResource;
  
  /** 操作类型 */
  action: PermissionAction;
  
  /** 权限类型 */
  type: PermissionType;
  
  /** 权限状态 */
  status: PermissionStatus;
  
  /** 权限层级 */
  level: number;
  
  /** 排序权重 */
  sort_order: number;
  
  /** 是否为系统权限 */
  is_system: boolean;
  
  /** 父权限ID */
  parent_id?: string;
  
  /** 创建时间 */
  created_at: string;
  
  /** 更新时间 */
  updated_at: string;
}

/**
 * 角色定义 - 简化结构
 */
export interface OptimizedRole {
  /** 角色ID */
  id: string;
  
  /** 角色名称 */
  name: string;
  
  /** 角色编码 */
  code: string;
  
  /** 角色描述 */
  description?: string;
  
  /** 角色类型 */
  type: RoleType;
  
  /** 角色状态 */
  status: PermissionStatus;
  
  /** 是否为系统角色 */
  is_system: boolean;
  
  /** 是否为默认角色 */
  is_default: boolean;
  
  /** 角色优先级 */
  priority: number;
  
  /** 权限ID列表 - 扁平化存储 */
  permission_ids: string[];
  
  /** 权限数量 */
  permission_count?: number;
  
  /** 排序权重 */
  sort_order: number;

  /** 用户数量 */
  user_count?: number;
  
  /** 创建时间 */
  created_at: string;
  
  /** 更新时间 */
  updated_at: string;
}

/**
 * 用户角色关联 - 简化结构
 */
export interface UserRoleAssignment {
  /** 用户ID */
  user_id: string;
  
  /** 角色ID */
  role_id: string;
  
  /** 分配时间 */
  assigned_at: string;
  
  /** 分配人ID */
  assigned_by: string;
}

/**
 * 用户有效权限 - 扁平化缓存结构
 */
export interface UserEffectivePermissions {
  /** 用户ID */
  user_id: string;
  
  /** 权限编码列表 */
  permission_codes: string[];
  
  /** 角色列表 */
  roles: string[];
  
  /** 缓存时间 */
  cached_at: string;
  
  /** 过期时间 */
  expires_at: string;
}

// ==================== 权限操作接口 ====================

/**
 * 权限检查请求
 */
export interface PermissionCheckRequest {
  /** 权限编码 */
  permission_code: string;
  
  /** 资源ID（可选，用于资源级权限控制） */
  resource_id?: string;
}

/**
 * 权限检查响应
 */
export interface PermissionCheckResponse {
  /** 是否有权限 */
  has_permission: boolean;
  
  /** 权限编码 */
  permission_code: string;
  
  /** 检查结果消息 */
  message: string;
}

/**
 * 批量权限检查请求
 */
export interface BatchPermissionCheckRequest {
  /** 权限编码列表 */
  permission_codes: string[];
}

/**
 * 批量权限检查响应
 */
export interface BatchPermissionCheckResponse {
  /** 权限检查结果映射 */
  results: Record<string, boolean>;
}

// ==================== 权限配置接口 ====================

/**
 * 权限表单数据
 */
export interface PermissionFormData {
  /** 权限名称 */
  name: string;
  
  /** 权限描述 */
  description?: string;
  
  /** 资源类型 */
  resource: PermissionResource;
  
  /** 操作类型 */
  action: PermissionAction;
  
  /** 权限状态 */
  status: PermissionStatus;
  
  /** 排序权重 */
  sort_order: number;
}

/**
 * 角色表单数据
 */
export interface RoleFormData {
  /** 角色名称 */
  name: string;
  
  /** 角色编码 */
  code: string;
  
  /** 角色描述 */
  description?: string;
  
  /** 权限ID列表 */
  permission_ids: string[];
  
  /** 角色状态 */
  status: PermissionStatus;
  
  /** 排序权重 */
  sort_order: number;
}

/**
 * 权限搜索参数
 */
export interface PermissionSearchParams {
  /** 搜索关键词 */
  keyword?: string;
  
  /** 资源类型过滤 */
  resource?: PermissionResource;
  
  /** 操作类型过滤 */
  action?: PermissionAction;
  
  /** 状态过滤 */
  status?: PermissionStatus;
  
  /** 页码 */
  page: number;
  
  /** 每页数量 */
  limit: number;
}

/**
 * 角色搜索参数
 */
export interface RoleSearchParams {
  /** 搜索关键词 */
  keyword?: string;
  
  /** 状态过滤 */
  status?: PermissionStatus;
  
  /** 是否系统角色 */
  is_system?: boolean;
  
  /** 页码 */
  page: number;
  
  /** 每页数量 */
  limit: number;
}

// ==================== 权限配置常量 ====================

/**
 * 预定义权限编码 - 扁平化结构
 */
export const PERMISSION_CODES = {
  // 用户管理
  USER_VIEW: 'user:view',
  USER_CREATE: 'user:create',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  USER_EXPORT: 'user:export',
  USER_IMPORT: 'user:import',
  
  // 角色管理
  ROLE_VIEW: 'role:view',
  ROLE_CREATE: 'role:create',
  ROLE_UPDATE: 'role:update',
  ROLE_DELETE: 'role:delete',
  ROLE_ASSIGN: 'role:assign',
  
  // 权限管理
  PERMISSION_VIEW: 'permission:view',
  PERMISSION_CREATE: 'permission:create',
  PERMISSION_UPDATE: 'permission:update',
  PERMISSION_DELETE: 'permission:delete',
  PERMISSION_ASSIGN: 'permission:assign',
  
  // 职位管理
  POSITION_VIEW: 'position:view',
  POSITION_CREATE: 'position:create',
  POSITION_UPDATE: 'position:update',
  POSITION_DELETE: 'position:delete',
  POSITION_MANAGE: 'position:manage',
  
  // 组织管理
  ORGANIZATION_VIEW: 'organization:view',
  ORGANIZATION_CREATE: 'organization:create',
  ORGANIZATION_UPDATE: 'organization:update',
  ORGANIZATION_DELETE: 'organization:delete',
  
  // 项目管理
  PROJECT_VIEW: 'project:view',
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',
  PROJECT_MEMBER_MANAGE: 'project_member:manage',
  
  // 任务管理
  TASK_VIEW: 'task:view',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_DELETE: 'task:delete',
  TASK_ASSIGN: 'task:assign',
  
  // 缺陷管理
  DEFECT_VIEW: 'defect:view',
  DEFECT_CREATE: 'defect:create',
  DEFECT_UPDATE: 'defect:update',
  DEFECT_DELETE: 'defect:delete',
  DEFECT_ASSIGN: 'defect:assign',
  
  // 文档管理
  DOCUMENT_VIEW: 'document:view',
  DOCUMENT_CREATE: 'document:create',
  DOCUMENT_UPDATE: 'document:update',
  DOCUMENT_DELETE: 'document:delete',
  
  // 仪表盘
  DASHBOARD_VIEW: 'dashboard:view',
  DASHBOARD_MANAGE: 'dashboard:manage',
  
  // 系统管理
  SYSTEM_SETTING_MANAGE: 'system_setting:manage',
  AUDIT_LOG_VIEW: 'audit_log:view',
  AUDIT_LOG_EXPORT: 'audit_log:export'
} as const;

/**
 * 系统预定义角色
 */
export const SYSTEM_ROLES = {
  SUPER_ADMIN: {
    code: 'super_admin',
    name: '超级管理员',
    description: '拥有系统所有权限'
  },
  ADMIN: {
    code: 'admin',
    name: '系统管理员',
    description: '拥有系统管理权限'
  },
  MANAGER: {
    code: 'manager',
    name: '管理员',
    description: '拥有管理权限'
  },
  MEMBER: {
    code: 'member',
    name: '成员',
    description: '拥有基本操作权限'
  },
  USER: {
    code: 'user',
    name: '用户',
    description: '拥有用户权限'
  },
  GUEST: {
    code: 'guest',
    name: '访客',
    description: '只有查看权限'
  }
} as const;

/**
 * 权限资源配置
 */
export const PERMISSION_RESOURCE_CONFIG = {
  [PermissionResource.USER]: {
    name: '用户管理',
    description: '用户账户管理',
    icon: 'user',
    color: '#409EFF'
  },
  [PermissionResource.ROLE]: {
    name: '角色管理',
    description: '角色权限管理',
    icon: 'role',
    color: '#67C23A'
  },
  [PermissionResource.PERMISSION]: {
    name: '权限管理',
    description: '权限配置管理',
    icon: 'lock',
    color: '#E6A23C'
  },
  [PermissionResource.ORGANIZATION]: {
    name: '组织管理',
    description: '组织架构管理',
    icon: 'organization',
    color: '#F56C6C'
  },
  [PermissionResource.POSITION]: {
    name: '职位管理',
    description: '职位信息管理',
    icon: 'position',
    color: '#9C27B0'
  },
  [PermissionResource.PROJECT]: {
    name: '项目管理',
    description: '项目管理',
    icon: 'project',
    color: '#909399'
  },
  [PermissionResource.TASK]: {
    name: '任务管理',
    description: '任务管理',
    icon: 'task',
    color: '#409EFF'
  },
  [PermissionResource.DEFECT]: {
    name: '缺陷管理',
    description: '缺陷管理',
    icon: 'bug',
    color: '#F56C6C'
  },
  [PermissionResource.DOCUMENT]: {
    name: '文档管理',
    description: '文档管理',
    icon: 'document',
    color: '#67C23A'
  },
  [PermissionResource.DASHBOARD]: {
    name: '仪表盘',
    description: '数据仪表盘',
    icon: 'dashboard',
    color: '#E6A23C'
  },
  [PermissionResource.SYSTEM_SETTING]: {
    name: '系统设置',
    description: '系统配置管理',
    icon: 'setting',
    color: '#909399'
  },
  [PermissionResource.NOTIFICATION]: {
    name: '通知管理',
    description: '系统通知管理',
    icon: 'bell',
    color: '#E6A23C'
  },
  [PermissionResource.FILE]: {
    name: '文件管理',
    description: '文件上传下载管理',
    icon: 'folder',
    color: '#67C23A'
  },
  [PermissionResource.REPORT]: {
    name: '报表管理',
    description: '数据报表管理',
    icon: 'chart',
    color: '#409EFF'
  },
  [PermissionResource.WORKFLOW]: {
    name: '工作流管理',
    description: '业务流程管理',
    icon: 'workflow',
    color: '#F56C6C'
  },
  [PermissionResource.API]: {
    name: 'API管理',
    description: 'API接口管理',
    icon: 'api',
    color: '#909399'
  }
} as const;

/**
 * 权限操作配置
 */
export const PERMISSION_ACTION_CONFIG = {
  [PermissionAction.VIEW]: {
    name: '查看',
    description: '查看数据',
    icon: 'view',
    color: '#409EFF'
  },
  [PermissionAction.CREATE]: {
    name: '创建',
    description: '创建数据',
    icon: 'plus',
    color: '#67C23A'
  },
  [PermissionAction.UPDATE]: {
    name: '更新',
    description: '更新数据',
    icon: 'edit',
    color: '#E6A23C'
  },
  [PermissionAction.DELETE]: {
    name: '删除',
    description: '删除数据',
    icon: 'delete',
    color: '#F56C6C'
  },
  [PermissionAction.EXPORT]: {
    name: '导出',
    description: '导出数据',
    icon: 'download',
    color: '#909399'
  },
  [PermissionAction.IMPORT]: {
    name: '导入',
    description: '导入数据',
    icon: 'upload',
    color: '#909399'
  },
  [PermissionAction.ASSIGN]: {
    name: '分配',
    description: '分配权限',
    icon: 'assign',
    color: '#67C23A'
  },
  [PermissionAction.APPROVE]: {
    name: '审批',
    description: '审批操作',
    icon: 'check',
    color: '#67C23A'
  },
  [PermissionAction.MANAGE]: {
    name: '管理',
    description: '完全管理',
    icon: 'setting',
    color: '#E6A23C'
  }
} as const;

// ==================== 工具函数类型 ====================

/**
 * 权限工具函数接口
 */
export interface PermissionUtils {
  /** 检查权限 */
  hasPermission(permissionCode: string): boolean;
  
  /** 批量检查权限 */
  hasAnyPermission(permissionCodes: string[]): boolean;
  
  /** 检查所有权限 */
  hasAllPermissions(permissionCodes: string[]): boolean;
  
  /** 获取用户权限列表 */
  getUserPermissions(): string[];
  
  /** 获取用户角色列表 */
  getUserRoles(): string[];
  
  /** 刷新权限缓存 */
  refreshPermissions(): Promise<void>;
}

/**
 * 权限缓存管理接口
 */
export interface PermissionCacheManager {
  /** 获取缓存的权限 */
  getCachedPermissions(userId: string): UserEffectivePermissions | null;
  
  /** 设置权限缓存 */
  setCachedPermissions(userId: string, permissions: UserEffectivePermissions): void;
  
  /** 清除权限缓存 */
  clearPermissionCache(userId?: string): void;
  
  /** 检查缓存是否过期 */
  isCacheExpired(cachedAt: string, expiresAt: string): boolean;
}

// ==================== 响应式数据类型 ====================

/**
 * 分页响应
 */
export interface PaginatedResponse<T> {
  /** 数据列表 */
  data: T[];
  
  /** 总数 */
  total: number;
  
  /** 当前页 */
  page: number;
  
  /** 每页数量 */
  limit: number;
  
  /** 总页数 */
  pages: number;
}

/**
 * API响应基础结构
 */
export interface ApiResponse<T = any> {
  /** 响应码 */
  code: number;
  
  /** 响应消息 */
  message: string;
  
  /** 响应数据 */
  data: T;
  
  /** 是否成功 */
  success: boolean;
}

/**
 * 权限统计信息
 */
export interface PermissionStatistics {
  /** 总权限数 */
  total_permissions: number;
  
  /** 激活权限数 */
  active_permissions: number;
  
  /** 总角色数 */
  total_roles: number;
  
  /** 激活角色数 */
  active_roles: number;
  
  /** 用户数 */
  total_users: number;
  
  /** 权限分布统计 */
  permission_distribution: Record<string, number>;
  
  /** 角色分布统计 */
  role_distribution: Record<string, number>;
}

export default {
  PermissionAction,
  PermissionResource,
  PermissionStatus,
  PERMISSION_CODES,
  SYSTEM_ROLES,
  PERMISSION_RESOURCE_CONFIG,
  PERMISSION_ACTION_CONFIG
};