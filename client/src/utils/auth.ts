/**
 * 认证工具函数
 * 提供用户认证相关的工具函数
 */
import { localStorageService, sessionStorageService } from './storage';
import { showErrorToast, showSuccessToast } from './toast';
import router from '@/router';
import store from '@/store';
import { authApi } from '@/api/auth';
import type { LoginRequest, User } from '@/api/auth';

const devLog = (...args: any[]) => { if (process.env.NODE_ENV !== 'production') { console.log(...args); } };

// 记住的账户信息接口
interface RememberedAccount {
  username: string;
  password: string;
  remember: boolean;
}

// Token 存储键名
const TOKEN_KEY = 'token';
// 用户信息存储键名
const USER_KEY = 'user';
// 权限信息存储键名
const PERMISSIONS_KEY = 'permissions';
// 记住的账户信息存储键名
const REMEMBERED_ACCOUNT_KEY = 'remembered_account';

/**
 * 获取 Token
 * @returns Token 字符串或 null
 */
export const getToken = (): string | null => {
  return localStorageService.get<string>(TOKEN_KEY);
};

/**
 * 格式化Token用于显示
 * 将Token截断并添加省略号，用于UI显示
 * @param token 完整Token
 * @param prefixLength 前缀长度，默认为6
 * @param suffixLength 后缀长度，默认为4
 * @returns 格式化后的Token
 */
export const formatTokenForDisplay = (token: string | null, prefixLength: number = 6, suffixLength: number = 4): string => {
  if (!token) return '无';
  if (token.length <= prefixLength + suffixLength) return token;
  
  const prefix = token.substring(0, prefixLength);
  const suffix = token.substring(token.length - suffixLength);
  
  return `${prefix}...${suffix}`;
};

/**
 * 设置 Token
 * @param token Token 字符串
 */
export const setToken = (token: string): void => {
  localStorageService.set(TOKEN_KEY, token);
};

/**
 * 移除 Token
 */
export const removeToken = (): void => {
  localStorageService.remove(TOKEN_KEY);
};

/**
 * 获取用户信息
 * @returns 用户信息对象或 null
 */
export const getUser = (): User | null => {
  return localStorageService.get<User>(USER_KEY);
};

/**
 * 设置用户信息
 * @param user 用户信息对象
 */
export const setUser = (user: User): void => {
  localStorageService.set(USER_KEY, user);
};

/**
 * 移除用户信息
 */
export const removeUser = (): void => {
  localStorageService.remove(USER_KEY);
};

/**
 * 获取用户权限
 * @returns 权限数组或 null
 */
export const getPermissions = (): string[] => {
  return localStorageService.get<string[]>(PERMISSIONS_KEY) || [];
};

/**
 * 保存记住的账户信息
 */
export const setRememberedAccount = (account: RememberedAccount): void => {
  if (account.remember) {
    localStorageService.set(REMEMBERED_ACCOUNT_KEY, account);
  } else {
    removeRememberedAccount();
  }
};

/**
 * 获取记住的账户信息
 */
export const getRememberedAccount = (): RememberedAccount | null => {
  return localStorageService.get<RememberedAccount>(REMEMBERED_ACCOUNT_KEY);
};

/**
 * 移除记住的账户信息
 */
export const removeRememberedAccount = (): void => {
  localStorageService.remove(REMEMBERED_ACCOUNT_KEY);
};

/**
 * 设置用户权限
 * @param permissions 权限数组
 */
export const setPermissions = (permissions: string[]): void => {
  localStorageService.set(PERMISSIONS_KEY, permissions);
};

/**
 * 移除用户权限
 */
export const removePermissions = (): void => {
  localStorageService.remove(PERMISSIONS_KEY);
};

/**
 * 检查用户是否已登录
 * @returns 是否已登录
 */
export const isAuthenticated = (): boolean => {
  return !!getToken();
};


/**
 * 检查用户是否有指定权限
 * @param permission 权限标识
 * @returns 是否有权限
 */
export const hasPermission = (permission: string): boolean => {
  const permissions = getPermissions();
  const user = getUser() as any;
  const role = user?.role;
  const isAdminRole = role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'super_admin' || role === 'admin';
  if (isAdminRole) return true;
  return permissions.includes(permission) || permissions.includes('admin');
};

/**
 * 检查用户是否有指定权限中的任意一个
 * @param permissionList 权限标识列表
 * @returns 是否有权限
 */
export const hasAnyPermission = (permissionList: string[]): boolean => {
  const permissions = getPermissions();
  const user = getUser() as any;
  const role = user?.role;
  const isAdminRole = role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'super_admin' || role === 'admin';
  if (isAdminRole || permissions.includes('admin')) return true;
  return permissionList.some(permission => permissions.includes(permission));
};

/**
 * 检查用户是否有指定权限中的所有权限
 * @param permissionList 权限标识列表
 * @returns 是否有权限
 */
export const hasAllPermissions = (permissionList: string[]): boolean => {
  const permissions = getPermissions();
  const user = getUser() as any;
  const role = user?.role;
  const isAdminRole = role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'super_admin' || role === 'admin';
  if (isAdminRole || permissions.includes('admin')) return true;
  return permissionList.every(permission => permissions.includes(permission));
};

/**
 * 登录
 * @param username 用户名
 * @param password 密码
 * @param remember 是否记住登录状态
 * @returns 登录结果
 */
export const login = async (username: string, password: string, remember: boolean = false): Promise<any> => {
  try {
    devLog('🔐 开始登录流程:', { username, remember });
    
    // 只向API传递用户名和密码，不传递remember参数
    const loginRequest: LoginRequest = { username, password };
    const response = await authApi.login(loginRequest);
    
    devLog('🔐 登录API响应:', response);
    
    if (!response.data) {
      throw new Error('登录响应数据为空');
    }
    
    const { access_token, user, permissions } = response.data;
    
    if (!access_token) {
      throw new Error('登录响应中缺少访问令牌');
    }
    
    if (!user) {
      throw new Error('登录响应中缺少用户信息');
    }
    
    console.log('🔐 登录返回的用户信息:', {
      userId: user?.id,
      username: user?.username,
      role: user?.role,
      name: user?.name
    });
      
    // 存储token和权限信息
    setToken(access_token);
    setPermissions(permissions || []);
    
    devLog('🔐 已存储登录token和权限到localStorage');
    
    // 保存记住的账户信息（前端功能）
    setRememberedAccount({
      username,
      password,
      remember
    });
    
    // 更新 Vuex 状态中的token
    store.commit('SET_TOKEN', access_token);
    
    devLog('🔐 已更新Vuex状态');
    
    // 调用获取最新用户信息接口，确保头像等数据是最新的
    try {
      devLog('🔐 调用 /auth/me 接口获取最新用户信息...');
      const currentUserResponse = await authApi.getCurrentUser();
      
      devLog('🔐 /auth/me 接口响应:', currentUserResponse);
      
      if (currentUserResponse.data) {
        const updatedUser = currentUserResponse.data;
        
        console.log('🔐 /auth/me 返回的用户信息:', {
          userId: updatedUser?.id,
          username: updatedUser?.username,
          role: updatedUser?.role,
          name: updatedUser?.name
        });
        
        // 比较角色是否发生变化
        if (user && user.role && updatedUser && updatedUser.role && user.role !== updatedUser.role) {
          console.warn('⚠️ 用户角色发生变化!', {
            登录时角色: user.role,
            最新角色: updatedUser.role
          });
        }

        setUser(updatedUser);
        store.commit('SET_USER', updatedUser);
        
        devLog('🔐 已更新用户信息');
      }
    } catch (getCurrentUserError) {
      console.warn('⚠️ 获取最新用户信息失败，使用登录时返回的用户信息:', getCurrentUserError);
      // 如果获取最新用户信息失败，继续使用登录时返回的用户信息
      if (user) {
        setUser(user);
        store.commit('SET_USER', user);
      } else {
        console.error('❌ 登录时返回的用户信息也为空，无法设置用户信息');
      }
    }
    
    devLog('🔐 登录流程完成');
    return response;

  } catch (error: any) {
    console.error('❌ 登录失败:', error);
    showErrorToast(error.message || '登录失败');
    throw error;
  }
};

/**
 * 注册功能已隐藏，后期需要时可重新启用
 * @param userData 用户注册数据
 * @returns 注册结果
 */
// export const register = async (userData: any): Promise<any> => {
//   try {
//     console.log('开始调用注册接口');
//     const response = await http.post('/users/register', userData);
//     console.log('注册接口调用成功', response);
//     return response;
//   } catch (error: any) {
//     console.error('注册接口调用失败', error);
//     showErrorToast(error.message || '注册失败');
//     throw error;
//   }
// };

/**
 * 登出 - 前后端结合的安全退出方案
 * @param force 是否强制退出（不调用后端接口）
 */
export const logout = async (force: boolean = false): Promise<void> => {
  console.log('🚪 开始退出登录流程', { force });
  
  // 检查是否有有效的token（除非是强制退出）
  if (!force) {
    const currentToken = getToken();
    if (!currentToken) {
      console.warn('⚠️ 没有有效的token，无法正常退出登录');
      showErrorToast('没有有效的登录信息，无法正常退出登录');
      return;
    }
    
    // 检查用户是否已登录
    if (!isAuthenticated()) {
      console.warn('⚠️ 用户未登录，无法正常退出登录');
      showErrorToast('用户未登录，无法正常退出登录');
      return;
    }
  }
  
  // 1. 立即清除前端状态，确保用户体验
  const immediateCleanup = () => {
    console.log('🧹 立即清除前端认证状态');
    clearAuth();
    
    // 清除所有可能的缓存数据
    clearAllAuthCache();
    
    // 重置 Vuex 状态
    store.commit('LOGOUT');
    store.commit('CLEAR_NOTIFICATIONS');
    
    console.log('✅ 前端认证状态已清除');
  };

  // 如果是强制退出，直接清理并跳转
  if (force) {
    immediateCleanup();
    router.push('/login');
    return;
  }

  // 2. 调用后端退出接口
  try {
    console.log('📡 调用后端退出接口');
    await authApi.logout();
    console.log('✅ 后端退出接口调用成功');
    
    // 后端调用成功后，清除前端状态
    immediateCleanup();
    
    // 跳转到登录页
    router.push('/login');
    
    // 显示退出成功提示
    showSuccessToast('已安全退出登录');
    
  } catch (error: any) {
    console.error('❌ 后端退出接口调用失败:', error);
    
    // 退出失败时，只显示提示信息，不跳转到登录页
    const errorMessage = error?.response?.data?.message || error?.message || '退出登录失败，请重试';
    console.error('Logout failed:', errorMessage);
    
    // 显示错误提示给用户
    showErrorToast(errorMessage);
  }
};

/**
 * 清除认证信息
 */
export const clearAuth = (): void => {
  // 清除本地存储的认证信息
  removeToken();
  removeUser();
  removePermissions();
  
  // 清除 Vuex 状态
  store.commit('SET_USER', null);
  store.commit('SET_TOKEN', null);
  // 权限通过localStorage清除，无需单独的mutation
};

/**
 * 清除所有认证相关的缓存数据
 */
export const clearAllAuthCache = (): void => {
  try {
    // 清除所有可能的认证相关 localStorage 项
    const authKeys = [
      'token',
      'user',
      'permissions',
      'refresh_token',
      'remember_token',
      'user_preferences',
      'last_login_time',
      'session_id'
    ];
    authKeys.forEach(key => {
      localStorageService.remove(key);
    });
  
    // 清除所有可能的认证相关 sessionStorage 项
    const sessionKeys = [
      'temp_token',
      'login_state',
      'auth_redirect'
    ];
    sessionKeys.forEach(key => {
      sessionStorageService.remove(key);
    });
  
    // 清除记住的账户信息
    removeRememberedAccount();
  
    devLog('🧹 已清除所有认证缓存数据');
  } catch (error) {
    console.warn('⚠️ 清除缓存时发生错误:', error);
  }
};

/**
 * 刷新 Token
 * @returns 新的 Token
 */
export const refreshToken = async (): Promise<string> => {
  try {
    // 通过 TokenManager 统一处理刷新，避免 http/axios 拦截器循环依赖
    const { tokenManager } = await import('./tokenManager');
    const token = await tokenManager.refreshToken();
    // 同步 Vuex 状态（localStorage 已由 tokenManager.setToken 写入）
    store.commit('SET_TOKEN', token);
    return token;
  } catch (error: any) {
    showErrorToast(error.message || 'Token 刷新失败');
    // 刷新失败，确保登出与清理
    await logout();
    throw error;
  }
};

/**
 * 获取当前用户信息
 * @returns 用户信息
 */
export const getCurrentUser = async (): Promise<any> => {
  try {
    const response = await authApi.getCurrentUser();
    const user = response.data;
    const permissions: string[] = [];
    
    // 更新用户信息和权限
    setUser(user);
    setPermissions(permissions || []);
    
    // 更新 Vuex 状态
    store.commit('SET_USER', user);
    // 权限通过localStorage存储，无需单独的mutation
    
    return user;
  } catch (error: any) {
    showErrorToast(error.message || '获取用户信息失败');
    throw error;
  }
};

/**
 * 修改密码
 * @param oldPassword 旧密码
 * @param newPassword 新密码
 * @returns 修改结果
 */
export const changePassword = async (oldPassword: string, newPassword: string): Promise<any> => {
  try {
    return await authApi.changePassword({ currentPassword: oldPassword, newPassword });
  } catch (error: any) {
    showErrorToast(error.message || '修改密码失败');
    throw error;
  }
};

/**
 * 忘记密码 - 发送重置链接 - 功能已隐藏，后期需要时可重新启用
 * @param email 邮箱
 * @returns 发送结果
 */
// export const forgotPassword = async (email: string): Promise<any> => {
//   try {
//     return await http.post('/auth/forgot-password', { email });
//   } catch (error: any) {
//     showErrorToast(error.message || '发送重置链接失败');
//     throw error;
//   }
// };

/**
 * 重置密码
 * @param token 重置 Token
 * @param newPassword 新密码
 * @returns 重置结果
 */
export const resetPassword = async (token: string, newPassword: string): Promise<any> => {
  try {
    return await authApi.resetPassword({ token, password: newPassword });
  } catch (error: any) {
    showErrorToast(error.message || '重置密码失败');
    throw error;
  }
};

// 默认导出所有认证工具函数
export default {
  getToken,
  setToken,
  removeToken,
  getUser,
  setUser,
  removeUser,
  getPermissions,
  setPermissions,
  removePermissions,
  isAuthenticated,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  login,
  // register, // 注册功能已隐藏
  logout,
  refreshToken,
  getCurrentUser,
  changePassword,
  // forgotPassword, // 忘记密码功能已隐藏
  resetPassword
};