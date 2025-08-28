/**
 * 文件上传API
 */

import { http } from '@/utils/http';
import type { ApiResponse } from '@/types/common';

/**
 * 上传图片响应数据
 */
export interface ImageUploadResponse {
  id: string;
  url: string;
  alt?: string;
  href?: string;
  filename: string;
  size: number;
  type: string;
  uploadedAt: string;
}

/**
 * 上传文件响应数据
 */
export interface FileUploadResponse {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  size: number;
  type: string;
  uploadedAt: string;
}

/**
 * 上传图片（用于富文本编辑器）
 * @param file 图片文件
 * @returns 上传结果
 */
export async function uploadImage(file: File): Promise<ApiResponse<ImageUploadResponse>> {
  const formData = new FormData();
  formData.append('file', file);
  
  return await http.post('/uploads/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

/**
 * 上传文件
 * @param file 文件
 * @param category 文件分类（可选）
 * @returns 上传结果
 */
export async function uploadFile(
  file: File, 
  category?: string
): Promise<ApiResponse<FileUploadResponse>> {
  const formData = new FormData();
  formData.append('file', file);
  if (category) {
    formData.append('category', category);
  }
  
  return await http.post('/uploads/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

/**
 * 批量上传文件
 * @param files 文件列表
 * @param category 文件分类（可选）
 * @returns 上传结果
 */
export async function uploadFiles(
  files: File[], 
  category?: string
): Promise<ApiResponse<FileUploadResponse[]>> {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('files', file);
  });
  if (category) {
    formData.append('category', category);
  }
  
  return await http.post('/uploads/images', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

/**
 * 删除上传的文件
 * @param fileId 文件ID
 * @returns 删除结果
 */
export async function deleteUploadedFile(fileId: string): Promise<ApiResponse<null>> {
  return await http.delete(`/uploads/files/${fileId}`);
}

/**
 * 获取文件信息
 * @param fileId 文件ID
 * @returns 文件信息
 */
export async function getFileInfo(fileId: string): Promise<ApiResponse<FileUploadResponse>> {
  return await http.get(`/uploads/files/${fileId}`);
}

// 上传API对象
export const uploadApi = {
  uploadImage,
  uploadFile,
  uploadFiles,
  deleteUploadedFile,
  getFileInfo
};

export default uploadApi;