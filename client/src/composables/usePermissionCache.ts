/**
 * 权限缓存管理组合式API
 * 提供高性能的权限缓存机制，减少API调用，提升用户体验
 */

import { ref, reactive, computed } from 'vue';
import type {
  FlatPermission,
  OptimizedRole,
  UserEffectivePermissions,
  PermissionCheckRequest,
  BatchPermissionCheckRequest
} from '@/types/permissionOptimized';
import { PermissionStatus } from '@/types/permissionOptimized';

/**
 * 缓存配置接口
 */
interface CacheConfig {
  /** 缓存过期时间(毫秒) */
  ttl: number;
  /** 最大缓存数量 */
  maxSize: number;
  /** 是否启用压缩 */
  enableCompression: boolean;
  /** 是否启用统计 */
  enableStatistics: boolean;
  /** 是否自动清理 */
  autoCleanup: boolean;
  /** 清理间隔(毫秒) */
  cleanupInterval: number;
}

/**
 * 缓存统计信息接口
 */
interface CacheStatistics {
  /** 总请求数 */
  totalRequests: number;
  /** 缓存命中数 */
  cacheHits: number;
  /** 缓存未命中数 */
  cacheMisses: number;
  /** 缓存总大小 */
  totalSize: number;
  /** 平均访问时间 */
  averageAccessTime: number;
  /** 命中率 */
  hitRate: number;
  /** 内存使用量 */
  memoryUsage: number;
}

/**
 * 缓存键前缀
 */
const CACHE_KEYS = {
  USER_PERMISSIONS: 'user_permissions_',
  USER_ROLES: 'user_roles_',
  ROLE_PERMISSIONS: 'role_permissions_',
  PERMISSION_CHECK: 'permission_check_',
  ALL_PERMISSIONS: 'all_permissions',
  ALL_ROLES: 'all_roles'
} as const;

/**
 * 默认缓存配置
 */
const DEFAULT_CACHE_CONFIG: CacheConfig = {
  ttl: 300000, // 5分钟
  maxSize: 1000,
  enableCompression: true,
  enableStatistics: true,
  autoCleanup: true,
  cleanupInterval: 60000 // 1分钟
};

/**
 * 缓存条目接口
 */
interface CacheItem<T = any> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
  compressed?: boolean;
}

/**
 * 权限缓存管理状态
 */
interface PermissionCacheState {
  cache: Map<string, CacheItem>;
  config: CacheConfig;
  statistics: CacheStatistics;
  cleanupTimer: number | null;
}

/**
 * 权限缓存管理组合式API
 */
export function usePermissionCache(config?: Partial<CacheConfig>) {
  // ==================== 响应式状态 ====================
  const state = reactive<PermissionCacheState>({
    cache: new Map(),
    config: { ...DEFAULT_CACHE_CONFIG, ...config },
    statistics: {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      totalSize: 0,
      averageAccessTime: 0,
      hitRate: 0,
      memoryUsage: 0
    },
    cleanupTimer: null
  });

  // ==================== 计算属性 ====================
  
  /**
   * 缓存命中率
   */
  const hitRate = computed(() => {
    const total = state.statistics.totalRequests;
    return total > 0 ? (state.statistics.cacheHits / total) * 100 : 0;
  });
  
  /**
   * 缓存大小
   */
  const cacheSize = computed(() => state.cache.size);
  
  /**
   * 内存使用情况
   */
  const memoryUsage = computed(() => {
    let totalSize = 0;
    state.cache.forEach(item => {
      totalSize += JSON.stringify(item.data).length;
    });
    return totalSize;
  });
  
  /**
   * 是否需要清理
   */
  const needsCleanup = computed(() => {
    return state.cache.size > state.config.maxSize * 0.8;
  });

  // ==================== 核心缓存方法 ====================
  
  /**
   * 生成缓存键
   */
  const generateCacheKey = (prefix: string, ...params: (string | number)[]): string => {
    return `${prefix}${params.join('_')}`;
  };
  
  /**
   * 压缩数据
   */
  const compressData = (data: any): string => {
    if (!state.config.enableCompression) return JSON.stringify(data);
    
    try {
      // 简单的压缩实现，实际项目中可以使用更高效的压缩算法
      const jsonString = JSON.stringify(data);
      return btoa(jsonString);
    } catch (error) {
      console.warn('数据压缩失败，使用原始数据:', error);
      return JSON.stringify(data);
    }
  };
  
  /**
   * 解压数据
   */
  const decompressData = (compressedData: string, isCompressed: boolean = false): any => {
    if (!isCompressed) return JSON.parse(compressedData);
    
    try {
      const jsonString = atob(compressedData);
      return JSON.parse(jsonString);
    } catch (error) {
      console.warn('数据解压失败:', error);
      return null;
    }
  };
  
  /**
   * 设置缓存
   */
  const setCache = <T>(key: string, data: T, customTtl?: number): void => {
    const now = Date.now();
    const ttl = customTtl || state.config.ttl;
    
    const cacheItem: CacheItem<T> = {
      data,
      timestamp: now,
      ttl,
      accessCount: 0,
      lastAccessed: now,
      compressed: state.config.enableCompression
    };
    
    // 如果启用压缩，压缩数据
    if (state.config.enableCompression) {
      try {
        const compressed = compressData(data);
        cacheItem.data = compressed as T;
      } catch (error) {
        console.warn('缓存数据压缩失败:', error);
      }
    }
    
    state.cache.set(key, cacheItem);
    
    // 更新统计信息
    if (state.config.enableStatistics) {
      state.statistics.totalSize = state.cache.size;
      state.statistics.memoryUsage = memoryUsage.value;
    }
    
    // 检查是否需要清理
    if (needsCleanup.value && state.config.autoCleanup) {
      performCleanup();
    }
  };
  
  /**
   * 获取缓存
   */
  const getCache = <T>(key: string): T | null => {
    const startTime = performance.now();
    
    // 更新统计信息
    if (state.config.enableStatistics) {
      state.statistics.totalRequests++;
    }
    
    const cacheItem = state.cache.get(key);
    
    if (!cacheItem) {
      // 缓存未命中
      if (state.config.enableStatistics) {
        state.statistics.cacheMisses++;
        updateAverageAccessTime(performance.now() - startTime);
      }
      return null;
    }
    
    const now = Date.now();
    
    // 检查是否过期
    if (now - cacheItem.timestamp > cacheItem.ttl) {
      state.cache.delete(key);
      if (state.config.enableStatistics) {
        state.statistics.cacheMisses++;
        updateAverageAccessTime(performance.now() - startTime);
      }
      return null;
    }
    
    // 更新访问信息
    cacheItem.accessCount++;
    cacheItem.lastAccessed = now;
    
    // 缓存命中
    if (state.config.enableStatistics) {
      state.statistics.cacheHits++;
      updateAverageAccessTime(performance.now() - startTime);
    }
    
    // 解压数据
    try {
      const data = decompressData(
        typeof cacheItem.data === 'string' ? cacheItem.data : JSON.stringify(cacheItem.data),
        cacheItem.compressed
      );
      return data as T;
    } catch (error) {
      console.warn('缓存数据解压失败:', error);
      state.cache.delete(key);
      return null;
    }
  };
  
  /**
   * 删除缓存
   */
  const deleteCache = (key: string): boolean => {
    const deleted = state.cache.delete(key);
    
    if (deleted && state.config.enableStatistics) {
      state.statistics.totalSize = state.cache.size;
      state.statistics.memoryUsage = memoryUsage.value;
    }
    
    return deleted;
  };
  
  /**
   * 检查缓存是否存在且未过期
   */
  const hasCache = (key: string): boolean => {
    const cacheItem = state.cache.get(key);
    if (!cacheItem) return false;
    
    const now = Date.now();
    if (now - cacheItem.timestamp > cacheItem.ttl) {
      state.cache.delete(key);
      return false;
    }
    
    return true;
  };
  
  /**
   * 清空所有缓存
   */
  const clearCache = (): void => {
    state.cache.clear();
    
    if (state.config.enableStatistics) {
      state.statistics.totalSize = 0;
      state.statistics.memoryUsage = 0;
    }
  };
  
  /**
   * 更新平均访问时间
   */
  const updateAverageAccessTime = (accessTime: number): void => {
    const currentAverage = state.statistics.averageAccessTime;
    const totalRequests = state.statistics.totalRequests;
    
    state.statistics.averageAccessTime = 
      (currentAverage * (totalRequests - 1) + accessTime) / totalRequests;
  };

  // ==================== 权限专用缓存方法 ====================
  
  /**
   * 缓存用户权限
   */
  const setCachedUserPermissions = (userId: string, permissions: UserEffectivePermissions): void => {
    const key = generateCacheKey(CACHE_KEYS.USER_PERMISSIONS, userId);
    setCache(key, permissions);
  };
  
  /**
   * 获取缓存的用户权限
   */
  const getCachedUserPermissions = (userId: string): UserEffectivePermissions | null => {
    const key = generateCacheKey(CACHE_KEYS.USER_PERMISSIONS, userId);
    return getCache<UserEffectivePermissions>(key);
  };
  
  /**
   * 缓存用户角色
   */
  const setCachedUserRoles = (userId: string, roles: OptimizedRole[]): void => {
    const key = generateCacheKey(CACHE_KEYS.USER_ROLES, userId);
    setCache(key, roles);
  };
  
  /**
   * 获取缓存的用户角色
   */
  const getCachedUserRoles = (userId: string): OptimizedRole[] | null => {
    const key = generateCacheKey(CACHE_KEYS.USER_ROLES, userId);
    return getCache<OptimizedRole[]>(key);
  };
  
  /**
   * 缓存角色权限
   */
  const setCachedRolePermissions = (roleId: string, permissions: FlatPermission[]): void => {
    const key = generateCacheKey(CACHE_KEYS.ROLE_PERMISSIONS, roleId);
    setCache(key, permissions);
  };
  
  /**
   * 获取缓存的角色权限
   */
  const getCachedRolePermissions = (roleId: string): FlatPermission[] | null => {
    const key = generateCacheKey(CACHE_KEYS.ROLE_PERMISSIONS, roleId);
    return getCache<FlatPermission[]>(key);
  };
  
  /**
   * 缓存权限检查结果
   */
  const setCachedPermissionCheck = (userId: string, permissionCode: string, result: boolean): void => {
    const key = generateCacheKey(CACHE_KEYS.PERMISSION_CHECK, userId, permissionCode);
    setCache(key, result, 60000); // 权限检查结果缓存1分钟
  };
  
  /**
   * 获取缓存的权限检查结果
   */
  const getCachedPermissionCheck = (userId: string, permissionCode: string): boolean | null => {
    const key = generateCacheKey(CACHE_KEYS.PERMISSION_CHECK, userId, permissionCode);
    return getCache<boolean>(key);
  };
  
  /**
   * 缓存所有权限
   */
  const setCachedPermissions = (permissions: FlatPermission[]): void => {
    setCache(CACHE_KEYS.ALL_PERMISSIONS, permissions, 600000); // 权限列表缓存10分钟
  };
  
  /**
   * 获取缓存的所有权限
   */
  const getCachedPermissions = (): FlatPermission[] | null => {
    return getCache<FlatPermission[]>(CACHE_KEYS.ALL_PERMISSIONS);
  };
  
  /**
   * 缓存所有角色
   */
  const setCachedRoles = (roles: OptimizedRole[]): void => {
    setCache(CACHE_KEYS.ALL_ROLES, roles, 300000); // 角色列表缓存5分钟
  };
  
  /**
   * 获取缓存的所有角色
   */
  const getCachedRoles = (): OptimizedRole[] | null => {
    return getCache<OptimizedRole[]>(CACHE_KEYS.ALL_ROLES);
  };

  // ==================== 缓存管理方法 ====================
  
  /**
   * 清除用户相关缓存
   */
  const clearUserCache = (userId: string): void => {
    const userPermissionKey = generateCacheKey(CACHE_KEYS.USER_PERMISSIONS, userId);
    const userRoleKey = generateCacheKey(CACHE_KEYS.USER_ROLES, userId);
    
    deleteCache(userPermissionKey);
    deleteCache(userRoleKey);
    
    // 清除该用户的所有权限检查缓存
    const keysToDelete: string[] = [];
    state.cache.forEach((_, key) => {
      if (key.startsWith(generateCacheKey(CACHE_KEYS.PERMISSION_CHECK, userId))) {
        keysToDelete.push(key);
      }
    });
    
    keysToDelete.forEach(key => deleteCache(key));
  };
  
  /**
   * 清除角色相关缓存
   */
  const clearRoleCache = (roleId?: string): void => {
    if (roleId) {
      const rolePermissionKey = generateCacheKey(CACHE_KEYS.ROLE_PERMISSIONS, roleId);
      deleteCache(rolePermissionKey);
    }
    
    // 清除所有角色缓存
    deleteCache(CACHE_KEYS.ALL_ROLES);
    
    // 清除所有用户权限缓存（因为角色变更会影响用户权限）
    const keysToDelete: string[] = [];
    state.cache.forEach((_, key) => {
      if (key.startsWith(CACHE_KEYS.USER_PERMISSIONS) || 
          key.startsWith(CACHE_KEYS.USER_ROLES) ||
          key.startsWith(CACHE_KEYS.PERMISSION_CHECK)) {
        keysToDelete.push(key);
      }
    });
    
    keysToDelete.forEach(key => deleteCache(key));
  };
  
  /**
   * 清除权限相关缓存
   */
  const clearPermissionCache = (): void => {
    // 清除所有权限相关缓存
    clearCache();
  };
  
  /**
   * 执行缓存清理
   */
  const performCleanup = (): void => {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    // 清理过期缓存
    state.cache.forEach((item, key) => {
      if (now - item.timestamp > item.ttl) {
        keysToDelete.push(key);
      }
    });
    
    // 如果仍然超过最大大小，清理最少使用的缓存
    if (state.cache.size - keysToDelete.length > state.config.maxSize) {
      const sortedEntries = Array.from(state.cache.entries())
        .filter(([key]) => !keysToDelete.includes(key))
        .sort(([, a], [, b]) => {
          // 按访问次数和最后访问时间排序
          const scoreA = a.accessCount * 0.7 + (now - a.lastAccessed) * 0.3;
          const scoreB = b.accessCount * 0.7 + (now - b.lastAccessed) * 0.3;
          return scoreA - scoreB;
        });
      
      const excessCount = state.cache.size - keysToDelete.length - state.config.maxSize;
      for (let i = 0; i < excessCount && i < sortedEntries.length; i++) {
        keysToDelete.push(sortedEntries[i][0]);
      }
    }
    
    // 删除标记的缓存
    keysToDelete.forEach(key => deleteCache(key));
    
    console.log(`缓存清理完成，删除了 ${keysToDelete.length} 个缓存项`);
  };
  
  /**
   * 启动自动清理
   */
  const startAutoCleanup = (): void => {
    if (state.cleanupTimer) return;
    
    state.cleanupTimer = window.setInterval(() => {
      if (needsCleanup.value) {
        performCleanup();
      }
    }, state.config.cleanupInterval);
  };
  
  /**
   * 停止自动清理
   */
  const stopAutoCleanup = (): void => {
    if (state.cleanupTimer) {
      clearInterval(state.cleanupTimer);
      state.cleanupTimer = null;
    }
  };
  
  /**
   * 检查缓存是否过期
   */
  const isCacheExpired = (key: string): boolean => {
    const cacheItem = state.cache.get(key);
    if (!cacheItem) return true;
    
    const now = Date.now();
    return now - cacheItem.timestamp > cacheItem.ttl;
  };
  
  /**
   * 获取缓存统计信息
   */
  const getCacheStatistics = (): CacheStatistics => {
    return {
      ...state.statistics,
      hitRate: hitRate.value,
      totalSize: cacheSize.value,
      memoryUsage: memoryUsage.value
    };
  };
  
  /**
   * 更新缓存配置
   */
  const updateCacheConfig = (newConfig: Partial<CacheConfig>): void => {
    state.config = { ...state.config, ...newConfig };
    
    // 重启自动清理
    if (state.config.autoCleanup) {
      stopAutoCleanup();
      startAutoCleanup();
    } else {
      stopAutoCleanup();
    }
  };
  
  /**
   * 预热缓存
   */
  const warmupCache = async (userId: string): Promise<void> => {
    // 这里可以预加载用户常用的权限数据
    console.log(`开始为用户 ${userId} 预热缓存`);
    
    // 实际实现中，可以调用API预加载数据
    // 例如：预加载用户权限、角色等
  };

  // ==================== 初始化和清理 ====================
  
  // 启动自动清理
  if (state.config.autoCleanup) {
    startAutoCleanup();
  }
  
  // 页面卸载时清理定时器
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', stopAutoCleanup);
  }

  // ==================== 返回API ====================
  
  return {
    // 状态
    cacheSize,
    hitRate,
    memoryUsage,
    needsCleanup,
    
    // 基础缓存方法
    setCache,
    getCache,
    deleteCache,
    hasCache,
    clearCache,
    
    // 权限专用缓存方法
    setCachedUserPermissions,
    getCachedUserPermissions,
    setCachedUserRoles,
    getCachedUserRoles,
    setCachedRolePermissions,
    getCachedRolePermissions,
    setCachedPermissionCheck,
    getCachedPermissionCheck,
    setCachedPermissions,
    getCachedPermissions,
    setCachedRoles,
    getCachedRoles,
    
    // 缓存管理方法
    clearUserCache,
    clearRoleCache,
    clearPermissionCache,
    performCleanup,
    startAutoCleanup,
    stopAutoCleanup,
    isCacheExpired,
    getCacheStatistics,
    updateCacheConfig,
    warmupCache
  };
}

/**
 * 权限缓存工具函数
 */
export const permissionCacheUtils = {
  /**
   * 计算缓存键的哈希值
   */
  hashCacheKey: (key: string): string => {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      const char = key.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    return hash.toString(36);
  },
  
  /**
   * 格式化缓存大小
   */
  formatCacheSize: (bytes: number): string => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(2)} ${units[unitIndex]}`;
  },
  
  /**
   * 格式化命中率
   */
  formatHitRate: (rate: number): string => {
    return `${rate.toFixed(2)}%`;
  },
  
  /**
   * 获取缓存健康状态
   */
  getCacheHealth: (statistics: CacheStatistics): 'excellent' | 'good' | 'fair' | 'poor' => {
    const hitRate = statistics.hitRate;
    
    if (hitRate >= 90) return 'excellent';
    if (hitRate >= 75) return 'good';
    if (hitRate >= 50) return 'fair';
    return 'poor';
  }
};

export default usePermissionCache;