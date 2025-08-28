import { createStore } from 'vuex';
import { localStorageService } from '../utils/storage';
// 由于http未被使用，暂时移除该导入
const devLog = (...args: any[]) => { if (process.env.NODE_ENV !== 'production') { console.log(...args); } };

export interface RootState {
  user: any;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  theme: 'light' | 'dark' | 'system';
  notifications: any[];
  // 添加重定向路径状态
  redirectPath: string | null;
  // 菜单缓存
  menuCache: {
    menus: any[];
    timestamp: number;
    userId: string | null;
  };
}

export default createStore<RootState>({
  state: {
    user: localStorageService.get('user') || null,
    token: localStorageService.get('token') || null,
    isAuthenticated: !!localStorageService.get('token'),
    loading: false,
    theme: localStorageService.get('theme') || 'system', // 从本地存储获取主题，默认为跟随系统
    notifications: [],
    // 初始化重定向路径
    redirectPath: null,
    // 菜单缓存初始化
    menuCache: {
      menus: [],
      timestamp: 0,
      userId: null
    }
  },
  getters: {
    isAuthenticated: state => state.isAuthenticated,
    currentUser: state => state.user,
    userRole: state => state.user?.role || 'user',
    hasNotifications: state => state.notifications.length > 0,
    // 检查用户是否为超级管理员
    isSuperAdmin: state => {
      return state.user?.role === 'super_admin';
    },
    // 检查用户是否为系统管理员
    isSystemAdmin: state => {
      return state.user?.role === 'admin' || state.user?.role === 'super_admin';
    },
    // 检查用户是否有权限访问系统管理功能
    canAccessSystemManagement: state => {
      const role = state.user?.role;
      return role === 'super_admin' || role === 'admin';
    },
    // 检查用户是否有权限访问人员管理页面
    canAccessPersonnel: state => {
      const role = state.user?.role;
      return role === 'super_admin' || role === 'admin';
    },
    // 检查用户是否有权限访问组织管理页面
    canAccessOrganization: state => {
      const role = state.user?.role;
      return role === 'super_admin' || role === 'admin';
    },
    // 检查用户是否有特定权限
    hasPermission: (state, getters) => (permission) => {
      if (!state.user) return false;
      
      // 超级管理员拥有所有权限
      if (getters.isSuperAdmin) return true;
      
      const role = state.user.role;
      
      // 基本权限 - 所有已登录用户可访问
      const basicPermissions = [
        'dashboard:read',
        'project:read',
        'task:read', 'task:create', 'task:update',
        'defect:read', 'defect:create', 'defect:update',
        'document:read'
      ];
      
      if (basicPermissions.includes(permission)) {
        return !!state.user;
      }
      
      // 系统管理权限 - 仅超级管理员和系统管理员
      const systemManagementPermissions = [
        'user:read', 'user:create', 'user:update', 'user:delete',
        'role:read', 'role:create', 'role:update', 'role:delete',
        'permission:read', 'permission:create', 'permission:update', 'permission:delete',
        'organization:read', 'organization:create', 'organization:update', 'organization:delete',
        'position:read', 'position:create', 'position:update', 'position:delete',
        'system:settings'
      ];
      
      if (systemManagementPermissions.includes(permission)) {
        return getters.canAccessSystemManagement;
      }
      
      // 项目管理权限 - 项目经理及以上
      const projectManagementPermissions = [
        'project:create', 'project:update', 'project:delete',
        'task:delete', 'defect:delete',
        'document:create', 'document:update', 'document:delete'
      ];
      
      if (projectManagementPermissions.includes(permission)) {
        return role === 'super_admin' || role === 'admin' || role === 'manager';
      }
      
      // 其他权限默认拒绝
      return false;
    },
    // 获取用户可访问的菜单项（缓存机制）
    accessibleMenus: (state, getters) => {
      if (!state.user) return [];
      
      const currentUserId = state.user.id;
      const cacheExpireTime = 5 * 60 * 1000; // 5分钟缓存
      const now = Date.now();
      
      // 检查缓存是否有效
      if (state.menuCache.userId === currentUserId && 
          state.menuCache.timestamp > 0 && 
          (now - state.menuCache.timestamp) < cacheExpireTime) {
        return state.menuCache.menus;
      }
      
      const menus: Array<{key: string, permission: string, title: string}> = [];
      
      // 基础菜单 - 所有用户可见
      menus.push(
        { key: 'dashboard', permission: 'dashboard:read', title: '仪表盘' },
        { key: 'projects', permission: 'project:read', title: '项目管理' },
        { key: 'tasks', permission: 'task:read', title: '任务管理' },
        { key: 'defects', permission: 'defect:read', title: '缺陷管理' },
        { key: 'documents', permission: 'document:read', title: '文档管理' }
      );
      
      // 系统管理菜单 - 仅超级管理员和系统管理员可见
      if (getters.canAccessSystemManagement) {
        menus.push(
          { key: 'users', permission: 'user:read', title: '用户管理' },
          { key: 'roles', permission: 'role:read', title: '角色管理' },
          { key: 'permissions', permission: 'permission:read', title: '权限管理' },
          { key: 'organization', permission: 'organization:read', title: '组织管理' },
          { key: 'positions', permission: 'position:read', title: '职位管理' },
          { key: 'system-settings', permission: 'system:settings', title: '系统设置' }
        );
      }
      
      const filteredMenus = menus.filter(menu => getters.hasPermission(menu.permission));
      
      // 更新缓存（通过mutation）
      // 注意：这里不能直接调用mutation，需要在组件中调用
      return filteredMenus;
    }
  },
  mutations: {
    SET_USER(state, user) {
      state.user = user;
      localStorageService.set('user', user);
    },
    SET_TOKEN(state, token) {
      devLog('设置token:', token);
      state.token = token;
      state.isAuthenticated = !!token;
      devLog('更新认证状态:', state.isAuthenticated);
      localStorageService.set('token', token);
    },
    LOGOUT(state) {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      localStorageService.remove('user');
      localStorageService.remove('token');
    },
    SET_LOADING(state, status) {
      state.loading = status;
    },
    ADD_NOTIFICATION(state, notification) {
      state.notifications.push(notification);
    },
    REMOVE_NOTIFICATION(state, id) {
      state.notifications = state.notifications.filter(n => n.id !== id);
    },
    CLEAR_NOTIFICATIONS(state) {
      state.notifications = [];
    },
    setRedirectPath(state, path) {
      state.redirectPath = path;
    },
    SET_THEME(state, theme: 'light' | 'dark' | 'system') {
      state.theme = theme;
      localStorageService.set('theme', theme);
    },
    // 菜单缓存相关mutations
    SET_MENU_CACHE(state, { menus, userId }) {
      state.menuCache = {
        menus,
        timestamp: Date.now(),
        userId
      };
    },
    CLEAR_MENU_CACHE(state) {
      state.menuCache = {
        menus: [],
        timestamp: 0,
        userId: null
      };
    }
  },
  actions: {
    async login({ commit }, credentials) {
      commit('SET_LOADING', true);
      try {
        // 委托统一入口，避免重复实现与状态提交分散
        const { login } = await import('@/utils/auth');
        const response = await login(credentials.username, credentials.password, credentials.remember ?? false);
        // 清理旧的菜单缓存
        commit('CLEAR_MENU_CACHE');
        return response;
      } catch (error) {
        console.error('Vuex store: 登录失败:', error);
        throw error;
      } finally {
        commit('SET_LOADING', false);
      }
    },
    // 注册功能已隐藏，后期需要时可重新启用
    // async register({ commit }, userData) {
    //   commit('SET_LOADING', true);
    //   try {
    //     console.log('Vuex store: 调用注册接口 /users/register');
    //     const response = await http.post('/users/register', userData);
    //     console.log('Vuex store: 注册接口响应:', response);
    //     return response;
    //   } catch (error) {
    //     console.error('Vuex store: 注册失败:', error);
    //     throw error;
    //   } finally {
    //     commit('SET_LOADING', false);
    //   }
    // },
    // 登出操作 - 使用优化的退出逻辑
    async logout({ commit }) {
      try {
        devLog('Vuex store: 开始执行退出流程');
        
        // 使用 auth.ts 中的优化退出逻辑
        const { logout } = await import('@/utils/auth');
        await logout();
        
        // 清除菜单缓存
        commit('CLEAR_MENU_CACHE');
        
        devLog('Vuex store: 退出流程完成');
      } catch (error) {
        console.error('Vuex store: 退出过程中发生错误:', error);
        
        // 确保即使发生错误也能清除本地状态
        commit('LOGOUT');
        commit('CLEAR_NOTIFICATIONS');
        commit('CLEAR_MENU_CACHE');
        
        // 强制跳转到登录页
        const router = await import('@/router');
        router.default.push('/login');
      }
    },
    async fetchUserProfile({ commit }) {
      commit('SET_LOADING', true);
      try {
        devLog('Vuex store: 调用获取用户资料接口');
        const { authApi } = await import('@/api/auth');
        const response = await authApi.getCurrentUser();
        devLog('Vuex store: 获取用户资料响应:', response);
        
        const user = response.data;
         commit('SET_USER', user);
         return user;
      } catch (error) {
        console.error('Vuex store: 获取用户资料失败:', error);
        throw error;
      } finally {
        commit('SET_LOADING', false);
      }
    },
    // 强制刷新用户信息（不显示loading）
    async refreshUserInfo({ commit, state }) {
      try {
        // 只有在已登录状态下才刷新
        if (!state.isAuthenticated) {
          return null;
        }
        
        devLog('Vuex store: 静默刷新用户信息');
        const { authApi } = await import('@/api/auth');
        const response = await authApi.getCurrentUser();
        devLog('Vuex store: 静默刷新用户信息响应:', response);
        
        const user = response.data;
        
        // 比较用户信息是否有变化
        const currentUser = state.user;
        if (currentUser && user) {
          const hasChanged = JSON.stringify(currentUser) !== JSON.stringify(user);
          if (hasChanged) {
            devLog('Vuex store: 检测到用户信息变化，更新本地状态');
            commit('SET_USER', user);
          } else {
            devLog('Vuex store: 用户信息无变化');
          }
        } else {
          commit('SET_USER', user);
        }
        
        return user;
      } catch (error: any) {
         console.error('Vuex store: 静默刷新用户信息失败:', error);
         
         // 如果是401错误，说明token已失效
         if (error.response?.status === 401) {
           console.log('Vuex store: Token已失效，清除认证状态');
           commit('LOGOUT');
         }
         
         throw error;
       }
    },
    addNotification({ commit }, notification) {
      const id = Date.now();
      commit('ADD_NOTIFICATION', { id, ...notification });
      
      // 自动移除通知
      if (notification.timeout !== false) {
        setTimeout(() => {
          commit('REMOVE_NOTIFICATION', id);
        }, notification.timeout || 5000);
      }
      
      return id;
    },
    removeNotification({ commit }, id) {
      commit('REMOVE_NOTIFICATION', id);
    },
    clearNotifications({ commit }) {
      commit('CLEAR_NOTIFICATIONS');
    },
    // 菜单缓存相关actions
    updateMenuCache({ commit, state, getters }) {
       if (!state.user) return;
       
       const menus: Array<{key: string, permission: string, title: string}> = [];
      
      // 基础菜单 - 所有用户可见
      menus.push(
        { key: 'dashboard', permission: 'dashboard:read', title: '仪表盘' },
        { key: 'projects', permission: 'project:read', title: '项目管理' },
        { key: 'tasks', permission: 'task:read', title: '任务管理' },
        { key: 'defects', permission: 'defect:read', title: '缺陷管理' },
        { key: 'documents', permission: 'document:read', title: '文档管理' }
      );
      
      // 系统管理菜单 - 仅超级管理员和系统管理员可见
      if (getters.canAccessSystemManagement) {
        menus.push(
          { key: 'users', permission: 'user:read', title: '用户管理' },
          { key: 'roles', permission: 'role:read', title: '角色管理' },
          { key: 'permissions', permission: 'permission:read', title: '权限管理' },
          { key: 'organization', permission: 'organization:read', title: '组织管理' },
          { key: 'positions', permission: 'position:read', title: '职位管理' },
          { key: 'system-settings', permission: 'system:settings', title: '系统设置' }
        );
      }
      
      const filteredMenus = menus.filter(menu => getters.hasPermission(menu.permission));
      
      commit('SET_MENU_CACHE', {
        menus: filteredMenus,
        userId: state.user.id
      });
      
      return filteredMenus;
    },
    clearMenuCache({ commit }) {
      commit('CLEAR_MENU_CACHE');
    }
  },
  modules: {
    // 可以在这里添加其他模块
  }
});