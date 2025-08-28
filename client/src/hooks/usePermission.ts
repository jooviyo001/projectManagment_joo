import { computed } from 'vue';
import { localStorageService } from '@/utils/storage';
import type { User } from '@/types/user';

/**
 * 权限管理钩子
 */
export function usePermission() {
  // 获取当前用户信息
  const getCurrentUser = (): User | null => {
    return localStorageService.get<User>('user');
  };

  // 获取用户权限列表
  const getUserPermissions = (): string[] => {
    const user = getCurrentUser();
    if (!user) return [];
    
    // 如果用户有角色，返回角色的权限
    if (user.roles && user.roles.length > 0) {
      const permissions: string[] = [];
      user.roles.forEach(role => {
        if (role.permissions) {
          role.permissions.forEach(permission => {
            if (!permissions.includes(permission.code)) {
              permissions.push(permission.code);
            }
          });
        }
      });
      return permissions;
    }
    
    // 如果用户直接有权限，返回用户权限
    if (user.permissions) {
      return user.permissions.map(p => p.code);
    }
    
    return [];
  };

  // 检查是否有指定权限
  const hasPermission = (permission: string): boolean => {
    const user = getCurrentUser();
    if (!user) return false;
    
    // 超级管理员拥有所有权限
    if (user.isSuperAdmin || user.role === 'admin') {
      return true;
    }
    
    const permissions = getUserPermissions();
    return permissions.includes(permission);
  };

  // 检查是否有任意一个权限
  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };

  // 检查是否有所有权限
  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };

  // 检查是否是管理员
  const isAdmin = computed(() => {
    const user = getCurrentUser();
    return user?.isSuperAdmin || user?.role === 'admin' || false;
  });

  // 检查是否是超级管理员
  const isSuperAdmin = computed(() => {
    const user = getCurrentUser();
    return user?.isSuperAdmin || false;
  });

  // 获取当前用户
  const currentUser = computed(() => getCurrentUser());

  // 获取用户权限列表（响应式）
  const permissions = computed(() => getUserPermissions());

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
    isSuperAdmin,
    currentUser,
    permissions
  };
}

export default usePermission;