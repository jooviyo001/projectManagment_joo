/**
 * API工具函数
 * 提供API请求相关的通用函数和类型定义
 */
import { http } from './http';
import { usersApi } from '@/api/users';

/**
 * API响应接口
 */
export interface ApiResponse<T> {
  code: number;
  data: T;
  message: string;
  success: boolean;
}

/**
 * 分页请求参数接口
 */
export interface PaginationQuery {
  page: number;
  limit: number;
  [key: string]: any; // 其他查询参数
}

/**
 * 分页响应接口
 */
export interface PaginationResult<T> {
  records: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

/**
 * 创建API请求
 * @param baseUrl API基础路径
 * @returns API请求对象
 */
export function createApi(baseUrl: string) {
  return {
    /**
     * 获取列表数据
     * @param params 查询参数
     * @returns 响应数据
     */
    getList: async <T>(params?: any): Promise<ApiResponse<T[]>> => {
      return await http.get(`${baseUrl}`, { params });
    },

    /**
     * 获取分页数据
     * @param params 分页查询参数
     * @returns 分页响应数据
     */
    getPagination: async <T>(params: PaginationQuery): Promise<ApiResponse<PaginationResult<T>>> => {
      return await http.get(`${baseUrl}/page`, { params });
    },

    /**
     * 获取单个数据
     * @param id 数据ID
     * @returns 响应数据
     */
    getById: async <T>(id: string): Promise<ApiResponse<T>> => {
      return await http.get(`${baseUrl}/${id}`);
    },

    /**
     * 创建数据
     * @param data 创建数据
     * @returns 响应数据
     */
    create: async <T, R = T>(data: T): Promise<ApiResponse<R>> => {
      return await http.post(`${baseUrl}`, data);
    },

    /**
     * 更新数据
     * @param id 数据ID
     * @param data 更新数据
     * @returns 响应数据
     */
    update: async <T, R = T>(id: string, data: Partial<T>): Promise<ApiResponse<R>> => {
      return await http.put(`${baseUrl}/${id}`, data);
    },

    /**
     * 删除数据
     * @param id 数据ID
     * @returns 响应数据
     */
    delete: async <T>(id: string): Promise<ApiResponse<T>> => {
      return await http.delete(`${baseUrl}/${id}`);
    },

    /**
     * 批量删除数据
     * @param ids 数据ID数组
     * @returns 响应数据
     */
    batchDelete: async <T>(ids: string[]): Promise<ApiResponse<T>> => {
      return await http.post(`${baseUrl}/batch-delete`, { ids });
    },

    /**
     * 自定义GET请求
     * @param path 请求路径
     * @param params 请求参数
     * @returns 响应数据
     */
    customGet: async <T>(path: string, params?: any): Promise<ApiResponse<T>> => {
      return await http.get(`${baseUrl}/${path}`, { params });
    },

    /**
     * 自定义POST请求
     * @param path 请求路径
     * @param data 请求数据
     * @returns 响应数据
     */
    customPost: async <T>(path: string, data?: any): Promise<ApiResponse<T>> => {
      return await http.post(`${baseUrl}/${path}`, data);
    },

    /**
     * 自定义PUT请求
     * @param path 请求路径
     * @param data 请求数据
     * @returns 响应数据
     */
    customPut: async <T>(path: string, data?: any): Promise<ApiResponse<T>> => {
      return await http.put(`${baseUrl}/${path}`, data);
    },

    /**
     * 自定义DELETE请求
     * @param path 请求路径
     * @param params 请求参数
     * @returns 响应数据
     */
    customDelete: async <T>(path: string, params?: any): Promise<ApiResponse<T>> => {
      return await http.delete(`${baseUrl}/${path}`, { params });
    }
  };
}

/**
 * 处理API响应
 * @param response API响应
 * @param successCallback 成功回调
 * @param errorCallback 错误回调
 */
export function handleApiResponse<T>(
  response: Promise<ApiResponse<T>>,
  successCallback: (data: T) => void,
  errorCallback?: (message: string) => void
): Promise<void> {
  return response
    .then((res) => {
      if (res.success) {
        successCallback(res.data);
      } else {
        if (errorCallback) {
          errorCallback(res.message);
        }
      }
    })
    .catch((error) => {
      if (errorCallback) {
        errorCallback(error.message || '请求失败');
      }
    });
}

/**
 * 创建通用CRUD API
 * @param resource 资源名称
 * @returns API对象
 */
export function createCrudApi(resource: string) {
  const baseUrl = `/${resource}`;
  return createApi(baseUrl);
}

/**
 * 获取部门列表
 * @returns 部门列表
 */
export async function getDepartments(): Promise<{id: number, name: string}[]> {
  try {
    const response = await http.get<ApiResponse<{
      records: Array<{
        id: number;
        name: string;
        description?: string;
        website?: string;
        logo?: string;
        is_active: boolean;
        created_at: string;
        updated_at: string;
      }>;
      total: number;
      page: number;
      size: number;
      pages: number;
    }>>('/organizations/list');
    
    // 从响应数据中提取组织列表，并转换为筛选组件需要的格式
    const organizations = response.data?.records || [];
    return organizations.map(org => ({
      id: org.id,
      name: org.name
    }));
  } catch (error) {
    console.error('获取部门列表失败', error);
    return [];
  }
}

/**
 * 获取用户列表
 * @param params 查询参数
 * @returns 用户列表
 */
export async function getUsers(params?: any): Promise<any> {
  // 构建查询参数，将前端参数映射到后端API参数
  const queryParams: any = {};
  
  if (params) {
    // 分页参数
    if (params.page) queryParams.page = params.page;
    if (params.limit || params.size) queryParams.size = params.limit || params.size;
    
    // 搜索参数 - 将search映射为keyword
    if (params.search && params.search.trim()) {
      queryParams.keyword = params.search.trim();
    }
    
    // 角色筛选
    if (params.role) queryParams.role = params.role;
    
    // 状态筛选 - 将status映射为is_active
    if (params.status) {
      if (params.status === 'active') {
        queryParams.is_active = true;
      } else if (params.status === 'inactive') {
        queryParams.is_active = false;
      }
    }
    
    // 部门筛选 - 将department映射为department_id
    if (params.department) queryParams.department_id = params.department;
    
    // 职位筛选
    if (params.position) queryParams.position = params.position;
  }
  
  // 使用API模块进行调用
  const response = await usersApi.getUsersPagination(queryParams);
  
  // 确保用户数据中的ID字段正确映射
  if (response.data && response.data.records && Array.isArray(response.data.records)) {
    response.data.records = response.data.records.map((user: any) => ({
      ...user,
      // 确保ID字段存在且为字符串格式
      id: user.id ? String(user.id) : user.user_id ? String(user.user_id) : String(user.id || user.user_id || '')
    }));
  }
  
  return response;
}

/**
 * 创建用户
 * @param userData 用户数据
 * @returns 创建结果
 */
export async function createUser(userData: any): Promise<any> {
  return await usersApi.createUser(userData);
}

/**
 * 更新用户
 * @param userId 用户ID
 * @param userData 用户数据
 * @returns 更新结果
 */
export async function updateUser(userId: string, userData: any): Promise<any> {
  return await usersApi.updateUser(userId, userData);
}

/**
 * 删除用户
 * @param userId 用户ID
 * @returns 删除结果
 */
export async function deleteUser(userId: string): Promise<any> {
  return await usersApi.deleteUser(userId);
}

/**
 * 切换用户状态
 * @param userId 用户ID
 * @param status 状态
 * @returns 切换结果
 */
export async function toggleUserStatus(userId: string, status?: string): Promise<any> {
  try {
    // 使用API模块的状态更新功能
    const userStatus: 'active' | 'inactive' | 'pending' = status === 'active' ? 'active' : 'inactive';
    return await usersApi.updateUserStatus(userId, userStatus);
  } catch (error: any) {
    // 如果专门的状态切换端点不存在，尝试使用通用的更新端点
    if (error.response?.status === 404 || error.response?.status === 405) {
      console.log('使用通用更新端点切换用户状态');
      const updated_ata: { status: 'active' | 'inactive' | 'pending' } = { 
        status: status === 'active' ? 'active' : 'inactive' 
      };
      return await usersApi.updateUser(userId, updated_ata);
    }
    throw error;
  }
}

/**
 * 获取任务列表
 * @param params 查询参数
 * @returns 任务列表
 */
export async function getTasks(params?: any): Promise<any> {
  const taskApi = createCrudApi('tasks');
  return await taskApi.getPagination(params);
}

/**
 * 创建任务
 * @param taskData 任务数据
 * @returns 创建结果
 */
export async function createTask(taskData: any): Promise<any> {
  const taskApi = createCrudApi('tasks');
  return await taskApi.create(taskData);
}

/**
 * 更新任务
 * @param taskId 任务ID
 * @param taskData 任务数据
 * @returns 更新结果
 */
export async function updateTask(taskId: string, taskData: any): Promise<any> {
  const taskApi = createCrudApi('tasks');
  return await taskApi.update(taskId, taskData);
}

/**
 * 更新任务状态
 * @param taskId 任务ID
 * @param status 状态
 * @returns 更新结果
 */
export async function updateTaskStatus(taskId: string, status: string): Promise<any> {
  const taskApi = createCrudApi('tasks');
  return await taskApi.customPut(`${taskId}/status`, { status });
}

/**
 * 删除任务
 * @param taskId 任务ID
 * @returns 删除结果
 */
export async function deleteTask(taskId: string): Promise<any> {
  const taskApi = createCrudApi('tasks');
  return await taskApi.delete(taskId);
}

/**
 * 获取项目列表
 * @param params 查询参数
 * @returns 项目列表
 */
export async function getProjects(params?: any): Promise<any> {
  const projectApi = createCrudApi('projects');
  return await projectApi.getPagination(params);
}

/**
 * 创建项目
 * @param projectData 项目数据
 * @returns 创建结果
 */
export async function createProject(projectData: any): Promise<any> {
  const projectApi = createCrudApi('projects');
  return await projectApi.create(projectData);
}

/**
 * 更新项目
 * @param project_id 项目ID
 * @param projectData 项目数据
 * @returns 更新结果
 */
export async function updateProject(project_id: string, projectData: any): Promise<any> {
  const projectApi = createCrudApi('projects');
  return await projectApi.update(project_id, projectData);
}

/**
 * 删除项目
 * @param project_id 项目ID
 * @returns 删除结果
 */
export async function deleteProject(project_id: string): Promise<any> {
  const projectApi = createCrudApi('projects');
  return await projectApi.delete(project_id);
}

/**
 * 获取项目详情
 * @param project_id 项目ID
 * @returns 项目详情
 */
export async function getProjectById(project_id: string): Promise<any> {
  const projectApi = createCrudApi('projects');
  return await projectApi.getById(project_id);
}

/**
 * 更新项目状态
 * @param project_id 项目ID
 * @param status 状态
 * @returns 更新结果
 */
export async function updateProjectStatus(project_id: string, status: string): Promise<any> {
  const projectApi = createCrudApi('projects');
  return await projectApi.customPut(`${project_id}/status`, { status });
}

/**
 * 获取组织列表
 * @param params 查询参数
 * @returns 组织列表
 */
export async function getOrganizations(params?: any): Promise<any> {
  const organizationApi = createCrudApi('organizations');
  return await organizationApi.getPagination(params);
}

/**
 * 创建组织
 * @param organizationData 组织数据
 * @returns 创建结果
 */
export async function createOrganization(organizationData: any): Promise<any> {
  const organizationApi = createCrudApi('organizations');
  return await organizationApi.create(organizationData);
}

/**
 * 更新组织
 * @param department_id 组织ID
 * @param organizationData 组织数据
 * @returns 更新结果
 */
export async function updateOrganization(department_id: string, organizationData: any): Promise<any> {
  const organizationApi = createCrudApi('organizations');
  return await organizationApi.update(department_id, organizationData);
}

/**
 * 删除组织
 * @param department_id 组织ID
 * @returns 删除结果
 */
export async function deleteOrganization(department_id: string): Promise<any> {
  const organizationApi = createCrudApi('organizations');
  return await organizationApi.delete(department_id);
}