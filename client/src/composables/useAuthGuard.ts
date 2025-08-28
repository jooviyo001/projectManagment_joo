import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import store from '@/store';
import { getToken } from '@/utils/auth';

/**
 * 认证守卫（组合式 API）
 * - 统一各页面对登录状态的检查与跳转逻辑
 * - 不改动现有登录/权限实现，仅做复用封装
 */
export function useAuthGuard() {
  const router = useRouter();

  // 是否已认证（来自 Vuex，全局唯一状态源）
  const isAuthenticated = computed<boolean>(() => store.getters.isAuthenticated);

  /**
   * 检查登录状态
   * @param showToast 是否显示提示
   * @returns 是否已通过认证
   */
  const checkAuthStatus = (showToast: boolean = true): boolean => {
    const token = getToken();
    const loggedIn = isAuthenticated.value;

    if (!token) {
      if (showToast) ElMessage.warning('未找到登录凭证，请先登录');
      return false;
    }

    if (!loggedIn) {
      if (showToast) ElMessage.warning('登录状态无效，请重新登录');
      return false;
    }

    return true;
  };

  /**
   * 需要认证的访问守卫
   * - 未登录则记录重定向路径并跳转到登录页
   * @param redirectPath 登录后重定向的目标路径（可选）
   * @returns 是否允许继续访问
   */
  const requireAuth = async (redirectPath?: string): Promise<boolean> => {
    if (checkAuthStatus(false)) return true;

    if (redirectPath) {
      // 记录目标路径，登录成功后由业务自行读取并跳转
      store.commit('setRedirectPath', redirectPath);
    }
    await router.push('/login');
    ElMessage.warning('请先登录后再访问此功能');
    return false;
  };

  return {
    isAuthenticated,
    checkAuthStatus,
    requireAuth,
  };
}

export default useAuthGuard;