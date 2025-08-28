/**
 * 日期时间工具函数
 * 提供统一的日期时间格式化和处理功能
 */

import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import utc from 'dayjs/plugin/utc';
import timezonePlugin from 'dayjs/plugin/timezone';
import 'dayjs/locale/zh-cn';

// 扩展dayjs插件
dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.extend(timezonePlugin);
dayjs.locale('zh-cn');

/**
 * 格式化日期时间
 * @param date 日期字符串或Date对象
 * @param format 格式化模板，默认为 'YYYY-MM-DD HH:mm:ss'
 * @returns 格式化后的日期字符串
 */
export function formatDateTime(date: string | Date | null | undefined, format: string = 'YYYY-MM-DD HH:mm:ss'): string {
  if (!date) return '-';
  
  try {
    return dayjs(date).format(format);
  } catch (error) {
    console.warn('日期格式化失败:', error);
    return '-';
  }
}

/**
 * 格式化日期
 * @param date 日期字符串或Date对象
 * @returns 格式化后的日期字符串 (YYYY-MM-DD)
 */
export function formatDate(date: string | Date | null | undefined): string {
  return formatDateTime(date, 'YYYY-MM-DD');
}

/**
 * 格式化时间
 * @param date 日期字符串或Date对象
 * @returns 格式化后的时间字符串 (HH:mm:ss)
 */
export function formatTime(date: string | Date | null | undefined): string {
  return formatDateTime(date, 'HH:mm:ss');
}

/**
 * 获取相对时间
 * @param date 日期字符串或Date对象
 * @returns 相对时间字符串，如 '2小时前'
 */
export function getRelativeTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  
  try {
    return dayjs(date).fromNow();
  } catch (error) {
    console.warn('相对时间计算失败:', error);
    return '-';
  }
}

/**
 * 判断日期是否为今天
 * @param date 日期字符串或Date对象
 * @returns 是否为今天
 */
export function isToday(date: string | Date | null | undefined): boolean {
  if (!date) return false;
  
  try {
    return dayjs(date).isSame(dayjs(), 'day');
  } catch (error) {
    return false;
  }
}

/**
 * 判断日期是否为昨天
 * @param date 日期字符串或Date对象
 * @returns 是否为昨天
 */
export function isYesterday(date: string | Date | null | undefined): boolean {
  if (!date) return false;
  
  try {
    return dayjs(date).isSame(dayjs().subtract(1, 'day'), 'day');
  } catch (error) {
    return false;
  }
}

/**
 * 判断日期是否为本周
 * @param date 日期字符串或Date对象
 * @returns 是否为本周
 */
export function isThisWeek(date: string | Date | null | undefined): boolean {
  if (!date) return false;
  
  try {
    return dayjs(date).isSame(dayjs(), 'week');
  } catch (error) {
    return false;
  }
}

/**
 * 判断日期是否为本月
 * @param date 日期字符串或Date对象
 * @returns 是否为本月
 */
export function isThisMonth(date: string | Date | null | undefined): boolean {
  if (!date) return false;
  
  try {
    return dayjs(date).isSame(dayjs(), 'month');
  } catch (error) {
    return false;
  }
}

/**
 * 计算两个日期之间的天数差
 * @param startDate 开始日期
 * @param endDate 结束日期
 * @returns 天数差
 */
export function getDaysDiff(startDate: string | Date, endDate: string | Date): number {
  try {
    return dayjs(endDate).diff(dayjs(startDate), 'day');
  } catch (error) {
    console.warn('日期差计算失败:', error);
    return 0;
  }
}

/**
 * 计算两个日期之间的小时差
 * @param startDate 开始日期
 * @param endDate 结束日期
 * @returns 小时差
 */
export function getHoursDiff(startDate: string | Date, endDate: string | Date): number {
  try {
    return dayjs(endDate).diff(dayjs(startDate), 'hour');
  } catch (error) {
    console.warn('小时差计算失败:', error);
    return 0;
  }
}

/**
 * 获取当前时间戳
 * @returns 当前时间戳（毫秒）
 */
export function getCurrentTimestamp(): number {
  return Date.now();
}

/**
 * 获取当前日期时间字符串
 * @param format 格式化模板
 * @returns 当前日期时间字符串
 */
export function getCurrentDateTime(format: string = 'YYYY-MM-DD HH:mm:ss'): string {
  return dayjs().format(format);
}

/**
 * 获取当前日期字符串
 * @returns 当前日期字符串 (YYYY-MM-DD)
 */
export function getCurrentDate(): string {
  return dayjs().format('YYYY-MM-DD');
}

/**
 * 获取当前时间字符串
 * @returns 当前时间字符串 (HH:mm:ss)
 */
export function getCurrentTime(): string {
  return dayjs().format('YYYY-MM-DD HH:mm:ss');
}

/**
 * 解析日期字符串
 * @param dateString 日期字符串
 * @param format 解析格式
 * @returns dayjs对象
 */
export function parseDate(dateString: string, format?: string): dayjs.Dayjs {
  return format ? dayjs(dateString, format) : dayjs(dateString);
}

/**
 * 验证日期字符串是否有效
 * @param dateString 日期字符串
 * @param format 验证格式
 * @returns 是否有效
 */
export function isValidDate(dateString: string, format?: string): boolean {
  try {
    const parsed = format ? dayjs(dateString, format, true) : dayjs(dateString);
    return parsed.isValid();
  } catch (error) {
    return false;
  }
}

/**
 * 获取日期范围内的所有日期
 * @param startDate 开始日期
 * @param endDate 结束日期
 * @returns 日期数组
 */
export function getDateRange(startDate: string | Date, endDate: string | Date): string[] {
  const dates: string[] = [];
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  
  let current = start;
  while (current.isBefore(end) || current.isSame(end, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  
  return dates;
}

/**
 * 智能格式化日期时间
 * 根据时间距离现在的长短，选择合适的显示格式
 * @param date 日期字符串或Date对象
 * @returns 智能格式化后的字符串
 */
export function smartFormatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  
  try {
    const target = dayjs(date);
    const now = dayjs();
    const diffMinutes = now.diff(target, 'minute');
    const diffHours = now.diff(target, 'hour');
    const diffDays = now.diff(target, 'day');
    
    if (diffMinutes < 1) {
      return '刚刚';
    } else if (diffMinutes < 60) {
      return `${diffMinutes}分钟前`;
    } else if (diffHours < 24) {
      return `${diffHours}小时前`;
    } else if (diffDays < 7) {
      return `${diffDays}天前`;
    } else if (target.isSame(now, 'year')) {
      return target.format('MM-DD HH:mm');
    } else {
      return target.format('YYYY-MM-DD');
    }
  } catch (error) {
    console.warn('智能日期格式化失败:', error);
    return '-';
  }
}

/**
 * 日期时间常量
 */
export const DATE_FORMATS = {
  DATE: 'YYYY-MM-DD',
  TIME: 'HH:mm:ss',
  DATETIME: 'YYYY-MM-DD HH:mm:ss',
  DATETIME_SHORT: 'MM-DD HH:mm',
  MONTH_DAY: 'MM-DD',
  YEAR_MONTH: 'YYYY-MM',
  ISO: 'YYYY-MM-DDTHH:mm:ss.SSSZ'
} as const;

/**
 * 时区相关工具
 */
export const timezoneUtils = {
  /**
   * 转换为本地时区
   * @param date 日期
   * @param fromTimezone 源时区
   * @returns 本地时区的日期
   */
  toLocal(date: string | Date, fromTimezone: string = 'UTC'): dayjs.Dayjs {
    return dayjs.tz(date, fromTimezone).local();
  },
  
  /**
   * 转换为指定时区
   * @param date 日期
   * @param toTimezone 目标时区
   * @returns 指定时区的日期
   */
  to(date: string | Date, toTimezone: string): dayjs.Dayjs {
    return dayjs(date).tz(toTimezone);
  },
  
  /**
   * 获取当前时区
   * @returns 当前时区字符串
   */
  getCurrent(): string {
    return dayjs.tz.guess();
  }
};

export default {
  formatDateTime,
  formatDate,
  formatTime,
  getRelativeTime,
  isToday,
  isYesterday,
  isThisWeek,
  isThisMonth,
  getDaysDiff,
  getHoursDiff,
  getCurrentTimestamp,
  getCurrentDateTime,
  getCurrentDate,
  getCurrentTime,
  parseDate,
  isValidDate,
  getDateRange,
  smartFormatDateTime,
  DATE_FORMATS,
  timezoneUtils
};