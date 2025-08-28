/**
 * 评论管理API服务
 * 基于OpenAPI规范的评论管理接口
 */
import { http } from '@/utils/http';
import type { ApiResponse, PaginationResult, PaginationQuery } from '@/types/common';
import type {
  Comment,
  CreateCommentRequest,
  UpdateCommentRequest,
  CommentListQuery
} from '@/types/comment';

/**
 * 添加评论
 * POST /api/v1/comments/add
 * @param data 评论数据
 * @returns 创建的评论
 */
export async function addComment(
  data: CreateCommentRequest
): Promise<ApiResponse<Comment>> {
  return await http.post('/comments/add', data);
}

/**
 * 获取评论列表
 * GET /api/v1/comments/commentlist
 * @param params 查询参数
 * @returns 评论列表
 */
export async function getCommentList(
  params?: CommentListQuery & PaginationQuery
): Promise<ApiResponse<PaginationResult<Comment>>> {
  return await http.get('/comments/commentlist', params );
}

/**
 * 获取评论详情
 * GET /api/v1/comments/{comment_id}
 * @param commentId 评论ID
 * @returns 评论详情
 */
export async function getCommentById(
  commentId: string
): Promise<ApiResponse<Comment>> {
  return await http.get(`/comments/${commentId}`);
}

/**
 * 更新评论
 * PUT /api/v1/comments/{comment_id}
 * @param commentId 评论ID
 * @param data 更新数据
 * @returns 更新后的评论
 */
export async function updateComment(
  commentId: string,
  data: UpdateCommentRequest
): Promise<ApiResponse<Comment>> {
  return await http.put(`/comments/${commentId}`, data);
}

/**
 * 删除评论
 * DELETE /api/v1/comments/{comment_id}
 * @param commentId 评论ID
 * @returns 删除结果
 */
export async function deleteComment(
  commentId: string
): Promise<ApiResponse<null>> {
  return await http.delete(`/comments/${commentId}`);
}

/**
 * 根据目标对象获取评论列表（便捷方法）
 * @param targetType 目标类型
 * @param targetId 目标ID
 * @param params 额外查询参数
 * @returns 评论列表
 */
export async function getCommentsByTarget(
  targetType: 'defect' | 'task' | 'project',
  targetId: string,
  params?: Omit<CommentListQuery & PaginationQuery, 'target_type' | 'target_id'>
): Promise<ApiResponse<PaginationResult<Comment>>> {
  return await getCommentList({
    page: 1,
    limit: 20,
    ...params,
    target_type: targetType,
    target_id: targetId
  });
}


/**
 * 为缺陷添加评论（便捷方法）
 * @param defectId 缺陷ID
 * @param content 评论内容
 * @param isInternal 是否为内部评论
 * @returns 创建的评论
 */
export async function addDefectComment(
  defectId: string,
  content: string,
  isInternal: boolean = false
): Promise<ApiResponse<Comment>> {
  return await addComment({
    content,
    target_type: 'defect',
    target_id: defectId,
    is_internal: isInternal
  });
}

/**
 * 为任务添加评论（便捷方法）
 * @param taskId 任务ID
 * @param content 评论内容
 * @param isInternal 是否为内部评论
 * @returns 创建的评论
 */
export async function addTaskComment(
  taskId: string,
  content: string,
  isInternal: boolean = false
): Promise<ApiResponse<Comment>> {
  return await addComment({
    content,
    target_type: 'task',
    target_id: taskId,
    is_internal: isInternal
  });
}

/**
 * 为项目添加评论（便捷方法）
 * @param projectId 项目ID
 * @param content 评论内容
 * @param isInternal 是否为内部评论
 * @returns 创建的评论
 */
export async function addProjectComment(
  projectId: string,
  content: string,
  isInternal: boolean = false
): Promise<ApiResponse<Comment>> {
  return await addComment({
    content,
    target_type: 'project',
    target_id: projectId,
    is_internal: isInternal
  });
}

/**
 * 评论API对象（统一导出）
 */
export const commentsApi = {
  // 基础CRUD操作
  addComment,
  getCommentList,
  getCommentById,
  updateComment,
  deleteComment,
  
  // 便捷方法
  getCommentsByTarget,
  addDefectComment,
  addTaskComment,
  addProjectComment
};

export default commentsApi;