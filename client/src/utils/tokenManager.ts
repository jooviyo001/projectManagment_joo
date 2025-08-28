/**
 * Token管理工具
 * 提供token的自动刷新、存储和管理功能
 */
import { localStorageService } from './storage';
import { showErrorToast } from './toast';

export interface TokenInfo {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
}

export class TokenManager {
  private static instance: TokenManager;
  private refreshPromise: Promise<string> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  private constructor() {}

  public static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  /**
   * 获取当前token
   */
  public getToken(): string | null {
    return localStorageService.get<string>('token');
  }

  /**
   * 设置token
   */
  public setToken(tokenInfo: string | TokenInfo): void {
    if (typeof tokenInfo === 'string') {
      localStorageService.set('token', tokenInfo);
    } else {
      localStorageService.set('token', tokenInfo.access_token);
      if (tokenInfo.refresh_token) {
        localStorageService.set('refresh_token', tokenInfo.refresh_token);
      }
      
      // 设置自动刷新定时器
      if (tokenInfo.expires_in) {
        this.setAutoRefresh(tokenInfo.expires_in);
      }
    }
  }

  /**
   * 设置refresh token
   */
  public setRefreshToken(refreshToken: string): void {
    localStorageService.set('refresh_token', refreshToken);
  }

  /**
   * 获取refresh token
   */
  public getRefreshToken(): string | null {
    return localStorageService.get<string>('refresh_token');
  }

  /**
   * 清除token
   */
  public clearToken(): void {
    localStorageService.remove('token');
    localStorageService.remove('refresh_token');
    this.clearAutoRefresh();
  }

  /**
   * 检查token是否存在
   */
  public hasToken(): boolean {
    return !!this.getToken();
  }

  /**
   * 刷新token
   */
  public async refreshToken(): Promise<string> {
    // 如果已经有刷新请求在进行中，返回同一个Promise
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performTokenRefresh();
    
    try {
      const newToken = await this.refreshPromise;
      return newToken;
    } finally {
      this.refreshPromise = null;
    }
  }

  /**
   * 执行token刷新
   */
  private async performTokenRefresh(): Promise<string> {
    try {
      const currentToken = this.getToken();
      if (!currentToken) {
        throw new Error('没有可用的token进行刷新');
      }

      // 动态导入axios避免循环依赖
      const axios = (await import('axios')).default;
      
      const response = await axios.post(
        `${process.env.VUE_APP_API_URL}/auth/refresh-token`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${currentToken}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      console.log('Token刷新响应:', response.data);

      // 处理响应数据
      let newToken: string;
      if (response.data?.data?.token) {
        // 标准ApiResponse格式
        newToken = response.data.data.token;
      } else if (response.data?.token) {
        // 直接返回token格式
        newToken = response.data.token;
      } else {
        throw new Error('刷新响应格式不正确');
      }

      // 更新token
      this.setToken(newToken);
      console.log('Token刷新成功');

      return newToken;
    } catch (error: any) {
      console.error('Token刷新失败:', error);
      
      // 如果是401错误，说明refresh token也过期了
      if (error.response?.status === 401) {
        this.handleTokenExpired();
      }
      
      throw error;
    }
  }

  /**
   * 设置自动刷新定时器
   */
  private setAutoRefresh(expiresIn: number): void {
    this.clearAutoRefresh();
    
    // 在token过期前5分钟自动刷新
    const refreshTime = Math.max((expiresIn - 300) * 1000, 60000); // 最少1分钟后刷新
    
    this.refreshTimer = setTimeout(async () => {
      try {
        await this.refreshToken();
        console.log('自动刷新token成功');
      } catch (error) {
        console.error('自动刷新token失败:', error);
      }
    }, refreshTime);
    
    console.log(`设置自动刷新定时器，将在${refreshTime / 1000}秒后刷新token`);
  }

  /**
   * 清除自动刷新定时器
   */
  private clearAutoRefresh(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  /**
   * 处理token过期
   */
  private handleTokenExpired(): void {
    console.log('Token已过期，清除认证信息');
    this.clearToken();
    
    // 显示提示信息
    showErrorToast('登录已过期，请重新登录');
    
    // 跳转到登录页
    setTimeout(() => {
      window.location.href = '/login';
    }, 1000);
  }

  /**
   * 手动触发token刷新（用于用户主动刷新）
   */
  public async manualRefresh(): Promise<boolean> {
    try {
      await this.refreshToken();
      return true;
    } catch (error) {
      console.error('手动刷新token失败:', error);
      return false;
    }
  }
}

// 导出单例实例
export const tokenManager = TokenManager.getInstance();

// 默认导出
export default tokenManager;