/**
 * 参数序列化测试工具
 * 用于验证API参数格式化是否正确
 */

/**
 * 测试参数序列化
 * @param params 测试参数
 * @returns 序列化后的查询字符串
 */
export function testParamSerialization(params: any): string {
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

/**
 * 测试示例
 */
export function runParamTests() {
  console.log('=== 参数序列化测试 ===');
  
  // 测试1: 普通参数
  const test1 = {
    page: 1,
    limit: 10,
    keyword: 'test'
  };
  console.log('测试1 - 普通参数:', testParamSerialization(test1));
  // 期望输出: page=1&limit=10&keyword=test
  
  // 测试2: 数组参数
  const test2 = {
    tags: ['frontend', 'backend', 'api'],
    memberIds: [1, 2, 3],
    status: 'active'
  };
  console.log('测试2 - 数组参数:', testParamSerialization(test2));
  // 期望输出: tags=frontend,backend,api&memberIds=1,2,3&status=active
  
  // 测试3: 混合参数（包含空值）
  const test3 = {
    page: 1,
    tags: ['ui', 'ux'],
    empty: null,
    undefined: undefined,
    emptyArray: [],
    search: ''
  };
  console.log('测试3 - 混合参数:', testParamSerialization(test3));
  // 期望输出: page=1&tags=ui,ux&search=
  
  // 测试4: 对象参数（修复 [object Object] 问题）
  const test4 = {
    page: 1,
    filter: {
      status: 'active',
      priority: 'high'
    },
    dateRange: {
      start: '2024-01-01',
      end: '2024-12-31'
    },
    search: 'test'
  };
  console.log('测试4 - 对象参数:', testParamSerialization(test4));
  // 期望输出: page=1&filter={"status":"active","priority":"high"}&dateRange={"start":"2024-01-01","end":"2024-12-31"}&search=test
  
  console.log('=== 测试完成 ===');
}