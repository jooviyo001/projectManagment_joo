/**
 * 错误处理工具函数
 * 将技术错误转换为用户友好的错误信息
 */

export interface ErrorInfo {
  message: string;
  code?: string | number;
  type?: 'network' | 'auth' | 'permission' | 'server' | 'client' | 'unknown';
}

/**
 * 根据错误对象获取友好的错误信息
 * @param error 错误对象
 * @param context 错误上下文，用于提供更具体的错误信息
 * @returns 友好的错误信息
 */
export function getErrorMessage(error: any, context?: string): string {
  const errorInfo = parseError(error);
  
  // 根据错误类型返回友好的错误信息
  switch (errorInfo.type) {
    case 'auth':
      return '登录已过期，请重新登录';
    
    case 'permission':
      return context ? `您没有权限${context}` : '您没有权限执行此操作';
    
    case 'network':
      if (typeof errorInfo.message === 'string' && errorInfo.message.includes('timeout')) {
        return '请求超时，请检查网络连接后重试';
      }
      if (errorInfo.message.includes('Network Error')) {
        return '网络连接失败，请检查网络设置';
      }
      return '网络连接异常，请检查网络后重试';
    
    case 'server':
      if (errorInfo.code === 500) {
        return '服务器繁忙，请稍后再试';
      }
      if (errorInfo.code === 503) {
        return '服务暂时不可用，请稍后再试';
      }
      if (errorInfo.code === 502 || errorInfo.code === 504) {
        return '服务器连接超时，请稍后再试';
      }
      return '服务器错误，请稍后再试';  
    
    case 'client':
      if (errorInfo.code === 400) {
        return '请求参数有误，请检查后重试';
      }
      if (errorInfo.code === 404) {
        return context ? `${context}不存在或已被删除` : '请求的资源不存在';
      }
      if (errorInfo.code === 409) {
        return '操作冲突，请刷新页面后重试';  
      }
      if (errorInfo.code === 422) {
        return '数据格式错误，请检查后重试';
      }
      return '请求错误，请检查后重试';
    
    default:
      return context ? `${context}失败，请稍后重试` : '操作失败，请稍后重试';
  }
}

/**
 * 解析错误对象，提取错误信息和类型
 * @param error 错误对象
 * @returns 错误信息对象
 */
export function parseError(error: any): ErrorInfo {
  // 处理 axios 错误
  if (error?.response) {
    const status = error.response.status;
    const data = error.response.data;
    
    // 提取错误消息
    let message = '未知错误';
    if (typeof data === 'string') {
      message = data;
    } else if (data?.message) {
      message = data.message;
    } else if (data?.detail) {
      message = data.detail;
    } else if (data?.error) {
      message = data.error;
    }
    
    // 确定错误类型
    let type: ErrorInfo['type'] = 'unknown';
    if (status === 401) {
      type = 'auth';
    } else if (status === 403) {
      type = 'permission';
    } else if (status >= 400 && status < 500) {
      type = 'client';
    } else if (status >= 500) {
      type = 'server';
    }
    
    return {
      message,
      code: status,
      type
    };
  }
  
  // 处理网络错误
  if (error?.message) {
    const message = error.message;
    if (message.includes('timeout') || message.includes('Network Error')) {
      return {
        message,
        type: 'network'
      };
    }
  }
  
  // 处理字符串错误
  if (typeof error === 'string') {
    return {
      message: error,
      type: 'unknown'
    };
  }
  
  // 默认错误
  return {
    message: '未知错误',
    type: 'unknown'
  };
}

/**
 * 文档管理相关的错误处理
 */
export const documentErrorHandler = {
  /**
   * 获取文档列表错误
   */
  getDocuments: (error: any) => getErrorMessage(error, '获取文档列表'),
  
  /**
   * 列表操作相关错误
   */
  list: {
    getErrorMessage: (error: any) => getErrorMessage(error, '获取文档列表')
  },
  
  /**
   * 导航相关错误
   */
  navigation: {
    getErrorMessage: (error: any) => getErrorMessage(error, '获取路径信息')
  },
  
  /**
   * 搜索相关错误
   */
  search: {
    getErrorMessage: (error: any) => getErrorMessage(error, '搜索文档')
  },
  
  /**
   * 上传相关错误
   */
  upload: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 413) {
        return '文件过大，请选择较小的文件';
      }
      if (errorInfo.code === 415) {
        return '不支持的文件类型';
      }
      return getErrorMessage(error, '上传文档');
    }
  },
  
  /**
   * 下载相关错误
   */
  download: {
    getErrorMessage: (error: any) => getErrorMessage(error, '下载文档')
  },
  
  /**
   * 重命名相关错误
   */
  rename: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '文档名称已存在，请使用其他名称';
      }
      return getErrorMessage(error, '重命名文档');
    }
  },
  
  /**
   * 移动相关错误
   */
  move: {
    getErrorMessage: (error: any) => getErrorMessage(error, '移动文档')
  },
  
  /**
   * 复制相关错误
   */
  copy: {
    getErrorMessage: (error: any) => getErrorMessage(error, '复制文档')
  },
  
  /**
   * 删除相关错误
   */
  delete: {
    getErrorMessage: (error: any) => getErrorMessage(error, '删除文档')
  },
  
  /**
   * 上传文档错误
   */
  uploadDocument: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 413) {
      return '文件过大，请选择较小的文件';
    }
    if (errorInfo.code === 415) {
      return '不支持的文件类型';
    }
    return getErrorMessage(error, '上传文档');
  },
  
  /**
   * 删除文档错误
   */
  deleteDocument: (error: any) => getErrorMessage(error, '删除文档'),
  
  /**
   * 重命名文档错误
   */
  renameDocument: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '文档名称已存在，请使用其他名称';
    }
    return getErrorMessage(error, '重命名文档');
  },
  
  /**
   * 创建文件夹错误
   */
  createFolder: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '文件夹名称已存在，请使用其他名称';
      }
      return getErrorMessage(error, '创建文件夹');
    }
  },
  
  /**
   * 回收站相关错误
   */
  trash: {
    getTrashDocuments: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 404) {
        return '回收站服务暂时不可用，请稍后再试';
      }
      return getErrorMessage(error, '获取回收站文档');
    },
    
    restoreDocument: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 404) {
        return '文档不存在或已被永久删除';
      }
      if (errorInfo.code === 409) {
        return '目标位置已存在同名文档，无法恢复';
      }
      return getErrorMessage(error, '恢复文档');
    },
    
    permanentDelete: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 404) {
        return '文档不存在或已被删除';
      }
      return getErrorMessage(error, '永久删除文档');
    },
    
    emptyTrash: (error: any) => getErrorMessage(error, '清空回收站')
  }
};

/**
 * 用户管理相关的错误处理
 */
export const userErrorHandler = {
  login: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 401) {
      return '用户名或密码错误';
    }
    if (errorInfo.code === 423) {
      return '账户已被锁定，请联系管理员';
    }
    return getErrorMessage(error, '登录');
  },
  
  register: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '用户名或邮箱已存在';
    }
    return getErrorMessage(error, '注册');
  },
  
  list: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 403) {
        return '没有权限查看用户列表';
      }
      return getErrorMessage(error, '加载用户列表');
    }
  },
  
  create: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '用户名或邮箱已存在';
      }
      if (errorInfo.code === 400) {
        return '用户信息不完整或格式不正确';
      }
      return getErrorMessage(error, '创建用户');
    }
  },
  
  update: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '用户名或邮箱已存在';
      }
      if (errorInfo.code === 404) {
        return '用户不存在';
      }
      return getErrorMessage(error, '更新用户信息');
    }
  },
  
  delete: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '该用户正在使用中，无法删除';
      }
      if (errorInfo.code === 404) {
        return '用户不存在';
      }
      return getErrorMessage(error, '删除用户');
    }
  },
  
  toggleStatus: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 404) {
        return '用户不存在';
      }
      if (errorInfo.code === 409) {
        return '无法修改该用户状态';
      }
      return getErrorMessage(error, '切换用户状态');
    }
  },
  
  updateProfile: (error: any) => getErrorMessage(error, '更新个人信息'),
  
  changePassword: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 400) {
      return '原密码错误';
    }
    return getErrorMessage(error, '修改密码');
  }
};

/**
 * 项目管理相关的错误处理
 */
export const projectErrorHandler = {
  list: {
    getErrorMessage: (error: any) => getErrorMessage(error, '获取项目列表')
  },
  
  getProjects: (error: any) => getErrorMessage(error, '获取项目列表'),
  
  createProject: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '项目名称已存在，请使用其他名称';
    }
    return getErrorMessage(error, '创建项目');
  },
  
  updateProject: (error: any) => getErrorMessage(error, '更新项目'),
  
  deleteProject: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '项目中还有未完成的任务，无法删除';
    }
    return getErrorMessage(error, '删除项目');
  },
  
  loadUsers: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      return getErrorMessage(error, '加载人员信息');
    }
  },
  
  loadOrganizations: {
    getErrorMessage: (error: any) => getErrorMessage(error, '加载组织信息')
  }
};

/**
 * 任务管理相关的错误处理
 */
export const taskErrorHandler = {
  list: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 404) {
        return '任务接口不存在，请检查接口配置';
      }
      return getErrorMessage(error, '加载任务');
    }
  },
  
  load: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 404) {
        return '任务不存在或已被删除';
      }
      if (errorInfo.code === 403) {
        return '没有权限访问此任务';
      }
      if (typeof errorInfo.code === 'number' && errorInfo.code >= 500) {
        return '服务器错误，请稍后重试';
      }
      if (typeof errorInfo.type === 'string' && errorInfo.type === 'network') {
        return '网络连接失败，请检查网络连接';
      }
      return getErrorMessage(error, '加载任务详情');
    }
  },
  
  update: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 404) {
        return '任务不存在或已被删除';
      }
      if (errorInfo.code === 403) {
        return '没有权限修改此任务';
      }
      if (errorInfo.code === 409) {
        return '任务已被其他用户修改，请刷新后重试';
      }
      if (errorInfo.code === 400) {
        return '任务信息不完整或格式错误';
      }
      if (typeof errorInfo.code === 'number' && errorInfo.code >= 500) {
        return '服务器错误，请稍后重试';
      }
      if (typeof errorInfo.type === 'string' && errorInfo.type === 'network') {
        return '网络连接失败，请检查网络连接';
      }
      return getErrorMessage(error, '更新任务');
    }
  },
  
  getTasks: (error: any) => getErrorMessage(error, '获取任务列表'),
  
  createTask: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 400) {
      return '任务信息不完整或格式错误';
    }
    return getErrorMessage(error, '创建任务');
  },
  
  updateTask: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '任务已被其他用户修改，请刷新后重试';
    }
    return getErrorMessage(error, '更新任务');
  },
  
  deleteTask: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '任务已被其他用户修改，请刷新后重试';
    }
    return getErrorMessage(error, '删除任务');
  },
  
  assignTask: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 404) {
      return '指定的用户不存在';
    }
    if (errorInfo.code === 403) {
      return '没有权限分配此任务';
    }
    return getErrorMessage(error, '分配任务');
  },
  
  batchUpdate: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '部分任务已被其他用户修改，请刷新后重试';
    }
    return getErrorMessage(error, '批量更新任务');
  },
  
  batchDelete: (error: any) => {
    const errorInfo = parseError(error);
    if (errorInfo.code === 409) {
      return '部分任务已被其他用户修改，请刷新后重试';
    }
    return getErrorMessage(error, '批量删除任务');
  },
  
  loadProjects: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 403) {
        return '没有权限访问项目数据';
      }
      if (errorInfo.code === 404) {
        return '项目接口不存在，请检查接口配置';
      }
      if (typeof errorInfo.code === 'number' && errorInfo.code >= 500) {
        return '服务器错误，请稍后重试';
      }
      if (typeof errorInfo.type === 'string' && errorInfo.type === 'network') {
        return '网络连接失败，请检查网络连接';
      }
      return getErrorMessage(error, '加载项目信息');
    }
  },
  
  loadUsers: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 404) {
        return '用户接口不存在，请检查接口配置';
      }
      return getErrorMessage(error, '加载人员信息');
    }
  }
};

/**
 * 缺陷管理相关的错误处理
 */
export const defectErrorHandler = {
  list: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法访问缺陷数据';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，获取缺陷列表失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法获取缺陷列表';
      }
      return error?.response?.data?.message || error?.message || '获取缺陷列表失败';
    }
  },
  
  create: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法创建缺陷';
      }
      if (error?.response?.status === 400) {
        return '缺陷信息不完整或格式不正确';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，创建缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法创建缺陷';
      }
      return error?.response?.data?.message || error?.message || '创建缺陷失败';
    },
    success: () => '缺陷创建成功',
    failed: () => '缺陷创建失败'
  },
  
  update: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法更新缺陷';
      }
      if (error?.response?.status === 404) {
        return '缺陷不存在或已被删除';
      }
      if (error?.response?.status === 400) {
        return '缺陷信息不完整或格式不正确';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，更新缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法更新缺陷';
      }
      return error?.response?.data?.message || error?.message || '更新缺陷失败';
    },
    success: () => '缺陷更新成功',
    failed: () => '缺陷更新失败'
  },
  
  delete: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法删除缺陷';
      }
      if (error?.response?.status === 404) {
        return '缺陷不存在或已被删除';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，删除缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法删除缺陷';
      }
      return error?.response?.data?.message || error?.message || '删除缺陷失败';
    },
    success: () => '缺陷删除成功',
    failed: () => '缺陷删除失败'
  },
  
  assign: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法分配缺陷';
      }
      if (error?.response?.status === 404) {
        return '缺陷或用户不存在';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，分配缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法分配缺陷';
      }
      return error?.response?.data?.message || error?.message || '分配缺陷失败';
    },
    success: () => '缺陷分配成功',
    failed: () => '缺陷分配失败'
  },
  
  resolve: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法解决缺陷';
      }
      if (error?.response?.status === 404) {
        return '缺陷不存在或已被删除';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，解决缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法解决缺陷';
      }
      return error?.response?.data?.message || error?.message || '解决缺陷失败';
    },
    success: () => '缺陷解决成功',
    failed: () => '缺陷解决失败'
  },
  
  batchAssign: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法批量分配缺陷';
      }
      if (error?.response?.status === 400) {
        return '批量分配参数不正确';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，批量分配缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法批量分配缺陷';
      }
      return error?.response?.data?.message || error?.message || '批量分配缺陷失败';
    },
    success: () => '批量分配缺陷成功',
    failed: () => '批量分配缺陷失败'
  },
  
  batchDelete: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法批量删除缺陷';
      }
      if (error?.response?.status === 400) {
        return '批量删除参数不正确';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，批量删除缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法批量删除缺陷';
      }
      return error?.response?.data?.message || error?.message || '批量删除缺陷失败';
    },
    success: () => '批量删除缺陷成功',
    failed: () => '批量删除缺陷失败'
  },
  
  export: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法导出缺陷数据';
      }
      if (error?.response?.status === 400) {
        return '导出参数不正确';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，导出缺陷数据失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法导出缺陷数据';
      }
      return error?.response?.data?.message || error?.message || '导出缺陷数据失败';
    },
    success: () => '缺陷数据导出成功',
    failed: () => '缺陷数据导出失败'
  },
  
  search: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法搜索缺陷';
      }
      if (error?.response?.status === 400) {
        return '搜索参数不正确';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，搜索缺陷失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法搜索缺陷';
      }
      return error?.response?.data?.message || error?.message || '搜索缺陷失败';
    },
    success: () => '搜索缺陷成功',
    failed: () => '搜索缺陷失败'
  },
  
  general: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法访问缺陷数据';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，操作失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，操作失败';
      }
      return error?.response?.data?.message || error?.message || '操作失败';
    },
    loadFailed: () => '加载数据失败',
    operationFailed: () => '操作失败'
  },
  
  auth: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法执行此操作';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，认证失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，认证失败';
      }
      return error?.response?.data?.message || error?.message || '认证失败';
    },
    unauthorized: () => '登录已过期，请重新登录',
    forbidden: () => '权限不足，无法执行此操作'
  }
};

/**
 * 权限管理相关的错误处理
 */
export const permissionErrorHandler = {
  list: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 403) {
        return '没有权限访问权限管理功能';
      }
      return getErrorMessage(error, '加载权限列表');
    }
  },
  
  create: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '权限编码已存在，请使用其他编码';
      }
      return getErrorMessage(error, '创建权限');
    }
  },
  
  update: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '权限编码已存在，请使用其他编码';
      }
      return getErrorMessage(error, '更新权限');
    }
  },
  
  delete: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '该权限正在被使用，无法删除';
      }
      return getErrorMessage(error, '删除权限');
    }
  }
};

/**
 * 职位管理相关的错误处理
 */
export const positionErrorHandler = {
  list: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 401) {
        return '登录已过期，请重新登录';
      }
      if (errorInfo.code === 403) {
        return '没有权限访问职位管理功能';
      }
      return getErrorMessage(error, '获取职位列表');
    }
  },
  
  create: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '职位名称已存在，请使用其他名称';
      }
      if (errorInfo.code === 400) {
        return '职位信息不完整或格式不正确';
      }
      return getErrorMessage(error, '创建职位');
    }
  },
  
  update: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '职位名称已存在，请使用其他名称';
      }
      if (errorInfo.code === 404) {
        return '职位不存在';
      }
      return getErrorMessage(error, '更新职位');
    }
  },
  
  delete: {
    getErrorMessage: (error: any) => {
      const errorInfo = parseError(error);
      if (errorInfo.code === 409) {
        return '该职位正在被使用，无法删除';
      }
      if (errorInfo.code === 404) {
        return '职位不存在';
      }
      return getErrorMessage(error, '删除职位');
    }
  }
};

/**
 * 组织管理相关的错误处理
 */
export const organizationErrorHandler = {
  list: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法访问组织数据';
      }
      return error?.response?.data?.message || error?.message || '获取组织列表失败';
    }
  },
  create: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 409) {
        return '组织名称或编码已存在，请使用其他名称';
      }
      if (error?.response?.status === 400) {
        return '组织信息格式不正确，请检查输入';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法创建组织';
      }
      return error?.response?.data?.message || error?.message || '创建组织失败';
    }
  },
  update: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 409) {
        return '组织名称或编码已存在，请使用其他名称';
      }
      if (error?.response?.status === 404) {
        return '组织不存在或已被删除';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法修改组织';
      }
      return error?.response?.data?.message || error?.message || '更新组织失败';
    }
  },
  delete: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 409) {
        return '该组织下还有子组织或成员，无法删除';
      }
      if (error?.response?.status === 404) {
        return '组织不存在或已被删除';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法删除组织';
      }
      return error?.response?.data?.message || error?.message || '删除组织失败';
    }
  },
  batchUpdate: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 403) {
        return '权限不足，无法批量操作组织';
      }
      if (error?.response?.status === 400) {
        return '批量操作参数错误，请检查选择的组织';
      }
      return error?.response?.data?.message || error?.message || '批量操作失败';
    }
  },
  loadUsers: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      if (error?.response?.status === 403) {
        return '权限不足，无法获取用户列表';
      }
      return error?.response?.data?.message || error?.message || '获取用户列表失败';
    }
  }
};

// DocumentDetail 错误处理器
export const documentDetailErrorHandler = {
  load: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 404) {
        return '文档不存在或已被删除';
      }
      if (error?.response?.status === 403) {
        return '没有权限访问此文档';
      }
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      return error?.message || '加载文档失败';
    }
  },
  download: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 404) {
        return '文档不存在，无法下载';
      }
      if (error?.response?.status === 403) {
        return '没有权限下载此文档';
      }
      if (error?.response?.status === 401) {
        return '登录已过期，请重新登录';
      }
      return error?.message || '下载失败';
    }
  },
  rename: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 409) {
        return '文档名称已存在，请使用其他名称';
      }
      if (error?.response?.status === 404) {
        return '文档不存在，无法重命名';
      }
      if (error?.response?.status === 403) {
        return '没有权限重命名此文档';
      }
      if (error?.response?.status === 400) {
        return '文档名称格式不正确';
      }
      return error?.message || '重命名失败';
    }
  },
  move: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 404) {
        return '文档或目标文件夹不存在';
      }
      if (error?.response?.status === 403) {
        return '没有权限移动此文档';
      }
      if (error?.response?.status === 409) {
        return '目标位置已存在同名文档';
      }
      return error?.message || '移动失败';
    }
  },
  delete: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 404) {
        return '文档不存在，无法删除';
      }
      if (error?.response?.status === 403) {
        return '没有权限删除此文档';
      }
      if (error?.response?.status === 409) {
        return '文档正在使用中，无法删除';
      }
      return error?.message || '删除失败';
    }
  }
};

// 登录错误处理器
export const authErrorHandler = {
  login: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '用户名或密码错误';
      }
      if (error?.response?.status === 403) {
        return '账户已被禁用，请联系管理员';
      }
      if (error?.response?.status === 429) {
        return '登录尝试过于频繁，请稍后再试';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，请稍后重试';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，请检查网络设置';
      }
      return error?.response?.data?.message || error?.message || '登录失败，请重试';
    }
  }
};

// 权限演示错误处理器
export const permissionDemoErrorHandler = {
  refresh: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '权限不足，无法刷新数据';
      }
      if (error?.response?.status === 403) {
        return '访问被拒绝，请联系管理员';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，数据刷新失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法刷新数据';
      }
      return error?.response?.data?.message || error?.message || '数据刷新失败';
    }
  },
  search: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '权限不足，无法搜索权限';
      }
      if (error?.response?.status === 403) {
        return '访问被拒绝，请联系管理员';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，搜索失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法搜索';
      }
      return error?.response?.data?.message || error?.message || '搜索失败';
    }
  },
  filter: {
    getErrorMessage: (error: any): string => {
      if (error?.response?.status === 401) {
        return '权限不足，无法筛选数据';
      }
      if (error?.response?.status === 403) {
        return '访问被拒绝，请联系管理员';
      }
      if (error?.response?.status >= 500) {
        return '服务器错误，筛选失败';
      }
      if (error?.code === 'NETWORK_ERROR' || !error?.response) {
        return '网络连接失败，无法筛选';
      }
      return error?.response?.data?.message || error?.message || '筛选失败';
    }
  }
};

export default {
  getErrorMessage,
  parseError,
  documentErrorHandler,
  documentDetailErrorHandler,
  userErrorHandler,
  projectErrorHandler,
  taskErrorHandler,
  defectErrorHandler,
  permissionErrorHandler,
  positionErrorHandler,
  organizationErrorHandler,
  authErrorHandler,
  permissionDemoErrorHandler
};