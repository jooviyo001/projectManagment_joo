import { App, ComponentPublicInstance } from 'vue';
import { Router } from 'vue-router';
import store from '@/store';

// 全局应用实例引用
let appInstance: ComponentPublicInstance | null = null;

/**
 * 初始化认证服务
 * @param app Vue应用实例
 * @param router Vue路由实例
 */
export function initAuthService(app: ComponentPublicInstance, router: Router) {
  // 保存应用实例引用
  appInstance = app;

  // 设置路由守卫
  router.beforeEach((to, from, next) => {
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
    const isAuthenticated = store.getters.isAuthenticated;
    const guestAccess = to.matched.some(record => record.meta.guestAccess);

    // 如果页面需要认证但用户未登录，且不是允许游客访问的页面
    if (requiresAuth && !isAuthenticated && !guestAccess) {
      // 保存当前路由，以便登录成功后重定向
      store.commit('setRedirectPath', to.fullPath);
      
      // 重定向到仪表盘页面
      next({ path: '/dashboard' });
    } else {
      next();
    }
  });
}

/**
 * 显示登录模态窗口
 */


/**
 * 检查用户是否已认证
 */
export function isAuthenticated(): boolean {
  return store.getters.isAuthenticated;
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser() {
  return store.getters.currentUser;
}

export default {
  initAuthService,

  isAuthenticated,
  getCurrentUser
};