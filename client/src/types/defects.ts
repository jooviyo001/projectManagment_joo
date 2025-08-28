/**
 * 缺陷统计相关类型定义
 */

/**
 * 缺陷统计数据
 */
export interface DefectStatistics {
  total: number;
  myDefects: number;
  overdueDefects: number;
  resolvedDefects: number;
  openDefects: number;
}