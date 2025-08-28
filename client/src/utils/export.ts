/**
 * 数据导出工具函数
 */

/**
 * 导出状态枚举
 */
export enum ExportStatus {
  PENDING = 'pending',
  EXPORTING = 'exporting',
  SUCCESS = 'success',
  ERROR = 'error'
}

/**
 * 导出格式枚举
 */
export enum ExportFormat {
  CSV = 'csv',
  EXCEL = 'excel',
  PDF = 'pdf',
  JSON = 'json'
}

/**
 * 导出选项接口
 */
export interface ExportOptions<T = any> {
  // 文件名
  filename: string;
  // 数据
  data: T[];
  // 列配置
  columns: {
    // 列标题
    title: string;
    // 数据字段
    dataIndex: keyof T;
    // 自定义格式化函数
    formatter?: (value: any, row: any) => string;
  }[];
  // 自定义格式化器
  customFormatters?: {
    [key in keyof T]?: (value: any, row: any) => string;
  };
  // 是否包含表头
  includeHeader?: boolean;
  // 分隔符 (CSV)
  delimiter?: string;
  // 字符集
  charset?: string;
  // 表格标题 (PDF, Excel)
  title?: string;
  // 表格描述 (PDF, Excel)
  description?: string;
  // 作者
  author?: string;
  // 页面方向 (PDF)
  orientation?: 'portrait' | 'landscape';
  // 页面大小 (PDF)
  limit?: string;
}

/**
 * 导出为CSV
 * @param options 导出选项
 */
export const exportToCsv = <T>(options: ExportOptions<T>): void => {
  const {
    filename,
    data,
    columns,
    customFormatters,
    includeHeader = true,
    delimiter = ','
  } = options;
  
  // 生成表头
  let csv = '';
  if (includeHeader) {
    csv += columns.map(column => `"${column.title}"`).join(delimiter) + '\n';
  }
  
  // 生成数据行
  csv += data.map(row => {
    return columns.map(column => {
      const key = column.dataIndex;
      let value: any = row[key];
      
      // 应用自定义格式化
      if (column.formatter) {
        value = column.formatter(value, row);
      } else if (customFormatters && customFormatters[key]) {
        value = customFormatters[key](value, row);
      }
      
      // 处理特殊字符
      if (value === null || value === undefined) {
        value = '';
      } else if (typeof value === 'string') {
        // 如果值包含双引号、逗号或换行符，需要用双引号包裹并转义双引号
        if (value.includes('"') || value.includes(delimiter) || value.includes('\n')) {
          value = `"${value.replace(/"/g, '""')}"`;  
        }
      }
      
      return value;
    }).join(delimiter);
  }).join('\n');
  
  // 创建Blob对象
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  
  // 下载文件
  downloadFile(blob, `${filename}.csv`);
};

/**
 * 导出为Excel
 * @param options 导出选项
 */
export const exportToExcel = <T>(options: ExportOptions<T>): void => {
  const {
    filename,
    data,
    columns,
    customFormatters,
    title,
    description,
    author
  } = options;
  
  // 创建一个简单的CSV，然后将其转换为Excel格式
  // 注意：实际项目中应该使用专门的Excel库，如SheetJS (xlsx)
  // 以下是一个简化的实现
  
  let csv = '';
  
  // 添加标题和描述
  if (title) {
    csv += `"${title}"\n\n`;
  }
  
  if (description) {
    csv += `"${description}"\n\n`;
  }
  
  // 添加表头
  csv += columns.map(column => `"${column.title}"`).join(',') + '\n';
  
  // 添加数据行
  csv += data.map(row => {
    return columns.map(column => {
      const key = column.dataIndex;
      let value: any = row[key];
      
      // 应用自定义格式化
      if (column.formatter) {
        value = column.formatter(value, row);
      } else if (customFormatters && customFormatters[key]) {
        value = customFormatters[key](value, row);
      }
      
      // 处理特殊字符
      if (value === null || value === undefined) {
        value = '';
      } else if (typeof value === 'string') {
        // 如果值包含双引号或逗号，需要用双引号包裹并转义双引号
        if (value.includes('"') || value.includes(',')) {
          value = `"${value.replace(/"/g, '""')}"`;  
        }
      }
      
      return value;
    }).join(',');
  }).join('\n');
  
  // 创建Blob对象
  const blob = new Blob([csv], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  
  // 下载文件
  downloadFile(blob, `${filename}.xls`);
  
  /* 
  // 使用SheetJS库的实现示例（需要安装依赖）
  import * as XLSX from 'xlsx';
  
  // 准备数据
  const worksheet = XLSX.utils.json_to_sheet(data.map(row => {
    const newRow: any = {};
    columns.forEach(column => {
      const key = column.dataIndex;
      let value = row[key];
      
      // 应用自定义格式化
      if (column.formatter) {
        value = column.formatter(value, row);
      } else if (customFormatters && customFormatters[key]) {
        value = customFormatters[key](value, row);
      }
      
      newRow[column.title] = value;
    });
    return newRow;
  }));
  
  // 创建工作簿
  const workbook = XLSX.utils.book_new();
  if (author) {
    workbook.Props = {
      Title: title || filename,
      Author: author,
      CreatedDate: new Date()
    };
  }
  
  // 添加工作表
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
  
  // 导出Excel
  XLSX.writeFile(workbook, `${filename}.xlsx`);
  */
};

/**
 * 导出为PDF
 * @param options 导出选项
 */
export const exportToPdf = <T>(options: ExportOptions<T>): void => {
  const {
    filename,
    data,
    columns,
    customFormatters,
    title,
    description,
    orientation = 'portrait',
    limit = 'A4'
  } = options;
  
  // 创建HTML表格
  let html = '<html><head><style>';
  html += 'table { width: 100%; border-collapse: collapse; }';
  html += 'th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }';
  html += 'th { background-color: #f2f2f2; }';
  html += 'h1, p { text-align: center; }';
  html += '</style></head><body>';
  
  // 添加标题和描述
  if (title) {
    html += `<h1>${title}</h1>`;
  }
  
  if (description) {
    html += `<p>${description}</p>`;
  }
  
  // 创建表格
  html += '<table>';
  
  // 添加表头
  html += '<thead><tr>';
  columns.forEach(column => {
    html += `<th>${column.title}</th>`;
  });
  html += '</tr></thead>';
  
  // 添加数据行
  html += '<tbody>';
  data.forEach(row => {
    html += '<tr>';
    columns.forEach(column => {
      const key = column.dataIndex;
      let value: any = row[key];
      
      // 应用自定义格式化
      if (column.formatter) {
        value = column.formatter(value, row);
      } else if (customFormatters && customFormatters[key]) {
        value = customFormatters[key](value, row);
      }
      
      // 处理null和undefined
      if (value === null || value === undefined) {
        value = '';
      }
      
      html += `<td>${value}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table></body></html>';
  
  // 使用iframe打印PDF（简单实现）
  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  document.body.appendChild(iframe);
  
  const iframeDoc = iframe.contentWindow?.document;
  if (iframeDoc) {
    iframeDoc.open();
    iframeDoc.write(html);
    iframeDoc.close();
    
    // 等待内容加载完成
    setTimeout(() => {
      iframe.contentWindow?.print();
      document.body.removeChild(iframe);
    }, 500);
  }
  
  /* 
  // 使用jsPDF库的实现示例（需要安装依赖）
  import jsPDF from 'jspdf';
  import 'jspdf-autotable';
  
  // 创建PDF文档
  const doc = new jsPDF({
    orientation: orientation,
    unit: 'mm',
    format: limit
  });
  
  // 添加标题和描述
  if (title) {
    doc.setFontSize(18);
    doc.text(title, doc.internal.limit.getWidth() / 2, 20, { align: 'center' });
  }
  
  if (description) {
    doc.setFontSize(12);
    doc.text(description, doc.internal.limit.getWidth() / 2, 30, { align: 'center' });
  }
  
  // 准备表格数据
  const tableHeaders = columns.map(column => column.title);
  const tableData = data.map(row => {
    return columns.map(column => {
      const key = column.dataIndex;
      let value = row[key];
      
      // 应用自定义格式化
      if (column.formatter) {
        value = column.formatter(value, row);
      } else if (customFormatters && customFormatters[key]) {
        value = customFormatters[key](value, row);
      }
      
      return value === null || value === undefined ? '' : value;
    });
  });
  
  // 添加表格
  (doc as any).autoTable({
    head: [tableHeaders],
    body: tableData,
    startY: title || description ? 40 : 20,
    theme: 'grid',
    styles: {
      fontSize: 10,
      cellPadding: 3,
      overflow: 'linebreak'
    },
    headStyles: {
      fillColor: [242, 242, 242],
      textColor: [0, 0, 0],
      fontStyle: 'bold'
    }
  });
  
  // 保存PDF
  doc.save(`${filename}.pdf`);
  */
};

/**
 * 导出为JSON
 * @param options 导出选项
 */
export const exportToJson = <T>(options: ExportOptions<T>): void => {
  const {
    filename,
    data,
    columns,
    customFormatters
  } = options;
  
  // 准备JSON数据
  const jsonData = data.map(row => {
    const newRow: any = {};
    
    columns.forEach(column => {
      const key = column.dataIndex;
      let value: any = row[key];
      
      // 应用自定义格式化
      if (column.formatter) {
        value = column.formatter(value, row);
      } else if (customFormatters && customFormatters[key]) {
        value = customFormatters[key](value, row);
      }
      
      newRow[String(key)] = value;
    });
    
    return newRow;
  });
  
  // 创建Blob对象
  const blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json;charset=utf-8;' });
  
  // 下载文件
  downloadFile(blob, `${filename}.json`);
};

/**
 * 下载文件
 * @param blob Blob对象
 * @param filename 文件名
 */
const downloadFile = (blob: Blob, filename: string): void => {
  // 创建下载链接
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  
  // 添加到文档并触发点击
  document.body.appendChild(link);
  link.click();
  
  // 清理
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

/**
 * 导出数据
 * @param format 导出格式
 * @param options 导出选项
 */
export const exportData = <T>(format: ExportFormat, options: ExportOptions<T>): void => {
  switch (format) {
    case ExportFormat.CSV:
      exportToCsv(options);
      break;
    case ExportFormat.EXCEL:
      exportToExcel(options);
      break;
    case ExportFormat.PDF:
      exportToPdf(options);
      break;
    case ExportFormat.JSON:
      exportToJson(options);
      break;
    default:
      throw new Error(`不支持的导出格式: ${format}`);
  }
};

export default {
  ExportStatus,
  ExportFormat,
  exportToCsv,
  exportToExcel,
  exportToPdf,
  exportToJson,
  exportData
};