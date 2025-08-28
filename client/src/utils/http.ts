/**
 * HTTP请求工具函数
 */
import axios, { AxiosRequestConfig, AxiosResponse, AxiosError, AxiosInstance } from 'axios';
import { showError, showErrorToast } from './toast';
import { localStorageService } from './storage';

/**
 * 请求配置接口
 */
export interface RequestConfig extends AxiosRequestConfig {
  showLoading?: boolean;
  showError?: boolean;
  errorTitle?: string;
  retry?: number;
  retryDelay?: number;
}

/**
 * 响应数据接口
 */
export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
  success: boolean;
}

/**
 * 默认配置
 */
const defaultConfig: RequestConfig = {
  baseURL: process.env.VUE_APP_API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
  showLoading: false,
  showError: true,
  retry: 0,
  retryDelay: 1000,
  // 配置参数序列化，避免数组参数使用 param[0], param[1] 格式
  paramsSerializer: {
    serialize: (params: any) => {
      const searchParams = new URLSearchParams();
      
      Object.keys(params).forEach(key => {
        const value = params[key];
        
        if (value === null || value === undefined) {
          return;
        }
        
        if (Array.isArray(value)) {
          // 数组参数使用逗号分隔的字符串格式
          if (value.length > 0) {
            searchParams.append(key, value.join(','));
          }
        } else if (typeof value === 'object') {
          // 对象参数序列化为JSON字符串
          searchParams.append(key, JSON.stringify(value));
        } else {
          // 基本类型直接转换为字符串
          searchParams.append(key, String(value));
        }
      });
      
      return searchParams.toString();
    }
  }
};

// 调试信息：输出环境变量配置
const devLog = (...args: any[]) => { if (process.env.NODE_ENV !== 'production') { console.log(...args); } };
devLog('HTTP工具初始化:');
devLog('- NODE_ENV:', process.env.NODE_ENV);
devLog('- VUE_APP_API_URL:', process.env.VUE_APP_API_URL);
devLog('- 实际使用的baseURL:', defaultConfig.baseURL);

/**
 * 创建axios实例
 */
const instance: AxiosInstance = axios.create(defaultConfig);

/**
 * 请求拦截器
 */
instance.interceptors.request.use(
  (config) => {
    // 获取自定义配置
    const customConfig = config as RequestConfig;
    
    // 添加token到请求头
    const token = localStorageService.get<string>('token');
    if (token) {
      config.headers = config.headers || {};
      config.headers['Authorization'] = `Bearer ${token}`;
      devLog(`请求拦截器: 已添加Authorization头 (${config.url})`);
    } else {
      devLog(`请求拦截器: 无token，跳过添加Authorization头 (${config.url})`);
    }
    
    // 记录API请求
    devLog(`API请求: ${config.method?.toUpperCase()} ${config.url}`);
    
    return config;
  },
  (error) => {
    console.error('请求拦截器错误:', error);
    return Promise.reject(error);
  }
);

/**
 * 响应拦截器
 */
instance.interceptors.response.use(
  (response: AxiosResponse) => {
    // 获取自定义配置
    const customConfig = response.config as RequestConfig;
    
    // 处理响应数据
    const res = response.data as ApiResponse;
    
    devLog('响应拦截器 - 原始响应:', response);
    devLog('响应拦截器 - 响应数据:', res);
    
    // 如果响应数据有标准的ApiResponse结构
    if (res && typeof res === 'object' && 'success' in res) {
      // 如果接口返回错误码
      if (!res.success && res.code !== 200) {
        if (customConfig.showError) {
          showErrorToast(res.message || '请求失败', customConfig.errorTitle);
        }
        return Promise.reject(new Error(res.message || '请求失败'));
      }
      
      return res.data;
    } else {
      // 如果响应数据不是标准的ApiResponse结构，直接返回原始数据
      // 这种情况通常发生在登录等接口直接返回业务数据时
      devLog('响应拦截器 - 非标准ApiResponse，直接返回原始数据');
      return res;
    }
  },
  async (error: AxiosError) => {
    const customConfig = error.config as RequestConfig;
    
    // 处理请求重试
    if (customConfig?.retry && customConfig.retry > 0) {
      customConfig.retry -= 1;
      const delayTime = customConfig.retryDelay || 1000;
      
      await new Promise(resolve => setTimeout(resolve, delayTime));
      return instance(customConfig);
    }
    
    // 处理错误响应
    const { response } = error;
    let errorMessage = '网络请求失败，请稍后重试';
    
    if (response) {
      const status = response.status;
      
      // 根据状态码处理不同错误
      switch (status) {
        case 400:
          errorMessage = '请求参数错误';
          break;
        case 401:
          // 登录失败或未授权
          {
            const reqUrl = error.config?.url || '';
            const isLoginRequest = reqUrl.includes('/auth/login');
            if (isLoginRequest) {
              const msg = '账户或密码错误';
              if (customConfig?.showError !== false) {
                showError(msg, customConfig?.errorTitle);
              }
              // 直接拒绝，避免进入后续错误信息覆盖逻辑，也不触发刷新token
              return Promise.reject(new Error(msg));
            } else {
              errorMessage = '未授权，请重新登录';
              // 尝试刷新令牌，如果失败则跳转到登录页
              return handleTokenRefresh(error);
            }
          }
        case 403:
          errorMessage = '拒绝访问';
          break;
        case 404:
          errorMessage = '请求的资源不存在';
          break;
        case 500:
          errorMessage = '服务器内部错误';
          break;
        default:
          errorMessage = `请求失败(${status})`;
      }
      
      // 尝试从响应数据中获取错误信息
      const data = response.data as any;
      if (data) {
        // 支持多种错误消息格式
        if (data.message) {
          errorMessage = data.message;
        } else if (data.detail) {
          errorMessage = data.detail;
        } else if (data.error) {
          errorMessage = data.error;
        } else if (typeof data === 'string') {
          errorMessage = data;
        }
      }
    } else if (error.message.includes('timeout')) {
      errorMessage = '请求超时，请稍后重试';
    } else if (error.message.includes('Network Error')) {
      errorMessage = '网络连接失败，请检查网络设置';
    }
    
    devLog('响应拦截器 - 错误处理:', { status: response?.status, errorMessage, data: response?.data });
    
    // 显示错误信息
    if (customConfig?.showError !== false) {
      showError(errorMessage, customConfig?.errorTitle);
    }
    
    return Promise.reject(error);
  }
);

/**
 * 处理未授权错误
 */
const handleUnauthorized = () => {
  // 清除token
  localStorageService.remove('token');
  localStorageService.remove('user');
  
  // 跳转到登录页
  // 使用setTimeout避免在拦截器中直接修改路由导致的问题
  setTimeout(() => {
    window.location.href = '/login';
  }, 100);
};

/**
 * 处理令牌刷新
 */
let isRefreshing = false;
let failedQueue: Array<{ resolve: Function; reject: Function }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  
  failedQueue = [];
};

const handleTokenRefresh = async (error: AxiosError) => {
  const originalRequest = error.config;
  
  if (!originalRequest) {
    return Promise.reject(error);
  }
  
  // 如果已经在刷新中，将请求加入队列
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    }).then(token => {
      if (originalRequest.headers) {
        originalRequest.headers['Authorization'] = `Bearer ${token}`;
      }
      return instance(originalRequest);
    }).catch(err => {
      return Promise.reject(err);
    });
  }
  
  isRefreshing = true;
  
  try {
    // 通过统一入口避免重复实现
    const { refreshToken } = await import('./auth');
    const newToken = await refreshToken();
    
    // 更新原始请求的 Authorization 头
    if (originalRequest.headers) {
      originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
    }
    
    // 处理队列中的请求
    processQueue(null, newToken);
    
    // 重新发送原始请求
    return instance(originalRequest);
  } catch (refreshError) {
    // 刷新失败，处理队列中的请求
    processQueue(refreshError, null);
    
    // 跳转到登录页
    handleUnauthorized();
    
    return Promise.reject(refreshError);
  } finally {
    isRefreshing = false;
  }
};

/**
 * HTTP请求方法
 */
export const http = {
  /**
   * GET请求
   */
  get: <T = any>(url: string, params?: any, config?: RequestConfig): Promise<T> => {
    return instance.get(url, { params, ...config });
  },
  
  /**
   * POST请求
   */
  post: <T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> => {
    return instance.post(url, data, config);
  },
  
  /**
   * PUT请求
   */
  put: <T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> => {
    return instance.put(url, data, config);
  },
  
  /**
   * DELETE请求
   */
  delete: <T = any>(url: string, config?: RequestConfig): Promise<T> => {
    return instance.delete(url, config);
  },

  // PATCH方法
  patch: <T = any>(url: string, data?: any, config?: RequestConfig): Promise<T> => {
    return instance.patch(url, data, config);
  },
  
  /**
   * 上传文件
   */
  upload: <T = any>(url: string, file: File | FormData, config?: RequestConfig): Promise<T> => {
    const formData = file instanceof FormData ? file : new FormData();
    
    if (!(file instanceof FormData)) {
      formData.append('file', file);
    }
    
    return instance.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      ...config
    });
  },
  
  /**
   * 下载文件
   */
  download: (url: string, params?: any, config?: RequestConfig): Promise<Blob> => {
    return instance.get(url, {
      params,
      responseType: 'blob',
      ...config
    });
  },
  
  /**
   * 创建自定义实例
   */
  create: (config?: RequestConfig): AxiosInstance => {
    return axios.create({
      ...defaultConfig,
      ...config
    });
  },
  
  /**
   * 获取原始axios实例
   */
  instance
};

/**
 * 创建API服务
 */
export const createApiService = <T>(baseUrl: string, config?: RequestConfig) => {
  return {
    /**
     * 获取列表
     */
    getList: (params?: any): Promise<T[]> => {
      return http.get(`${baseUrl}/list`, params, config);
    },
    
    /**
     * 获取分页列表
     */
    getPage: (params?: any): Promise<{ list: T[]; total: number; page: number; limit: number }> => {
      return http.get(`${baseUrl}/page`, params, config);
    },
    
    /**
     * 获取详情
     */
    getDetail: (id: string | number): Promise<T> => {
      return http.get(`${baseUrl}/detail/${id}`, {}, config);
    },
    
    /**
     * 创建
     */
    create: (data: Partial<T>): Promise<T> => {
      return http.post(`${baseUrl}/create`, data, config);
    },
    
    /**
     * 更新
     */
    update: (id: string | number, data: Partial<T>): Promise<T> => {
      return http.put(`${baseUrl}/update/${id}`, data, config);
    },
    
    /**
     * 删除
     */
    delete: (id: string | number): Promise<boolean> => {
      return http.delete(`${baseUrl}/delete/${id}`, config);
    },
    
    /**
     * 批量删除
     */
    batchDelete: (ids: (string | number)[]): Promise<boolean> => {
      return http.post(`${baseUrl}/batch-delete`, { ids }, config);
    }
  };
};

export default http;