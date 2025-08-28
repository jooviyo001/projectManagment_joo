/**
 * 权限管理组合式API
 * 提供权限检查、角色验证等功能
 */

import { ref, computed } from 'vue';
import type { DirectiveBinding } from 'vue';
import store from '@/store';
import { getPermissions } from '@/utils/auth';
import type { FlatPermission, OptimizedRole } from '@/types/permissionOptimized';
import { PermissionAction, PermissionResource } from '@/types/permissionOptimized';

/**
 * 权限管理组合式API
 */
export function usePermission() {
  // 当前用户信息（基于 Vuex + 本地权限）
  const currentUser = computed(() => store.state.user);
  const userRoles = computed(() => {
    const role = store.state.user?.role as string | undefined;
    return role ? [{ code: role }] : [];
  });
  const userPermissions = computed(() => {
    const codes = getPermissions() || [];
    return codes.map(code => {
      const [resource] = code.split(':');
      return { code, resource } as unknown as FlatPermission;
    });
  });
  
  /**
   * 检查用户是否拥有指定权限
   * @param permission 权限代码或权限对象
   * @returns 是否拥有权限
   */
  const hasPermission = (permission: string | FlatPermission): boolean => {
    if (!currentUser.value) {
      return false;
    }
    
    // 超级管理员拥有所有权限
    if (userRoles.value.some(role => role.code === 'super_admin')) {
      return true;
    }
    
    const permissionCode = typeof permission === 'string' ? permission : permission.code;
    
    // 检查用户权限列表
    return userPermissions.value.some(p => p.code === permissionCode);
  };
  
  /**
   * 检查用户是否拥有指定角色
   * @param roleCode 角色代码
   * @returns 是否拥有角色
   */
  const hasRole = (roleCode: string): boolean => {
    if (!currentUser.value) {
      return false;
    }
    
    return userRoles.value.some(role => role.code === roleCode);
  };
  
  /**
   * 检查用户是否拥有任意一个指定权限
   * @param permissions 权限代码数组
   * @returns 是否拥有任意权限
   */
  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };
  
  /**
   * 检查用户是否拥有所有指定权限
   * @param permissions 权限代码数组
   * @returns 是否拥有所有权限
   */
  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };
  
  /**
   * 检查用户是否拥有任意一个指定角色
   * @param roleCodes 角色代码数组
   * @returns 是否拥有任意角色
   */
  const hasAnyRole = (roleCodes: string[]): boolean => {
    return roleCodes.some(roleCode => hasRole(roleCode));
  };
  
  /**
   * 检查用户是否拥有所有指定角色
   * @param roleCodes 角色代码数组
   * @returns 是否拥有所有角色
   */
  const hasAllRoles = (roleCodes: string[]): boolean => {
    return roleCodes.every(roleCode => hasRole(roleCode));
  };
  
  /**
   * 检查用户是否为管理员
   * @returns 是否为管理员
   */
  const isAdmin = computed(() => {
    return hasAnyRole(['super_admin', 'admin']);
  });
  
  /**
   * 检查用户是否为超级管理员
   * @returns 是否为超级管理员
   */
  const isSuperAdmin = computed(() => {
    return hasRole('super_admin');
  });
  
  /**
   * 检查用户对指定资源是否有指定操作权限
   * @param resource 资源类型
   * @param action 操作类型
   * @returns 是否有权限
   */
  const hasResourcePermission = (resource: PermissionResource, action: PermissionAction): boolean => {
    const permissionCode = `${resource}:${action}`;
    return hasPermission(permissionCode);
  };
  
  /**
   * 获取用户在指定资源上的所有权限
   * @param resource 资源类型
   * @returns 权限列表
   */
  const getResourcePermissions = (resource: PermissionResource): FlatPermission[] => {
    return userPermissions.value.filter(permission => permission.resource === resource);
  };
  
  /**
   * 获取用户的所有权限代码
   * @returns 权限代码数组
   */
  const getPermissionCodes = (): string[] => {
    return userPermissions.value.map(permission => permission.code);
  };
  
  /**
   * 获取用户的所有角色代码
   * @returns 角色代码数组
   */
  const getRoleCodes = (): string[] => {
    return userRoles.value.map(role => role.code);
  };
  
  /**
   * 检查权限并返回错误信息
   * @param permission 权限代码
   * @returns 检查结果
   */
  const checkPermissionWithMessage = (permission: string): { hasPermission: boolean; message?: string } => {
    if (!currentUser.value) {
      return {
        hasPermission: false,
        message: '用户未登录'
      };
    }
    
    const hasPermissionResult = hasPermission(permission);
    
    if (!hasPermissionResult) {
      return {
        hasPermission: false,
        message: `缺少权限：${permission}`
      };
    }
    
    return {
      hasPermission: true
    };
  };
  
  /**
   * 权限过滤器 - 根据权限过滤数组
   * @param records 要过滤的数组
   * @param getPermission 获取权限的函数
   * @returns 过滤后的数组
   */
  const filterByPermission = <T>(records: T[], getPermission: (item: T) => string): T[] => {
    return records.filter(item => hasPermission(getPermission(item)));
  };
  
  /**
   * 权限映射器 - 为数组项添加权限检查结果
   * @param records 要映射的数组
   * @param getPermission 获取权限的函数
   * @returns 添加了权限信息的数组
   */
  const mapWithPermission = <T>(records: T[], getPermission: (item: T) => string): (T & { hasPermission: boolean })[] => {
    return records.map(item => ({
      ...item,
      hasPermission: hasPermission(getPermission(item))
    }));
  };
  
  return {
    // 状态
    currentUser,
    userRoles,
    userPermissions,
    isAdmin,
    isSuperAdmin,
    
    // 权限检查方法
    hasPermission,
    hasRole,
    hasAnyPermission,
    hasAllPermissions,
    hasAnyRole,
    hasAllRoles,
    hasResourcePermission,
    
    // 权限获取方法
    getResourcePermissions,
    getPermissionCodes,
    getRoleCodes,
    
    // 高级方法
    checkPermissionWithMessage,
    filterByPermission,
    mapWithPermission
  };
}

/**
 * 权限指令工厂
 * 创建Vue指令用于模板中的权限控制
 */
export function createPermissionDirective() {
  return {
    mounted(el: HTMLElement, binding: DirectiveBinding<string | string[]>) {
      const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();
      
      const permissions = Array.isArray(binding.value) ? binding.value : [binding.value];
      let hasAccess = false;
      
      if (binding.modifiers?.any) {
        hasAccess = hasAnyPermission(permissions);
      } else if (binding.modifiers?.all) {
        hasAccess = hasAllPermissions(permissions);
      } else {
        hasAccess = hasPermission(permissions[0]);
      }
      
      if (!hasAccess) {
        el.style.display = 'none';
      }
    },
    
    updated(el: HTMLElement, binding: DirectiveBinding<string | string[]>) {
      const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();
      
      const permissions = Array.isArray(binding.value) ? binding.value : [binding.value];
      let hasAccess = false;
      
      if (binding.modifiers?.any) {
        hasAccess = hasAnyPermission(permissions);
      } else if (binding.modifiers?.all) {
        hasAccess = hasAllPermissions(permissions);
      } else {
        hasAccess = hasPermission(permissions[0]);
      }
      
      el.style.display = hasAccess ? '' : 'none';
    }
  };
}

export default usePermission;