import { http } from '@/utils/http';
import type { ApiResponse } from '@/types/common';

// 文档接口类型定义
export interface Document {
  data: Document | { id: string; name: string; type: "document" | "folder"; size?: number | undefined; fileType?: string | undefined; parentId?: string | undefined; created_at: string; updated_at: string; downloadUrl?: string | undefined; previewUrl?: string | undefined; path?: string | undefined; createdBy?: { id: string; name: string; } | undefined; } | null;
  id: string;
  name: string;
  type: 'document' | 'folder';
  size?: number;
  fileType?: string;
  parentId?: string;
  created_at: string;
  updated_at: string;
  downloadUrl?: string;
  previewUrl?: string;
  path?: string;
  createdBy?: {
    id: string;
    name: string;
  };
}

export interface CreateFolderRequest {
  name: string;
  parentId?: string;
}

export interface UploadDocumentRequest {
  name: string;
  fileType: string;
  size: number;
  parentId: string;
}

export interface UploadFileRequest {
  file: File;
  parentId?: string;
  description?: string;
}

export interface DocumentListParams {
  parentId?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'size' | 'created_at' | 'updated_at';
  sortOrder?: 'asc' | 'desc';
}

export interface DocumentListResponse {
  records: any;
  data: any;
  documents: Document[];
  total: number;
  page: number;
  limit: number;
}

export interface RenameDocumentRequest {
  id: string;
  name: string;
}

export interface MoveDocumentRequest {
  id: string;
  targetParentId?: string;
}

// 服务端->前端数据映射
const mapServerDoc = (d: any): Document => {
  const mapped: any = {
    id: d.id,
    name: d.name,
    type: (String(d.type || '').toLowerCase() as 'document' | 'folder'),
    size: (d.file_size ?? d.size ?? d.folder_size ?? d.total_size),
    fileType: d.file_type ?? d.fileType,
    parentId: d.parent_id ?? d.parentId,
    created_at: d.created_at,
    updated_at: d.updated_at,
    downloadUrl: d.download_url ?? d.downloadUrl,
    previewUrl: d.preview_url ?? d.previewUrl,
    path: d.path,
    createdBy: d.createdBy || (d.creator_name ? { id: d.creator_id ?? '', name: d.creator_name } : undefined)
  };
  // 透传后端姓名字段，供前端直接渲染
  if (d.creator_name != null) mapped.creator_name = d.creator_name;
  if (d.updater_name != null) mapped.updater_name = d.updater_name;
  return mapped as Document;
};

const mapList = (res: any): DocumentListResponse => {
  const records = Array.isArray(res?.records)
    ? res.records
    : Array.isArray(res?.data?.records)
      ? res.data.records
      : [];
  const total = res?.total ?? res?.data?.total ?? 0;
  const page = res?.page ?? res?.data?.page ?? 1;
  const limit = res?.limit ?? res?.data?.limit ?? 10;

  return {
    data: {
      records,
      total,
      page,
      limit
    },
    documents: records.map(mapServerDoc),
  total,
  page,
  limit,
  records: undefined,
};
};

// 文档管理API
export const documentsApi = {
  // 获取文档列表
  getDocuments: (params: DocumentListParams = {}): Promise<DocumentListResponse> => {
    const query: any = {
      page: params.page || 1,
      limit: params.limit || 10
    };
    if (params.parentId) {
      query.parent_id = params.parentId;
    }
    if (params.search) {
      query.search = params.search;
    }
    if (params.sortBy) {
      // 后端通常使用下划线命名
      query.sort_by = params.sortBy;
    }
    if (params.sortOrder) {
      query.sort_order = params.sortOrder;
    }
    return http.get('/documents', query).then((res: any) => mapList(res));
  },

  // 获取单个文档详情
  getDocument: (id: string): Promise<Document> => {
    return http.get(`/documents/${id}`).then((res: any) => {
      const raw =
        res?.id
          ? res
          : res?.data?.id
          ? res.data
          : res?.data?.data
          ? res.data.data
          : res;
      return mapServerDoc(raw);
    });
  },

  // 创建文件夹（对齐后端路径与参数命名）
  createFolder: (data: CreateFolderRequest): Promise<Document> => {
    const payload: any = {
      name: data.name,
      parent_id: data.parentId
    };
    return http.post('/documents/folder', payload).then((res: any) => mapServerDoc(res));
  },

  // 上传文档（对齐后端：multipart 含 file、name、parent_id）
  uploadDocument: (data: UploadFileRequest): Promise<Document> => {
    const formData = new FormData();
    formData.append('file', data.file);
    formData.append('name', data.file.name);
    if (data.parentId) {
      formData.append('parent_id', data.parentId);
    }

    return http.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then((res: any) => mapServerDoc(res));
  },

  // 批量上传文档（后端未实现 /documents/upload/batch，保留原定义以兼容后续）
  uploadMultipleDocuments: (files: File[], parentId?: string): Promise<ApiResponse<Document[]>> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append(`files`, file);
    });
    if (parentId) {
      formData.append('parent_id', parentId);
    }

    return http.post('/documents/upload/batch', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // 重命名文档/文件夹
  renameDocument: (data: RenameDocumentRequest): Promise<Document> => {
    return http.put(`/documents/${data.id}/rename`, { name: data.name }).then((res: any) => mapServerDoc(res));
  },

  // 移动文档/文件夹（后端未实现，保留）
  moveDocument: (data: MoveDocumentRequest): Promise<ApiResponse<Document>> => {
    return http.put(`/documents/${data.id}/move`, { 
      targetParentId: data.targetParentId 
    });
  },

  // 删除文档/文件夹
  deleteDocument: (id: string): Promise<ApiResponse<void>> => {
    return http.delete(`/documents/${id}`);
  },

  // 批量删除文档/文件夹（后端未实现 /documents/batch，保留）
  deleteMultipleDocuments: (ids: string[]): Promise<ApiResponse<void>> => {
    return http.delete('/documents/batch', { data: { ids } });
  },

  // 下载文档（使用 http.download）
  downloadDocument: (id: string): Promise<Blob> => {
    return http.download(`/documents/${id}/download`);
  },

  // 获取文档预览URL（后端未实现 /documents/{id}/preview，保留）
  getPreviewUrl: (id: string): Promise<ApiResponse<{ previewUrl: string }>> => {
    return http.get(`/documents/${id}/preview`);
  },

  // 搜索文档（后端未实现 /documents/search，保留）
  searchDocuments: (query: string, parentId?: string): Promise<ApiResponse<Document[]>> => {
    return http.get('/documents/search', { query, parent_id: parentId });
  },

  // 获取文档路径（后端未实现 /documents/{id}/path，保留）
  getDocumentPath: (id: string): Promise<ApiResponse<Document[]>> => {
    return http.get(`/documents/${id}/path`);
  },

  // 复制文档/文件夹（后端未实现 /documents/{id}/copy，保留）
  copyDocument: (id: string, targetParentId?: string): Promise<ApiResponse<Document>> => {
    return http.post(`/documents/${id}/copy`, { targetParentId });
  },

  // 获取文档统计信息（对齐后端 /documents/statistics，并做字段映射）
  getDocumentStats: (): Promise<{
    totalDocuments: number;
    totalFolders: number;
    totalSize: number;
    recentDocuments: Document[];
  }> => {
    return http.get('/documents/statistics').then((res: any) => ({
      totalDocuments: res?.document_count ?? res?.totalDocuments ?? 0,
      totalFolders: res?.folder_count ?? res?.totalFolders ?? 0,
      totalSize: res?.total_size ?? res?.totalSize ?? 0,
      recentDocuments: []
    }));
  },

  // 获取回收站文档（后端未实现 /documents/trash，保留）
  getTrashDocuments: (): Promise<ApiResponse<Document[]>> => {
    return http.get('/documents/trash');
  },

  // 恢复文档（后端未实现 /documents/{id}/restore，保留）
  restoreDocument: (id: string): Promise<ApiResponse<Document>> => {
    return http.put(`/documents/${id}/restore`);
  },

  // 永久删除文档（后端未实现 /documents/{id}/permanent，保留）
  permanentDeleteDocument: (id: string): Promise<ApiResponse<void>> => {
    return http.delete(`/documents/${id}/permanent`);
  },

  // 清空回收站（后端未实现 /documents/trash/empty，保留）
  emptyTrash: (): Promise<ApiResponse<void>> => {
    return http.delete('/documents/trash/empty');
  }
};

// 文档工具函数
export const documentUtils = {
  // 获取文件扩展名
  getFileExtension: (filename: string): string => {
    return filename.split('.').pop()?.toLowerCase() || '';
  },

  // 获取文件类型图标
  getFileTypeIcon: (filename: string): string => {
    const extension = documentUtils.getFileExtension(filename);
    const iconMap: Record<string, string> = {
      'pdf': 'file-pdf',
      'doc': 'file-word',
      'docx': 'file-word',
      'xls': 'file-excel',
      'xlsx': 'file-excel',
      'ppt': 'file-powerpoint',
      'pptx': 'file-powerpoint',
      'txt': 'file-text',
      'jpg': 'file-image',
      'jpeg': 'file-image',
      'png': 'file-image',
      'gif': 'file-image',
      'zip': 'file-zip',
      'rar': 'file-zip',
      '7z': 'file-zip',
      'mp4': 'file-video',
      'avi': 'file-video',
      'mov': 'file-video',
      'mp3': 'file-audio',
      'wav': 'file-audio',
    };
    return iconMap[extension] || 'file';
  },

  // 格式化文件大小
  formatFileSize: (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  // 检查文件类型是否支持预览
  isPreviewable: (filename: string): boolean => {
    const extension = documentUtils.getFileExtension(filename);
    const previewableTypes = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'txt', 'doc', 'docx'];
    return previewableTypes.includes(extension);
  },

  // 检查文件类型是否为图片
  isImage: (filename: string): boolean => {
    const extension = documentUtils.getFileExtension(filename);
    const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
    return imageTypes.includes(extension);
  },

  // 检查文件类型是否为视频
  isVideo: (filename: string): boolean => {
    const extension = documentUtils.getFileExtension(filename);
    const videoTypes = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'];
    return videoTypes.includes(extension);
  },

  // 检查文件类型是否为音频
  isAudio: (filename: string): boolean => {
    const extension = documentUtils.getFileExtension(filename);
    const audioTypes = ['mp3', 'wav', 'flac', 'aac', 'ogg'];
    return audioTypes.includes(extension);
  },

  // 生成文档下载链接
  generateDownloadUrl: (document: Document): string => {
    return document.downloadUrl || `/api/documents/${document.id}/download`;
  },

  // 验证文件名
  validateFileName: (name: string): { valid: boolean; message?: string } => {
    if (!name || name.trim().length === 0) {
      return { valid: false, message: '文件名不能为空' };
    }
    
    if (name.length > 255) {
      return { valid: false, message: '文件名长度不能超过255个字符' };
    }
    
    const invalidChars = /[<>:"/\\|?*]/;
    if (invalidChars.test(name)) {
      return { valid: false, message: '文件名包含非法字符' };
    }
    
    return { valid: true };
  },

  // 获取文件MIME类型
  getMimeType: (filename: string): string => {
    const extension = documentUtils.getFileExtension(filename);
    const mimeMap: Record<string, string> = {
      'pdf': 'application/pdf',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'xls': 'application/vnd.ms-excel',
      'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'ppt': 'application/vnd.ms-powerpoint',
      'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'txt': 'text/plain',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'zip': 'application/zip',
      'rar': 'application/x-rar-compressed',
    };
    return mimeMap[extension] || 'application/octet-stream';
  }
};

export default documentsApi;