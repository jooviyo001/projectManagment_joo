/**
 * 分页控制器
 * 用于管理分页状态和操作
 */
import { ref, computed, Ref } from 'vue';
import { PaginationParams, calculateTotalPages, hasNextPage, hasPreviousPage } from './pagination';

/**
 * 分页控制器接口
 */
export interface PaginationController {
  // 分页参数
  pagination: Ref<PaginationParams>;
  // 总页数
  totalPages: Ref<number>;
  // 是否有下一页
  hasNext: Ref<boolean>;
  // 是否有上一页
  hasPrevious: Ref<boolean>;
  // 页码列表
  pagebers: Ref<(number | string)[]>;
  // 跳转到指定页
  goToPage: (page: number) => void;
  // 跳转到下一页
  nextPage: () => void;
  // 跳转到上一页
  previousPage: () => void;
  // 跳转到第一页
  firstPage: () => void;
  // 跳转到最后一页
  lastPage: () => void;
  // 设置每页条数
  setlimit: (size: number) => void;
  // 设置总条数
  setTotal: (total: number) => void;
  // 重置分页
  reset: () => void;
}

/**
 * 创建分页控制器
 * @param initialPage 初始页码，默认为1
 * @param initialLimit 初始每页条数，默认为10
 * @param initialTotal 初始总条数，默认为0
 * @param maxPageButtons 最大显示的页码按钮数，默认为5
 * @returns 分页控制器对象
 */
export function usePaginationController(
  initialPage: number = 1,
  initialLimit: number = 10,
  initialTotal: number = 0,
  maxPageButtons: number = 5
): PaginationController {
  // 分页参数
  const pagination = ref<PaginationParams>({
    page: initialPage,
    limit: initialLimit,
    total: initialTotal
  });

  // 计算总页数
  const totalPages = computed(() => {
    return calculateTotalPages(pagination.value.total || 0, pagination.value.limit);
  });

  // 是否有下一页
  const hasNext = computed(() => {
    return hasNextPage(pagination.value.page, pagination.value.total || 0, pagination.value.limit);
  });

  // 是否有上一页
  const hasPrevious = computed(() => {
    return hasPreviousPage(pagination.value.page);
  });

  // 获取页码列表
  const pagebers = computed(() => {
    return getpagebers(pagination.value.page, totalPages.value, maxPageButtons);
  });

  // 跳转到指定页
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
      pagination.value.page = page;
    }
  };

  // 跳转到下一页
  const nextPage = () => {
    if (hasNext.value) {
      pagination.value.page++;
    }
  };

  // 跳转到上一页
  const previousPage = () => {
    if (hasPrevious.value) {
      pagination.value.page--;
    }
  };

  // 跳转到第一页
  const firstPage = () => {
    pagination.value.page = 1;
  };

  // 跳转到最后一页
  const lastPage = () => {
    pagination.value.page = totalPages.value;
  };

  // 设置每页条数
  const setlimit = (size: number) => {
    if (size > 0) {
      pagination.value.limit = size;
      // 重新计算当前页，确保不超出总页数
      if (pagination.value.page > totalPages.value) {
        pagination.value.page = totalPages.value || 1;
      }
    }
  };

  // 设置总条数
  const setTotal = (total: number) => {
    pagination.value.total = total;
    // 重新计算当前页，确保不超出总页数
    if (pagination.value.page > totalPages.value) {
      pagination.value.page = totalPages.value || 1;
    }
  };

  // 重置分页
  const reset = () => {
    pagination.value = {
      page: initialPage,
      limit: initialLimit,
      total: pagination.value.total
    };
  };

  return {
    pagination,
    totalPages,
    hasNext,
    hasPrevious,
    pagebers,
    goToPage,
    nextPage,
    previousPage,
    firstPage,
    lastPage,
    setlimit,
    setTotal,
    reset
  };
}

/**
 * 获取分页页码列表
 * @param currentPage 当前页码
 * @param totalPages 总页数
 * @param maxPageButtons 最大显示的页码按钮数
 * @returns 页码列表
 */
function getpagebers(
  currentPage: number,
  totalPages: number,
  maxPageButtons: number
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
 * 创建分页控制器（别名函数）
 * 提供与usePaginationController相同的功能，但使用不同的命名风格
 * @param options 分页控制器选项
 * @returns 分页控制器对象
 */
export function createPaginationController(options?: {
  initialPage?: number;
  initialLimit?: number;
  initialTotal?: number;
  maxPageButtons?: number;
  debounceDelay?: number;
  enableLogging?: boolean;
}): PaginationController {
  // 提取选项参数，设置默认值
  const {
    initialPage = 1,
    initialLimit = 10,
    initialTotal = 0,
    maxPageButtons = 5,
  } = options || {};

  // 调用原始的usePaginationController函数
  return usePaginationController(
    initialPage,
    initialLimit,
    initialTotal,
    maxPageButtons
  );
}