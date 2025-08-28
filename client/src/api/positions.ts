import { http } from '@/utils/http';
import type { Position, PositionSearchParams, PositionFormData } from '@/types/position';
import type { ApiResponse, PaginationResult } from '@/types/common';

// 职位API接口
export const positionApi = {
  // 获取职位列表
  getPositions(params: PositionSearchParams): Promise<ApiResponse<PaginationResult<Position>>> {
    params.limit = 10;
    params.page = 1;
    return http.get('/positions/positionPage', params );
  },

  // 获取职位详情
  getPosition(id: string | number): Promise<ApiResponse<Position>> {
    return http.get(`/positions/${id}`);
  },

  // 更新职位
  updatePosition(id: string | number, data: PositionFormData): Promise<ApiResponse<Position>> {
    return http.put(`/positions/${id}`, data);
  },
  // 创建职位
  createPosition(data: PositionFormData): Promise<ApiResponse<Position>> {
    return http.post('/positions/add', data);
  },

  // 删除职位
  deletePosition(id: string | number): Promise<ApiResponse<void>> {
    return http.delete(`/positions/${id}`);
  },

  // 批量删除职位
  batchDeletePositions(ids: (string | number)[]): Promise<ApiResponse<void>> {
    return http.post('/positions/batch-delete', { ids });
  },

  // 获取职位级别列表
  getLevels(): Promise<ApiResponse<{ label: string; value: string }[]>> {
    return http.get('/positions/levels'); // 假设API返回的是数组   [{ label: '高级', value: '高级' }, { label: '中级', value: '中级' }, { label: '初级', value: '初级' }]
  },

  // 获取职位状态列表
  getStatuses(): Promise<ApiResponse<{ label: string; value: string }[]>> {
    return http.get('/positions/statuses'); // 假设API返回的是数组   [{ label: '正常', value: '正常' }, { label: '停用', value: '停用' }]
  },

  // 检查职位名称是否可用
  checkPositionName(name: string, excludeId?: string | number): Promise<ApiResponse<{ available: boolean }>> {
    const params: any = { name };
    if (excludeId) {
      params.excludeId = excludeId;
    }
    return http.get('/positions/check-name?name=' + name, params );
  },
  // 检查职位编码是否可用
  checkPositionCode(code: string, excludeId?: string | number): Promise<ApiResponse<{ available: boolean }>> {
    const params: any = { code };
    if (excludeId) {
      params.excludeId = excludeId;
    }
    return http.get('/positions/check-code?code=' + code, params );
  }
};