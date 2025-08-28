// 权限管理系统 - 核心工具函数

import {
  Permission,
  Role,
  UserEffectivePermissions,
  PermissionCheckRequest,
  PermissionCheckResponse,
  PermissionValidationResult,
  PermissionCache,
  PermissionModule,
  PermissionAction,
  PermissionType,
  SYSTEM_PERMISSIONS,
  PERMISSION_VALIDATION_RULES,
  PermissionTreeNode
} from '@/types/permission';
import { localStorageService as storage } from '@/utils/storage';
import { http } from '@/utils/http';

// ==================== 权限缓存管理 ====================

/**
 * 权限缓存管理类
 */
class PermissionCacheManager {
  private static instance: PermissionCacheManager;
  private cache: Map<string, PermissionCache> = new Map();
  private readonly CACHE_KEY_PREFIX = 'permission_cache_';
  private readonly DEFAULT_TTL = 30 * 60 * 1000; // 30分钟

  static getInstance(): PermissionCacheManager {
    if (!PermissionCacheManager.instance) {
      PermissionCacheManager.instance = new PermissionCacheManager();
    }
    return PermissionCacheManager.instance;
  }

  /**
   * 获取用户权限缓存
   */
  getCache(userId: string): PermissionCache | null {
    const cacheKey = this.CACHE_KEY_PREFIX + userId;
    
    // 先从内存缓存获取
    let cache = this.cache.get(cacheKey);
    
    // 如果内存中没有，从本地存储获取
    if (!cache) {
      const stored = storage.get<PermissionCache>(cacheKey);
      if (stored) {
        cache = stored;
        this.cache.set(cacheKey, cache);
      }
    }
    
    // 检查缓存是否过期
    if (cache && new Date(cache.expires_at) > new Date()) {
      return cache;
    }
    
    // 缓存过期，清理
    if (cache) {
      this.clearCache(userId);
    }
    
    return null;
  }

  /**
   * 设置用户权限缓存
   */
  setCache(userId: string, permissions: string[], roles: string[], ttl?: number): void {
    const cacheKey = this.CACHE_KEY_PREFIX + userId;
    const expiresAt = new Date(Date.now() + (ttl || this.DEFAULT_TTL));
    
    const cache: PermissionCache = {
      user_id: userId,
      permissions,
      roles,
      cached_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString()
    };
    
    // 存储到内存和本地存储
    this.cache.set(cacheKey, cache);
    storage.set(cacheKey, JSON.stringify(cache));
  }

  /**
   * 清理用户权限缓存
   */
  clearCache(userId: string): void {
    const cacheKey = this.CACHE_KEY_PREFIX + userId;
    this.cache.delete(cacheKey);
    storage.remove(cacheKey);
  }

  /**
   * 清理所有权限缓存
   */
  clearAllCache(): void {
    // 清理内存缓存
    this.cache.clear();
    
    // 清理本地存储缓存
    // 由于storage服务没有keys方法，我们需要使用其他方式清理
    // 这里使用localStorage的原生方法来获取所有key并清理
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.CACHE_KEY_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  }

  /**
   * 获取缓存统计信息
   */
  getCacheStats(): { total: number; expired: number; active: number } {
    const now = new Date();
    let total = 0;
    let expired = 0;
    let active = 0;
    
    this.cache.forEach(cache => {
      total++;
      if (new Date(cache.expires_at) <= now) {
        expired++;
      } else {
        active++;
      }
    });
    
    return { total, expired, active };
  }
}

// ==================== 权限验证核心函数 ====================

/**
 * 权限验证器类
 */
export class PermissionValidator {
  private cacheManager: PermissionCacheManager;
  private currentUserId: string | null = null;
  private currentUserPermissions: string[] = [];
  private currentUserRoles: string[] = [];

  constructor() {
    this.cacheManager = PermissionCacheManager.getInstance();
    this.initializeCurrentUser();
  }

  /**
   * 初始化当前用户信息
   */
  private initializeCurrentUser(): void {
    const userInfo = storage.get<any>('user_info');
    if (userInfo) {
      const user = userInfo;
        this.currentUserId = user.id;
      this.loadUserPermissions(user.id);
    }
  }

  /**
   * 加载用户权限
   */
  private async loadUserPermissions(userId: string): Promise<void> {
    try {
      // 先尝试从缓存获取
      const cache = this.cacheManager.getCache(userId);
      if (cache) {
        this.currentUserPermissions = cache.permissions;
        this.currentUserRoles = cache.roles;
        return;
      }

      // 从服务器获取
      const response = await http.get(`/api/users/${userId}/effective-permissions`);
      const effectivePermissions: UserEffectivePermissions = response.data;
      
      this.currentUserPermissions = effectivePermissions.permissions;
      this.currentUserRoles = effectivePermissions.roles.map(role => role.code);
      
      // 缓存权限信息
      this.cacheManager.setCache(
        userId,
        this.currentUserPermissions,
        this.currentUserRoles
      );
    } catch (error) {
      console.error('Failed to load user permissions:', error);
      this.currentUserPermissions = [];
      this.currentUserRoles = [];
    }
  }

  /**
   * 检查单个权限
   */
  hasPermission(permission: string): boolean {
    if (!this.currentUserId) {
      return false;
    }
    
    return this.currentUserPermissions.includes(permission);
  }

  /**
   * 检查多个权限（AND逻辑）
   */
  hasAllPermissions(permissions: string[]): boolean {
    if (!this.currentUserId || permissions.length === 0) {
      return false;
    }
    
    return permissions.every(permission => this.hasPermission(permission));
  }

  /**
   * 检查多个权限（OR逻辑）
   */
  hasAnyPermission(permissions: string[]): boolean {
    if (!this.currentUserId || permissions.length === 0) {
      return false;
    }
    
    return permissions.some(permission => this.hasPermission(permission));
  }

  /**
   * 检查角色权限
   */
  hasRole(role: string): boolean {
    if (!this.currentUserId) {
      return false;
    }
    
    return this.currentUserRoles.includes(role);
  }

  /**
   * 检查多个角色（AND逻辑）
   */
  hasAllRoles(roles: string[]): boolean {
    if (!this.currentUserId || roles.length === 0) {
      return false;
    }
    
    return roles.every(role => this.hasRole(role));
  }

  /**
   * 检查多个角色（OR逻辑）
   */
  hasAnyRole(roles: string[]): boolean {
    if (!this.currentUserId || roles.length === 0) {
      return false;
    }
    
    return roles.some(role => this.hasRole(role));
  }

  /**
   * 验证权限并返回详细结果
   */
  validatePermissions(permissions: string[]): PermissionValidationResult {
    if (!this.currentUserId) {
      return {
        hasPermission: false,
        missingPermissions: permissions,
        grantedPermissions: [],
        reason: 'User not authenticated'
      };
    }

    const grantedPermissions = permissions.filter(permission => 
      this.hasPermission(permission)
    );
    const missingPermissions = permissions.filter(permission => 
      !this.hasPermission(permission)
    );

    return {
      hasPermission: missingPermissions.length === 0,
      missingPermissions,
      grantedPermissions,
      reason: missingPermissions.length > 0 
        ? `Missing permissions: ${missingPermissions.join(', ')}` 
        : 'All permissions granted'
    };
  }

  /**
   * 刷新用户权限
   */
  async refreshPermissions(): Promise<void> {
    if (this.currentUserId) {
      this.cacheManager.clearCache(this.currentUserId);
      await this.loadUserPermissions(this.currentUserId);
    }
  }

  /**
   * 获取当前用户权限列表
   */
  getCurrentUserPermissions(): string[] {
    return [...this.currentUserPermissions];
  }

  /**
   * 获取当前用户角色列表
   */
  getCurrentUserRoles(): string[] {
    return [...this.currentUserRoles];
  }

  /**
   * 设置当前用户（用于用户切换）
   */
  async setCurrentUser(userId: string): Promise<void> {
    this.currentUserId = userId;
    await this.loadUserPermissions(userId);
  }

  /**
   * 清理当前用户信息
   */
  clearCurrentUser(): void {
    if (this.currentUserId) {
      this.cacheManager.clearCache(this.currentUserId);
    }
    this.currentUserId = null;
    this.currentUserPermissions = [];
    this.currentUserRoles = [];
  }
}

// ==================== 权限工具函数 ====================

/**
 * 全局权限验证器实例
 */
export const permissionValidator = new PermissionValidator();

/**
 * 检查权限的便捷函数
 */
export const hasPermission = (permission: string): boolean => {
  return permissionValidator.hasPermission(permission);
};

/**
 * 检查多个权限（AND逻辑）
 */
export const hasAllPermissions = (permissions: string[]): boolean => {
  return permissionValidator.hasAllPermissions(permissions);
};

/**
 * 检查多个权限（OR逻辑）
 */
export const hasAnyPermission = (permissions: string[]): boolean => {
  return permissionValidator.hasAnyPermission(permissions);
};

/**
 * 检查角色权限
 */
export const hasRole = (role: string): boolean => {
  return permissionValidator.hasRole(role);
};

/**
 * 检查多个角色（AND逻辑）
 */
export const hasAllRoles = (roles: string[]): boolean => {
  return permissionValidator.hasAllRoles(roles);
};

/**
 * 检查多个角色（OR逻辑）
 */
export const hasAnyRole = (roles: string[]): boolean => {
  return permissionValidator.hasAnyRole(roles);
};

/**
 * 权限验证装饰器
 */
export function requirePermission(permission: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = function (...args: any[]) {
      if (!hasPermission(permission)) {
        throw new Error(`Permission denied: ${permission}`);
      }
      return originalMethod.apply(this, args);
    };
    
    return descriptor;
  };
}

/**
 * 角色验证装饰器
 */
export function requireRole(role: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    
    descriptor.value = function (...args: any[]) {
      if (!hasRole(role)) {
        throw new Error(`Role required: ${role}`);
      }
      return originalMethod.apply(this, args);
    };
    
    return descriptor;
  };
}

// ==================== 权限编码工具 ====================

/**
 * 权限编码工具类
 */
export class PermissionCodec {
  /**
   * 生成权限代码
   */
  static generatePermissionCode(
    module: PermissionModule,
    resource: string,
    action: PermissionAction
  ): string {
    return `${module}:${resource}:${action}`;
  }

  /**
   * 解析权限代码
   */
  static parsePermissionCode(code: string): {
    module: string;
    resource: string;
    action: string;
  } | null {
    const parts = code.split(':');
    if (parts.length !== 3) {
      return null;
    }
    
    return {
      module: parts[0],
      resource: parts[1],
      action: parts[2]
    };
  }

  /**
   * 验证权限代码格式
   */
  static validatePermissionCode(code: string): boolean {
    return PERMISSION_VALIDATION_RULES.CODE_PATTERN.test(code);
  }

  /**
   * 生成权限层次结构
   */
  static generatePermissionHierarchy(
    module: PermissionModule,
    resource: string,
    actions: PermissionAction[]
  ): string[] {
    return actions.map(action => 
      this.generatePermissionCode(module, resource, action)
    );
  }

  /**
   * 检查权限是否属于某个模块
   */
  static isPermissionInModule(permission: string, module: PermissionModule): boolean {
    return permission.startsWith(`${module}:`);
  }

  /**
   * 获取权限的模块
   */
  static getPermissionModule(permission: string): string | null {
    const parsed = this.parsePermissionCode(permission);
    return parsed ? parsed.module : null;
  }

  /**
   * 获取权限的资源
   */
  static getPermissionResource(permission: string): string | null {
    const parsed = this.parsePermissionCode(permission);
    return parsed ? parsed.resource : null;
  }

  /**
   * 获取权限的动作
   */
  static getPermissionAction(permission: string): string | null {
    const parsed = this.parsePermissionCode(permission);
    return parsed ? parsed.action : null;
  }
}

// ==================== 权限树工具 ====================

/**
 * 权限树工具类
 */
export class PermissionTreeUtils {
  /**
   * 构建权限树
   */
  static buildPermissionTree(permissions: Permission[]): PermissionTreeNode[] {
    const permissionMap = new Map<string, PermissionTreeNode>();
    const rootPermissions: PermissionTreeNode[] = [];
    
    // 创建权限映射
    permissions.forEach(permission => {
      permissionMap.set(permission.id, { ...permission, children: [] });
    });
    
    // 构建树结构
    permissions.forEach(permission => {
      const permissionNode = permissionMap.get(permission.id)!;
      
      if (permission.parent_id) {
        const parent = permissionMap.get(permission.parent_id);
        if (parent) {
          if (!parent.children) {
            parent.children = [];
          }
          parent.children.push(permissionNode);
        }
      } else {
        rootPermissions.push(permissionNode);
      }
    });
    
    return rootPermissions;
  }

  /**
   * 扁平化权限树
   */
  static flattenPermissionTree(tree: PermissionTreeNode[]): Permission[] {
    const result: Permission[] = [];
    
    const traverse = (nodes: PermissionTreeNode[]) => {
      nodes.forEach(node => {
        const { children, ...permission } = node;
        result.push(permission as Permission);
        if (node.children && node.children.length > 0) {
          traverse(node.children);
        }
      });
    };
    
    traverse(tree);
    return result;
  }

  /**
   * 查找权限节点
   */
  static findPermissionNode(
    tree: PermissionTreeNode[],
    predicate: (permission: Permission) => boolean
  ): Permission | null {
    const traverse = (nodes: PermissionTreeNode[]): Permission | null => {
      for (const node of nodes) {
        if (predicate(node)) {
          const { children, ...permission } = node;
          return permission as Permission;
        }
        if (node.children && node.children.length > 0) {
          const found = traverse(node.children);
          if (found) {
            return found;
          }
        }
      }
      return null;
    };
    
    return traverse(tree);
  }

  /**
   * 获取权限路径
   */
  static getPermissionPath(tree: PermissionTreeNode[], targetId: string): Permission[] {
    const path: Permission[] = [];
    
    const traverse = (nodes: PermissionTreeNode[], currentPath: PermissionTreeNode[]): boolean => {
      for (const node of nodes) {
        const newPath = [...currentPath, node];
        
        if (node.id === targetId) {
          path.push(...newPath.map(n => {
            const { children, ...permission } = n;
            return permission as Permission;
          }));
          return true;
        }
        
        if (node.children && node.children.length > 0) {
          if (traverse(node.children, newPath)) {
            return true;
          }
        }
      }
      return false;
    };
    
    traverse(tree, []);
    return path;
  }

  /**
   * 过滤权限树
   */
  static filterPermissionTree(
    tree: PermissionTreeNode[],
    predicate: (permission: Permission) => boolean
  ): PermissionTreeNode[] {
    const result: PermissionTreeNode[] = [];
    
    const traverse = (nodes: PermissionTreeNode[]): PermissionTreeNode[] => {
      const filtered: PermissionTreeNode[] = [];
      
      nodes.forEach(node => {
        if (predicate(node)) {
          const filteredNode: PermissionTreeNode = { ...node };
          if (node.children && node.children.length > 0) {
            filteredNode.children = traverse(node.children);
          }
          filtered.push(filteredNode);
        } else if (node.children && node.children.length > 0) {
          const filteredChildren = traverse(node.children);
          if (filteredChildren.length > 0) {
            const filteredNode: PermissionTreeNode = { ...node, children: filteredChildren };
            filtered.push(filteredNode);
          }
        }
      });
      
      return filtered;
    };
    
    return traverse(tree);
  }
}

// ==================== 权限继承工具 ====================

/**
 * 权限继承计算器
 */
export class PermissionInheritanceCalculator {
  /**
   * 计算用户有效权限
   */
  static calculateEffectivePermissions(
    userRoles: Role[],
    userPermissionOverrides: any[] = []
  ): string[] {
    const permissions = new Set<string>();
    
    // 从角色继承权限
    userRoles.forEach(role => {
      if (role.permissions) {
        role.permissions.forEach(permission => {
          permissions.add(permission.code);
        });
      }
    });
    
    // 应用用户权限覆盖
    userPermissionOverrides.forEach(override => {
      if (override.is_active) {
        if (override.override_type === 'grant') {
          permissions.add(override.permission_code);
        } else if (override.override_type === 'deny') {
          permissions.delete(override.permission_code);
        }
      }
    });
    
    return Array.from(permissions);
  }

  /**
   * 计算角色继承权限
   */
  static calculateRoleInheritedPermissions(
    role: Role,
    parentRoles: Role[] = []
  ): string[] {
    const permissions = new Set<string>();
    
    // 添加当前角色权限
    if (role.permissions) {
      role.permissions.forEach(permission => {
        permissions.add(permission.code);
      });
    }
    
    // 添加父角色权限
    parentRoles.forEach(parentRole => {
      if (parentRole.permissions) {
        parentRole.permissions.forEach(permission => {
          permissions.add(permission.code);
        });
      }
    });
    
    return Array.from(permissions);
  }

  /**
   * 检查权限冲突
   */
  static checkPermissionConflicts(
    grantedPermissions: string[],
    deniedPermissions: string[]
  ): string[] {
    const grantedSet = new Set(grantedPermissions);
    const deniedSet = new Set(deniedPermissions);
    
    const conflicts: string[] = [];
    
    grantedSet.forEach(permission => {
      if (deniedSet.has(permission)) {
        conflicts.push(permission);
      }
    });
    
    return conflicts;
  }
}

// ==================== 权限审计工具 ====================

/**
 * 权限审计工具类
 */
export class PermissionAuditUtils {
  /**
   * 记录权限操作日志
   */
  static async logPermissionOperation(
    operationType: string,
    targetType: string,
    targetId: string,
    details?: Record<string, any>
  ): Promise<void> {
    try {
      const logData = {
        operation_type: operationType,
        target_type: targetType,
        target_id: targetId,
        operation_details: details,
        ip_address: await this.getClientIP(),
        user_agent: navigator.userAgent,
        timestamp: new Date().toISOString()
      };
      
      await http.post('/api/audit/permission-logs', logData);
    } catch (error) {
      console.error('Failed to log permission operation:', error);
    }
  }

  /**
   * 获取客户端IP地址
   */
  private static async getClientIP(): Promise<string> {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return 'unknown';
    }
  }

  /**
   * 生成权限使用报告
   */
  static generatePermissionUsageReport(
    permissions: string[],
    usageData: Record<string, number>
  ): any[] {
    return permissions.map(permission => ({
      permission,
      usage_count: usageData[permission] || 0,
      usage_percentage: ((usageData[permission] || 0) / Math.max(...Object.values(usageData), 1)) * 100
    })).sort((a, b) => b.usage_count - a.usage_count);
  }
}

// 默认导出权限验证器
export default permissionValidator;