/**
 * 前端缓存工具类
 * 提供内存缓存和localStorage缓存功能
 */

interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

class CacheManager {
  private memoryCache = new Map<string, CacheItem<any>>();
  private readonly defaultExpiry = 5 * 60 * 1000; // 5分钟

  /**
   * 设置缓存
   * @param key 缓存键
   * @param data 缓存数据
   * @param expiry 过期时间（毫秒），默认5分钟
   * @param useLocalStorage 是否使用localStorage持久化
   */
  set<T>(key: string, data: T, expiry: number = this.defaultExpiry, useLocalStorage: boolean = false): void {
    const timestamp = Date.now();
    const cacheItem: CacheItem<T> = {
      data,
      timestamp,
      expiry: timestamp + expiry
    };

    // 内存缓存
    this.memoryCache.set(key, cacheItem);

    // localStorage缓存
    if (useLocalStorage) {
      try {
        localStorage.setItem(`cache_${key}`, JSON.stringify(cacheItem));
      } catch (error) {
        console.warn('localStorage缓存设置失败:', error);
      }
    }
  }

  /**
   * 获取缓存
   * @param key 缓存键
   * @param checkLocalStorage 是否检查localStorage
   * @returns 缓存数据或null
   */
  get<T>(key: string, checkLocalStorage: boolean = false): T | null {
    const now = Date.now();

    // 先检查内存缓存
    const memoryCacheItem = this.memoryCache.get(key);
    if (memoryCacheItem && memoryCacheItem.expiry > now) {
      return memoryCacheItem.data;
    }

    // 检查localStorage缓存
    if (checkLocalStorage) {
      try {
        const localStorageItem = localStorage.getItem(`cache_${key}`);
        if (localStorageItem) {
          const cacheItem: CacheItem<T> = JSON.parse(localStorageItem);
          if (cacheItem.expiry > now) {
            // 恢复到内存缓存
            this.memoryCache.set(key, cacheItem);
            return cacheItem.data;
          } else {
            // 过期，删除localStorage缓存
            localStorage.removeItem(`cache_${key}`);
          }
        }
      } catch (error) {
        console.warn('localStorage缓存读取失败:', error);
      }
    }

    // 清理过期的内存缓存
    if (memoryCacheItem && memoryCacheItem.expiry <= now) {
      this.memoryCache.delete(key);
    }

    return null;
  }

  /**
   * 删除缓存
   * @param key 缓存键
   */
  delete(key: string): void {
    this.memoryCache.delete(key);
    try {
      localStorage.removeItem(`cache_${key}`);
    } catch (error) {
      console.warn('localStorage缓存删除失败:', error);
    }
  }

  /**
   * 清空所有缓存
   */
  clear(): void {
    this.memoryCache.clear();
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.warn('localStorage缓存清空失败:', error);
    }
  }

  /**
   * 清理过期缓存
   */
  cleanup(): void {
    const now = Date.now();
    
    // 清理内存缓存
    for (const [key, item] of this.memoryCache.entries()) {
      if (item.expiry <= now) {
        this.memoryCache.delete(key);
      }
    }

    // 清理localStorage缓存
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('cache_')) {
          try {
            const item = JSON.parse(localStorage.getItem(key) || '');
            if (item.expiry <= now) {
              localStorage.removeItem(key);
            }
          } catch (error) {
            // 解析失败，删除该项
            localStorage.removeItem(key);
          }
        }
      });
    } catch (error) {
      console.warn('localStorage缓存清理失败:', error);
    }
  }

  /**
   * 获取缓存统计信息
   */
  getStats(): { memoryCount: number; localStorageCount: number } {
    let localStorageCount = 0;
    try {
      const keys = Object.keys(localStorage);
      localStorageCount = keys.filter(key => key.startsWith('cache_')).length;
    } catch (error) {
      console.warn('获取localStorage缓存统计失败:', error);
    }

    return {
      memoryCount: this.memoryCache.size,
      localStorageCount
    };
  }
}

// 创建全局缓存管理器实例
export const cacheManager = new CacheManager();

// 定期清理过期缓存（每10分钟）
setInterval(() => {
  cacheManager.cleanup();
}, 10 * 60 * 1000);

/**
 * 缓存装饰器工厂
 * @param expiry 过期时间（毫秒）
 * @param useLocalStorage 是否使用localStorage
 * @returns 装饰器函数
 */
export function cached(expiry: number = 5 * 60 * 1000, useLocalStorage: boolean = false) {
  return function <T extends (...args: any[]) => Promise<any>>(
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      // 生成缓存键
      const cacheKey = `${propertyKey}_${JSON.stringify(args)}`;
      
      // 尝试从缓存获取
      const cachedResult = cacheManager.get(cacheKey, useLocalStorage);
      if (cachedResult !== null) {
        return cachedResult;
      }

      // 执行原方法
      const result = await originalMethod.apply(this, args);
      
      // 缓存结果
      cacheManager.set(cacheKey, result, expiry, useLocalStorage);
      
      return result;
    };

    return descriptor;
  };
}

export default cacheManager;