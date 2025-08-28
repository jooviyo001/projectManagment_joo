/**
 * 缺陷管理API服务
 * 基于OpenAPI规范的缺陷管理接口
 */
import { http } from '@/utils/http';
import type { ApiResponse, PaginationResult, PaginationQuery } from '@/types/common';
import type {
  Defect,
  DefectForm,
  DefectFilter,
  DefectStatistics,
  DefectComment,
  DefectStatusHistory,
  DefectAttachment,
  DefectTrend,
  DefectStatus
} from '@/types/defect';

/**
 * 创建缺陷请求
 */
export interface CreateDefectRequest extends DefectForm {}

/**
 * 更新缺陷请求
 */
export interface UpdateDefectRequest extends Partial<DefectForm> {}

/**
 * 缺陷状态变更请求
 */
export interface ChangeDefectStatusRequest {
  status: DefectStatus;
  reason?: string;
  assignee_id?: string;
}

/**
 * 获取缺陷列表（分页查询）
 * @param params 分页查询参数
 * @returns 缺陷分页数据
 */
export async function getDefects(
  params: PaginationQuery & DefectFilter
): Promise<ApiResponse<{ records: Defect[], total?: number }>> {
  return await http.get('/defects/list', { params });
}

/**
 * 获取缺陷分页数据
 * @param params 分页查询参数
 * @returns 缺陷分页数据
 */
export async function getDefectsPagination(
  params: PaginationQuery & DefectFilter
): Promise<ApiResponse<PaginationResult<Defect>>> {
  return await http.get('/defects/page', params );
}

/**
 * 获取缺陷详情
 * @param id 缺陷ID
 * @returns 缺陷详情
 */
export async function getDefectById(id: string): Promise<ApiResponse<Defect>> {
  return await http.get(`/defects/${id}`);
}

/**
 * 创建缺陷
 * @param data 缺陷数据
 * @returns 创建结果
 */
export async function createDefect(data: CreateDefectRequest): Promise<ApiResponse<Defect>> {
  return await http.post('/defects/create', data);
}

/**
 * 更新缺陷
 * @param id 缺陷ID
 * @param data 更新数据
 * @returns 更新结果
 */
export async function updateDefect(id: string, data: UpdateDefectRequest): Promise<ApiResponse<Defect>> {
  return await http.put(`/defects/update/${id}`, data);

}

/**
 * 删除缺陷
 * @param id 缺陷ID
 * @returns 删除结果
 */
export async function deleteDefect(id: string): Promise<ApiResponse<null>> {
  return await http.delete(`/defects/delete/${id}`);
}

/**
 * 批量删除缺陷
 * @param ids 缺陷ID数组
 * @returns 删除结果
 */
export async function batchDeleteDefects(ids: string[]): Promise<ApiResponse<null>> {
  return await http.post('/defects/batch-delete', { ids });
}

/**
 * 变更缺陷状态
 * @param id 缺陷ID
 * @param data 状态变更数据
 * @returns 变更结果
 */
export async function changeDefectStatus(
  id: string, 
  data: ChangeDefectStatusRequest
): Promise<ApiResponse<Defect>> {
  return await http.put(`/defects/update/${id}/status`, data);

}

/**
 * 分配缺陷
 * @param id 缺陷ID
 * @param assignee_id 分配给的用户ID
 * @returns 分配结果
 */
export async function assignDefect(id: string, assignee_id: string): Promise<ApiResponse<Defect>> {
  return await http.put(`/defects/${id}/assign`, { assignee_id });
}


/**
 * 获取缺陷统计数据
 * @param params 统计参数
 * @returns 缺陷统计数据
 */
export async function getDefectStatistics(params?: {
  project_id?: string;
  dateRange?: [string, string];
  assignee_id?: string;
}): Promise<ApiResponse<DefectStatistics>> {
  return await http.get('/defects/statistics', params );
}

/**
 * 获取缺陷趋势数据
 * @param params 趋势参数
 * @returns 趋势数据
 */
export async function getDefectTrends(params: {
  start_date: string;
  end_date: string;
  project_id?: string;
  granularity?: 'day' | 'week' | 'month';
}): Promise<ApiResponse<DefectTrend[]>> {
  return await http.get('/defects/trends', params );
}

// 注意：缺陷评论功能已迁移到通用评论API
// 请使用 @/api/comments 中的以下函数：
// - getCommentsByTarget('defect', defectId) 获取缺陷评论列表
// - addDefectComment(defectId, content, isInternal) 添加缺陷评论
// - updateComment(commentId, data) 更新缺陷评论
// - deleteComment(commentId) 删除缺陷评论

/**
 * @deprecated 请使用 @/api/comments 中的 getCommentsByTarget('defect', defectId)
 */
export async function getDefectComments(defectId: string): Promise<ApiResponse<DefectComment[]>> {
  console.warn('getDefectComments is deprecated. Please use getCommentsByTarget from @/api/comments');
  return await http.get(`/defects/${defectId}/comments`);
}

/**
 * @deprecated 请使用 @/api/comments 中的 addDefectComment(defectId, content, isInternal)
 */
export async function addDefectComment(
  defectId: string,
  data: {
    content: string;
    isInternal?: boolean;
  }
): Promise<ApiResponse<DefectComment>> {
  console.warn('addDefectComment is deprecated. Please use addDefectComment from @/api/comments');
  return await http.post(`/defects/${defectId}/comments`, data);
}

/**
 * @deprecated 请使用 @/api/comments 中的 updateComment(commentId, data)
 */
export async function updateDefectComment(
  defectId: string,
  commentId: string,
  data: { content: string }
): Promise<ApiResponse<DefectComment>> {
  console.warn('updateDefectComment is deprecated. Please use updateComment from @/api/comments');
  return await http.put(`/defects/${defectId}/comments/${commentId}`, data);
}

/**
 * @deprecated 请使用 @/api/comments 中的 deleteComment(commentId)
 */
export async function deleteDefectComment(defectId: string, commentId: string): Promise<ApiResponse<null>> {
  console.warn('deleteDefectComment is deprecated. Please use deleteComment from @/api/comments');
  return await http.delete(`/defects/${defectId}/comments/${commentId}`);
}

/**
 * 获取缺陷状态流转历史
 * @param defectId 缺陷ID
 * @returns 状态历史
 */
export async function getDefectStatusHistory(defectId: string): Promise<ApiResponse<DefectStatusHistory[]>> {
  return await http.get(`/defects/${defectId}/status-history`);
}

/**
 * 上传缺陷附件
 * @param defectId 缺陷ID
 * @param file 文件
 * @returns 上传结果
 */
export async function uploadDefectAttachment(
  defectId: string,
  file: File
): Promise<ApiResponse<DefectAttachment>> {
  const formData = new FormData();
  formData.append('file', file);
  return await http.post(`/defects/${defectId}/attachments`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

/**
 * 删除缺陷附件
 * @param defectId 缺陷ID
 * @param attachmentId 附件ID
 * @returns 删除结果
 */
export async function deleteDefectAttachment(
  defectId: string,
  attachmentId: string
): Promise<ApiResponse<null>> {
  return await http.delete(`/defects/${defectId}/attachments/${attachmentId}`);
}

/**
 * 获取缺陷附件列表
 * @param defectId 缺陷ID
 * @returns 附件列表
 */
export async function getDefectAttachments(defectId: string): Promise<ApiResponse<DefectAttachment[]>> {
  return await http.get(`/defects/${defectId}/attachments`);
}

/**
 * 复制缺陷
 * @param id 缺陷ID
 * @returns 复制结果
 */
export async function duplicateDefect(id: string): Promise<ApiResponse<Defect>> {
  return await http.post(`/defects/${id}/duplicate`);
}

/**
 * 关联缺陷
 * @param id 缺陷ID
 * @param relatedIds 关联的缺陷ID数组
 * @returns 关联结果
 */
export async function linkDefects(id: string, relatedIds: string[]): Promise<ApiResponse<null>> {
  return await http.put(`/defects/${id}/link`, { relatedIds });
}

/**
 * 取消关联缺陷
 * @param id 缺陷ID
 * @param relatedId 要取消关联的缺陷ID
 * @returns 取消关联结果
 */
export async function unlinkDefect(id: string, relatedId: string): Promise<ApiResponse<null>> {
  return await http.delete(`/defects/${id}/link/${relatedId}`);
}

/**
 * 获取用户的缺陷
 * @param userId 用户ID
 * @param params 查询参数
 * @returns 用户缺陷列表
 */
export async function getUserDefects(
  userId: string,
  params?: {
    role?: 'assignee' | 'reporter';
    status?: DefectStatus[];
  }
): Promise<ApiResponse<Defect[]>> {
  return await http.get(`/defects/user/${userId}`, params);
}

// 缺陷API对象
export const defectsApi = {
  getDefects,
  getDefectsPagination,
  getDefectById,
  createDefect,
  updateDefect,
  deleteDefect,
  batchDeleteDefects,
  changeDefectStatus,
  assignDefect,

  getDefectStatistics,
  getDefectTrends,
  getDefectComments,
  addDefectComment,
  updateDefectComment,
  deleteDefectComment,
  getDefectStatusHistory,
  uploadDefectAttachment,
  deleteDefectAttachment,
  getDefectAttachments,
  duplicateDefect,
  linkDefects,
  unlinkDefect,
  getUserDefects
};

export default defectsApi;