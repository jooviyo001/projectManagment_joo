/**
 * 本地存储工具函数
 */

/**
 * 本地存储服务
 */
export const localStorageService = {
  /**
   * 设置本地存储
   * @param key 键名
   * @param value 值
   */
  set<T>(key: string, value: T): void {
    try {
      const stringValue = JSON.stringify(value);
      localStorage.setItem(key, stringValue);
    } catch (error) {
      console.error('Error setting localStorage key:', key, error);
    }
  },

  /**
   * 获取本地存储
   * @param key 键名
   * @returns 存储的值
   */
  get<T>(key: string): T | null {
    try {
      const value = localStorage.getItem(key);
      if (value === null) {
        return null;
      }
      
      // 尝试解析 JSON，如果失败则返回原始字符串值
      try {
        return JSON.parse(value) as T;
      } catch (parseError) {
        // 如果不是有效的 JSON，直接返回字符串值
        return value as T;
      }
    } catch (error) {
      console.error('Error getting localStorage key:', key, error);
      return null;
    }
  },

  /**
   * 移除本地存储
   * @param key 键名
   */
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing localStorage key:', key, error);
    }
  },

  /**
   * 清空所有本地存储
   */
  clear(): void {
    try {
      localStorage.clear();
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  }
};

/**
 * 会话存储服务
 */
export const sessionStorageService = {
  /**
   * 设置会话存储
   * @param key 键名
   * @param value 值
   */
  set<T>(key: string, value: T): void {
    try {
      const stringValue = JSON.stringify(value);
      sessionStorage.setItem(key, stringValue);
    } catch (error) {
      console.error('Error setting sessionStorage key:', key, error);
    }
  },

  /**
   * 获取会话存储
   * @param key 键名
   * @returns 存储的值
   */
  get<T>(key: string): T | null {
    try {
      const value = sessionStorage.getItem(key);
      if (value === null) {
        return null;
      }
      
      // 尝试解析 JSON，如果失败则返回原始字符串值
      try {
        return JSON.parse(value) as T;
      } catch (parseError) {
        // 如果不是有效的 JSON，直接返回字符串值
        return value as T;
      }
    } catch (error) {
      console.error('Error getting sessionStorage key:', key, error);
      return null;
    }
  },

  /**
   * 移除会话存储
   * @param key 键名
   */
  remove(key: string): void {
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing sessionStorage key:', key, error);
    }
  },

  /**
   * 清空所有会话存储
   */
  clear(): void {
    try {
      sessionStorage.clear();
    } catch (error) {
      console.error('Error clearing sessionStorage:', error);
    }
  }
};

export default {
  localStorageService,
  sessionStorageService
};