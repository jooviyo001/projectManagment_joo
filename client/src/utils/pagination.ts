/**
 * 分页工具函数
 * 提供分页相关的通用函数和类型定义
 */

/**
 * 分页参数接口
 */
export interface PaginationParams {
  page: number;
  limit: number;
  total?: number;
}

/**
 * 分页响应接口
 */
export interface PaginationResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

/**
 * 创建默认分页参数
 * @param page 页码，默认为1
 * @param limit 每页条数，默认为10
 * @returns 分页参数对象
 */
export function createDefaultPagination(page: number = 1, limit: number = 10): PaginationParams {
  return {
    page,
    limit
  };
}

/**
 * 计算总页数
 * @param total 总条数
 * @param limit 每页条数
 * @returns 总页数
 */
export function calculateTotalPages(total: number, limit: number): number {
  return Math.ceil(total / limit);
}

/**
 * 检查是否有下一页
 * @param page 当前页码
 * @param total 总条数
 * @param limit 每页条数
 * @returns 是否有下一页
 */
export function hasNextPage(page: number, total: number, limit: number): boolean {
  return page < calculateTotalPages(total, limit);
}

/**
 * 检查是否有上一页
 * @param page 当前页码
 * @returns 是否有上一页
 */
export function hasPreviousPage(page: number): boolean {
  return page > 1;
}

/**
 * 获取分页范围
 * @param page 当前页码
 * @param total 总条数
 * @param limit 每页条数
 * @returns 当前页的数据范围，例如："显示 1-10 条，共 100 条"
 */
export function getPaginationRange(page: number, total: number, limit: number): string {
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  return `显示 ${start}-${end} 条，共 ${total} 条`;
}

/**
 * 创建分页响应对象
 * @param data 当前页数据
 * @param total 总条数
 * @param page 当前页码
 * @param limit 每页条数
 * @returns 分页响应对象
 */
export function createPaginationResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginationResponse<T> {
  return {
    data,
    total,
    page,
    limit,
    hasMore: hasNextPage(page, total, limit)
  };
}

/**
 * 获取分页页码列表
 * @param currentPage 当前页码
 * @param totalPages 总页数
 * @param maxPageButtons 最大显示的页码按钮数，默认为5
 * @returns 页码列表
 */
export function getpagebers(
  currentPage: number,
  totalPages: number,
  maxPageButtons: number = 5
): (number | string)[] {
  if (totalPages <= maxPageButtons) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const halfMaxButtons = Math.floor(maxPageButtons / 2);
  let startPage = Math.max(currentPage - halfMaxButtons, 1);
  let endPage = startPage + maxPageButtons - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(endPage - maxPageButtons + 1, 1);
  }

  const pages: (number | string)[] = [];

  // 添加第一页
  if (startPage > 1) {
    pages.push(1);
    if (startPage > 2) {
      pages.push('...');
    }
  }

  // 添加中间页码
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  // 添加最后一页
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      pages.push('...');
    }
    pages.push(totalPages);
  }

  return pages;
}

/**
 * 解析分页响应数据
 * @param response API响应数据
 * @returns 解析后的分页数据
 */
export function parsePaginationResponse<T>(response: any): PaginationResponse<T> {
  if (!response || !response.data) {
    return createPaginationResponse<T>([], 0, 1, 10);
  }

  const { data, total, page, limit } = response.data;
  return createPaginationResponse<T>(
    data || [],
    total || 0,
    page || 1,
    limit || 10
  );
}

/**
 * 处理分页错误
 * @param error 错误对象
 * @param callback 错误回调函数
 */
export function handlePaginationError(error: any, callback?: (message: string) => void): void {
  const message = error?.message || '获取分页数据失败';
  console.error(message, error);
  if (callback) {
    callback(message);
  }
}

/**
 * 标准化分页参数
 * @param params 原始参数
 * @returns 标准化后的分页参数
 */
export function standardizePaginationParams(params: any = {}): PaginationParams {
  return {
    page: parseInt(params.page || '1', 10),
    limit: parseInt(params.limit || '10', 10),
    ...params
  };
}